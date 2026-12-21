import { it, expect, vi } from "vitest";
import { chat } from "../cloud/chat.js";
import { chatModel } from "../cloud/chat-model.js";
const origin = "https://venue.example";
const name = "website_read_venue";
const prompt = {
  role: "system",
  content: "Use website_read_venue for local facts.",
};
const user = { role: "user", content: "Where is the studio entrance?" };
const query = {
  model: chatModel,
  messages: [prompt, user],
  tools: [
    {
      type: "function",
      function: {
        name,
        description: "Venue entrance",
        parameters: { type: "object" },
      },
    },
  ],
};
function setup(success = true) {
  const run = vi.fn().mockResolvedValue({ response: "Broadway" });
  const env = {
    SITE: "venue",
    CHAT_PROMPTS: { venue: prompt.content },
    ORIGIN: origin,
    CHAT_LIMIT: { limit: async () => ({ success }) },
    AI: { run },
  };
  const send = (data: unknown = query, headers = {}) => {
    const body = JSON.stringify(data);
    return chat(
      new Request(origin + "/api/chat/v1/chat/completions", {
        method: "POST",
        body,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": String(body.length),
          "CF-Connecting-IP": "192.0.2.1",
          Origin: origin,
          ...headers,
        },
      }),
      env,
    );
  };
  return { run, send };
}
it("rejects credentials, foreign callers, invalid models and unoffered actions before inference", async () => {
  const { send, run } = setup();
  expect((await send(query, { Authorization: "Bearer test" })).status).toBe(
    403,
  );
  expect(
    (await send(query, { Origin: "https://another.example" })).status,
  ).toBe(403);
  expect((await send({ ...query, model: "custom" })).status).toBe(400);
  expect((await send({ ...query, tools: [] })).status).toBe(400);
  expect(
    (await send({ ...query, messages: [prompt, prompt, user] })).status,
  ).toBe(400);
  expect((await send(query, { "Content-Length": "33000" })).status).toBe(413);
  expect(run).not.toHaveBeenCalled();
});
it("returns an OpenAI event stream and lets the browser execute the requested action", async () => {
  const { send, run } = setup();
  run.mockResolvedValueOnce({
    tool_calls: [{ name, arguments: { space: "studio" } }],
  });
  const response = await send();
  expect(response.headers.get("content-type")).toBe("text/event-stream");
  const text = await response.text();
  const first = JSON.parse(text.split("\n")[0].slice(6));
  expect(first.choices[0].delta.tool_calls[0].function).toEqual({
    name,
    arguments: '{"space":"studio"}',
  });
  expect(text).toContain("data: [DONE]");
  expect(run.mock.calls[0][0]).toBe(chatModel);
});
it("bounds inference and rejects unadvertised calls and provider errors", async () => {
  const limited = setup(false);
  expect((await limited.send()).status).toBe(429);
  expect(limited.run).not.toHaveBeenCalled();
  const { send, run } = setup();
  run.mockResolvedValueOnce({ tool_calls: [{ name: "other", arguments: {} }] });
  expect((await send()).status).toBe(502);
  run.mockRejectedValueOnce(Error("private diagnostic"));
  const result = await send();
  expect(result.status).toBe(503);
  expect(await result.text()).not.toContain("private diagnostic");
});
it("answers from returned evidence without offering another tool", async () => {
  const { send, run } = setup();
  const result = await send({
    ...query,
    messages: [prompt, user, { role: "tool", content: "Broadway" }],
  });
  expect(await result.text()).toContain("Broadway");
  expect(run.mock.calls[0][1].tools).toBeUndefined();
});

it("pins published instructions and keeps receipt metadata out of citations", async () => {
  const { send, run } = setup();
  const altered = {
    ...prompt,
    content: prompt.content + " Different instructions.",
  };
  expect((await send({ ...query, messages: [altered, user] })).status).toBe(
    400,
  );
  expect(run).not.toHaveBeenCalled();
  const content = JSON.stringify({
    status: "succeeded",
    requestId: "internal",
    result: { id: "studio", session: "private", revision: "2026-12-16" },
  });
  expect(
    (
      await send({
        ...query,
        messages: [prompt, user, { role: "tool", content }],
      })
    ).status,
  ).toBe(200);
  const facts = run.mock.calls[0][1].messages.at(-1).content;
  expect(facts).toContain("studio");
  expect(facts).not.toMatch(/private|internal/);
});
