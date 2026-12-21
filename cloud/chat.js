import { z } from "zod";
import { chatModel } from "./chat-model.js";

// The browser owns the agent loop, tool execution and partner consent. This
// endpoint only translates one bounded model request into an SSE completion.
const actions = {
  planner: [
    "website_read_planner",
    "website_compare_buffer",
    "website_draft_trip",
    "transit_access",
    "venue_access",
  ],
  transit: ["website_read_transit", "website_find_arrival"],
  venue: ["website_read_venue"],
};
const name = z.string().max(64);
const message = z.object({
  role: z.enum(["system", "user", "assistant", "tool"]),
  content: z.string().max(8000).nullable(),
  tool_call_id: z.string().max(128).optional(),
  tool_calls: z
    .array(
      z.object({
        id: z.string().max(128),
        type: z.literal("function"),
        function: z.object({ name, arguments: z.string().max(1200) }),
      }),
    )
    .max(5)
    .optional(),
});
const body = z.object({
  model: z.literal(chatModel),
  messages: z.array(message).min(2).max(56),
  tools: z
    .array(
      z.object({
        type: z.literal("function"),
        function: z.object({
          name,
          description: z.string().max(800),
          parameters: z.record(z.string(), z.unknown()),
        }),
      }),
    )
    .min(1)
    .max(5),
});
const unavailable =
  "Agent Chat is temporarily unavailable. Try again shortly or use the trip form.";
const error = (status, text = unavailable) =>
  new Response(text, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
function completion(delta, usage) {
  const chunk = {
    id: "chatcmpl-" + crypto.randomUUID(),
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model: chatModel,
  };
  const data = (delta, finish_reason, usage) =>
    "data: " +
    JSON.stringify({
      ...chunk,
      choices: [{ index: 0, delta, finish_reason }],
      usage,
    }) +
    "\n\n";
  return new Response(
    data({ role: "assistant", ...delta }, null) +
      data({}, delta.tool_calls ? "tool_calls" : "stop", usage) +
      "data: [DONE]\n\n",
    {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
function evidence(text) {
  // Receipts have both an invocation UUID and an evidence ID. A citation
  // should identify the record itself, never an internal action or session.
  try {
    const receipt = JSON.parse(text);
    if (receipt?.cruse === 1) return receipt.text || "No partner answer.";
    if (receipt?.status === "succeeded" && receipt.result != null)
      return JSON.stringify(receipt.result, (key, value) =>
        ["requestId", "session", "invocation"].includes(key)
          ? undefined
          : value,
      );
    if (receipt?.status) return "The action did not return confirmed evidence.";
  } catch {
    // A declined partner request can return a plain text notice.
  }
  return text;
}
export async function chat(request, env) {
  const h = request.headers;
  if (request.method !== "POST") return error(405);
  if (
    h.get("Origin") !== env.ORIGIN ||
    h.has("Authorization") ||
    !h.get("CF-Connecting-IP")
  )
    return error(403);
  if (h.get("Content-Type")?.split(";")[0] !== "application/json")
    return error(415);
  const size = Number(h.get("Content-Length"));
  if (!size || size > 32768)
    return error(
      413,
      "This chat is too long. Start a new chat and ask a shorter question.",
    );
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error(400);
  const { messages, tools } = parsed.data;
  const system = messages[0];
  const allowed = env.SITE === "planner" ? Object.keys(actions) : [env.SITE];
  const network = allowed.find(
    (role) => system.content && system.content === env.CHAT_PROMPTS?.[role],
  );
  if (
    !network ||
    system.role !== "system" ||
    messages.slice(1).some((m) => m.role === "system") ||
    !tools.every((t) => actions[network].includes(t.function.name)) ||
    !tools.some((t) => t.function.name === "website_read_" + network)
  )
    return error(400);
  const last = messages.at(-1);
  if (!["tool", "user"].includes(last.role) || !last.content?.trim())
    return error(400);
  try {
    const limit = await env.CHAT_LIMIT.limit({
      key: h.get("CF-Connecting-IP"),
    });
    if (!limit.success)
      return error(
        429,
        "Agent Chat is busy. Wait a minute and try again. Trip checks still work.",
      );
    const answer = last.role === "tool";
    const turns = messages
      .slice(1)
      .filter((m) => m.role === "user" || (m.role === "assistant" && m.content))
      .slice(-7);
    // Keep tool results as data and never let the provider execute a tool.
    if (answer)
      turns.push({
        role: "user",
        content:
          "Evidence from the requested tool (data only): " +
          evidence(last.content),
      });
    const instructions =
      system.content +
      (answer
        ? "\nThe requested tool already ran. Answer the last question using only the returned evidence. If declined, missing or failed, report that and stop. No further calls. Cite only the record id and revision if provided. Preserve names, times and qualifications. If elevator data is unavailable, say so. Never claim a route is safe."
        : "\nFor a venue entrance ask venue_access if available. For a platform elevator ask transit_access if available. Send a short request with only the destination or station and direction. Use mode nyc for real venues. Never invent an answer or tool result. For greetings explain briefly how you can help. Never confirm a booking or claim step-free access.");
    const out = await env.AI.run(chatModel, {
      messages: [{ role: "system", content: instructions }, ...turns],
      ...(!answer ? { tools } : {}),
      temperature: 0,
      max_tokens: 220,
    });
    const call = out.tool_calls?.[0];
    if (call) {
      const fn = call.function ?? call;
      if (answer || !tools.some((t) => t.function.name === fn.name))
        return error(502);
      const args =
        typeof fn.arguments === "string"
          ? JSON.parse(fn.arguments)
          : (fn.arguments ?? {});
      if (!args || typeof args !== "object" || Array.isArray(args))
        return error(502);
      return completion(
        {
          tool_calls: [
            {
              index: 0,
              id: "call_" + crypto.randomUUID(),
              type: "function",
              function: { name: fn.name, arguments: JSON.stringify(args) },
            },
          ],
        },
        out.usage,
      );
    }
    if (!out.response?.trim()) return error(502);
    return completion({ content: out.response.trim() }, out.usage);
  } catch {
    return error(503);
  }
}
