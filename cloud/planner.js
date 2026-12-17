import { DurableObject } from "cloudflare:workers";
import worker from "./worker.js";
import {
  active,
  applyVote,
  networkGroup,
  summarize,
} from "../server/community.ts";
import { lifetime, observation, rehearsal } from "../src/community.ts";

const send = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (status) => send({ error: "Observation unavailable" }, status);
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/community") return worker.fetch(request, env);
    const room = rehearsal(url.searchParams.get("room"));
    if (url.search && (!room || [...url.searchParams.keys()].length !== 1))
      return fail(400);
    const socket = request.headers.get("Upgrade") === "websocket";
    if (!["GET", "POST"].includes(request.method)) return fail(405);
    if (
      (request.method === "POST" || socket) &&
      request.headers.get("Origin") !== env.ORIGIN
    )
      return fail(403);
    if (request.method === "POST") {
      if (socket || request.headers.get("Content-Type") !== "application/json")
        return fail(415);
      const size = Number(request.headers.get("Content-Length"));
      if (!size || size > 384) return fail(413);
      const address = request.headers.get("CF-Connecting-IP");
      if (!address) return fail(403);
      const limit = await env.REPORT_LIMIT.limit({
        key: networkGroup(address),
      });
      if (!limit.success) return fail(429);
      request = new Request(request);
      request.headers.set("X-Board-Network", networkGroup(address));
    }
    // Rooms are physically separate objects. A room cannot publish into the public board.
    return env.BOARDS.getByName(room ? "rehearsal:" + room : "public").fetch(
      request,
    );
  },
};

export class Boards extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS board(id INTEGER PRIMARY KEY, payload TEXT)",
    );
    const saved = this.sql
      .exec("SELECT payload FROM board WHERE id=1")
      .toArray()[0];
    const state = saved
      ? JSON.parse(saved.payload)
      : { votes: [], salt: crypto.randomUUID() };
    this.votes = state.votes;
    this.salt = state.salt;
  }
  async digest(value) {
    const buffer = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(this.salt + "|" + value),
    );
    return Array.from(new Uint8Array(buffer), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  }
  publish(votes) {
    this.votes = votes;
    if (votes.length) {
      this.sql.exec(
        "INSERT OR REPLACE INTO board VALUES(1,?)",
        JSON.stringify({ votes, salt: this.salt }),
      );
      this.ctx.storage.setAlarm(
        Math.min(...votes.map((v) => v.time)) + lifetime,
      );
    } else this.sql.exec("DELETE FROM board WHERE id=1");
    const message = summarize(votes, Date.now());
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(JSON.stringify(message));
      } catch {
        /* Closed during broadcast. */
      }
    }
    return send(message);
  }
  async alarm() {
    this.publish(active(this.votes, Date.now()));
  }
  webSocketMessage(ws) {
    ws.close(1008, "Read-only stream");
  }
  webSocketClose(ws) {
    ws.close(1000);
  }
  async fetch(request) {
    if (request.headers.get("Upgrade") === "websocket") {
      if (this.ctx.getWebSockets().length >= 500) return fail(503);
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      server.send(JSON.stringify(summarize(this.votes, Date.now())));
      return new Response(null, { status: 101, webSocket: client });
    }
    if (request.method === "GET")
      return send(summarize(this.votes, Date.now()));
    const parsed = observation.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) return fail(400);
    const { way, action, client } = parsed.data;
    const practice = rehearsal(new URL(request.url).searchParams.get("room"));
    const address = practice ? client : request.headers.get("X-Board-Network");
    const [browser, network] = await Promise.all([
      this.digest("browser:" + client),
      this.digest("net:" + address),
    ]);
    const next = applyVote(
      this.votes,
      way,
      action,
      browser,
      network,
      Date.now(),
    );
    return next ? this.publish(next) : fail(409);
  }
}
