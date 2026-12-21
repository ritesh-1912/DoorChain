import { chat } from "./chat.js";
import { chatBase } from "./chat-model.js";
import { reason } from "./reason.js";
import { interpret } from "./intent.js";
import { currentWorks } from "../server/works.ts";
import { handler } from "../server/api.ts";
import { download, parseFeeds, url } from "../server/data.ts";

async function elevator(direction, station) {
  if (!["uptown", "downtown"].includes(direction))
    throw Error("Invalid direction");
  const key = new Request(
    "https://doorchain-transit.doorchain-1912.workers.dev/cache/" +
      station +
      "/" +
      direction,
  );
  const cached = await caches.default.match(key);
  if (cached) return cached.json();
  let stage = "download";
  try {
    const [equipment, outages] = await Promise.all([
      download(url + "_equipments.json"),
      download(url + ".json"),
    ]);
    stage = "validation";
    const result = {
      ...parseFeeds(equipment, outages)(direction, station),
      revision: Date.now(),
      failed: false,
      timeVerified: false,
    };
    await caches.default
      .put(
        key,
        Response.json(result, {
          headers: { "Cache-Control": "public, max-age=60" },
        }),
      )
      .catch(() => {});
    return result;
  } catch (error) {
    return {
      ok: false,
      reason: "Elevator reports unavailable. Recheck later.",
      stage,
      status: error.message.match(/^Feed unavailable (\d+)$/)?.[1],
      kind: error.name,
    };
  }
}
export function serve(request, env, store) {
  return handler(env.SITE, env.ORIGIN, store, elevator)(
    request.method,
    new URL(request.url),
    Object.fromEntries(request.headers),
    request.body ?? [],
  );
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === chatBase + "/chat/completions") return chat(request, env);
    if (
      env.SITE === "planner" &&
      path === "/api/works" &&
      request.method === "GET"
    ) {
      // One fixed cache key per edge. Neither location nor trip time is sent.
      const key = new Request(env.ORIGIN + "/cache/nyc-notices-v1");
      const hit = await caches.default.match(key).catch(() => undefined);
      if (hit) return hit;
      const data = await currentWorks();
      const response = Response.json(data, {
        headers: {
          "Cache-Control":
            "public, max-age=0, s-maxage=" +
            (data.dot && data.terms && data.reports
              ? Math.max(1, 300 - Math.ceil((Date.now() - data.checked) / 1000))
              : 25),
        },
      });
      await caches.default.put(key, response.clone()).catch(() => {});
      return response;
    }
    if (env.SITE === "planner" && path === "/api/reason")
      return reason(request, env);
    if (!path.startsWith("/api/")) {
      const response = await env.ASSETS.fetch(
        path === "/"
          ? new Request(new URL("/index.html", request.url), request)
          : request,
      );
      const headers = new Headers(response.headers);
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Referrer-Policy", "no-referrer");
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(response.body, { status: response.status, headers });
    }
    if (env.SITE === "planner" && path === "/api/intent")
      return interpret(request, env);
    if (env.SITE === "venue")
      return env.POLICIES.getByName("juniper").fetch(request);
    return serve(request, env, new Map());
  },
};
