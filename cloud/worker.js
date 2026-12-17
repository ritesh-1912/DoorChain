import { handler } from "../server/api.ts";
import { download, parseFeeds, url } from "../server/data.ts";

async function elevator(direction) {
  const key = new Request(url + "/doorchain-" + direction);
  const cached = await caches.default.match(key);
  if (cached) return cached.json();
  try {
    const [equipment, outages] = await Promise.all([
      download(url + "_equipments.json"),
      download(url + ".json"),
    ]);
    const result = {
      ...parseFeeds(equipment, outages)(direction),
      revision: Date.now(),
      failed: false,
      timeVerified: false,
    };
    await caches.default.put(
      key,
      Response.json(result, {
        headers: { "Cache-Control": "public, max-age=60" },
      }),
    );
    return result;
  } catch {
    return {
      ok: false,
      reason: "Elevator reports unavailable. Recheck later.",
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
    if (env.SITE === "venue")
      return env.POLICIES.getByName("juniper").fetch(request);
    return serve(request, env, new Map());
  },
};
