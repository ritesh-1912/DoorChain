import { currentWorks } from "./works.ts";
import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";
import { minute } from "../sdk/index.ts";
import { juniper } from "../sdk/venues.ts";
import { places, space, revision, stop } from "../src/catalog.ts";
import { feed } from "./data.ts";
const sessionId = z.string().refine((value) => {
  const [stamp, id, ...extra] = value.split("_");
  return (
    !extra.length &&
    z.uuid().safeParse(id).success &&
    Number(stamp) > Date.now() - 3600000 &&
    Number(stamp) <= Date.now() + 60000
  );
});
const edit = z.strictObject({
  session: sessionId,
  revision: z.number().int().positive(),
  cutoff: minute,
  ramp: z.boolean(),
});
export type Policy = z.infer<typeof edit> & { expires: number; owner: string };
export function api(role: string, origin: string) {
  const db = new Map<string, Policy>();
  const reports = role === "transit" ? feed() : undefined;
  const purge = () => {
    for (const [id, e] of db) if (e.expires < Date.now()) db.delete(id);
  };
  setInterval(purge, 60000).unref();
  const handle = handler(role, origin, db, reports);
  return async (req: IncomingMessage, res: ServerResponse, url: URL) => {
    const response = await handle(req.method || "GET", url, req.headers, req);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  };
}
export function handler(
  role: string,
  origin: string,
  db: Pick<Map<string, Policy>, "get" | "set" | "size">,
  reports?: (d: string, station: string) => unknown,
) {
  return async (
    method: string,
    url: URL,
    headers: IncomingMessage["headers"],
    stream: AsyncIterable<string | Uint8Array>,
  ) => {
    const output = new Headers({ "Cache-Control": "no-store" });
    const send = (value: unknown, status = 200) =>
      Response.json(value, { status, headers: output });
    const fail = (reason: string, status = 400) =>
      send({ ok: false, reason }, status);
    try {
      const p = url.searchParams,
        mode = p.get("mode") || "nyc";
      if (
        method === "POST" &&
        url.pathname === "/api/policy" &&
        role === "venue"
      ) {
        if (
          headers.origin !== origin ||
          headers["content-type"] !== "application/json"
        )
          return fail("Open the venue editor directly.", 403);
        let body = "";
        for await (const chunk of stream) {
          body +=
            typeof chunk === "string" ? chunk : new TextDecoder().decode(chunk);
          if (body.length > 1024) return fail("Request too large", 413);
        }
        const change = edit.parse(JSON.parse(body));
        const prev = db.get(change.session);
        const cookie = headers.cookie?.match(
          /(?:^|; )dcVenue=([a-f0-9-]{36})(?:;|$)/,
        )?.[1];
        if (
          (prev && (prev.expires < Date.now() || prev.owner !== cookie)) ||
          (prev?.revision ?? 1) !== change.revision
        )
          return fail("Session expired or policy changed. Recheck first.", 409);
        if (db.size >= 1000 && !prev)
          return fail("No session slots available", 503);
        const owner = cookie ?? crypto.randomUUID();
        if (!cookie)
          output.set(
            "Set-Cookie",
            "dcVenue=" +
              owner +
              "; HttpOnly; SameSite=Strict; Path=/api/policy" +
              (origin.startsWith("https:") ? "; Secure" : ""),
          );
        db.set(change.session, {
          ...change,
          expires: Number(change.session.split("_")[0]) + 3600000,
          owner,
          revision: change.revision + 1,
        });
        return send({ revision: change.revision + 1 });
      }
      if (
        method === "GET" &&
        role === "planner" &&
        url.pathname === "/api/works"
      )
        return send(await currentWorks());
      if (method !== "GET" || url.pathname !== "/api/evidence")
        return fail("Unknown action", 404);
      if (mode === "practice") {
        if (role === "transit")
          return send({
            mode,
            id: "juniper-arrivals",
            revision: 1,
            arrivals: [1110, 1120],
          });
        if (role === "venue") {
          const session = sessionId.parse(p.get("session"));
          const saved = db.get(session);
          if (saved && saved.expires < Date.now())
            return fail("Session expired", 410);
          return send(
            saved
              ? juniper(saved.revision, saved.cutoff, saved.ramp)
              : juniper(),
          );
        }
      }
      if (mode !== "nyc") return fail("Invalid mode");
      if (role === "transit")
        return send(
          await reports!(
            p.get("direction") ?? "uptown",
            stop.parse(p.get("station") ?? "124"),
          ),
        );
      if (role === "venue") {
        const id = space.parse(p.get("space") ?? "studio");
        return send({
          mode,
          id,
          revision: revision(id),
          entrance: places[id].entrance,
        });
      }
      return send({
        mode,
        id: "planner",
        revision: 1,
        scope:
          "Four NYC stations and six destinations. No street continuity confirmed.",
      });
    } catch {
      return fail("Could not validate request or feed");
    }
  };
}
