import { it, expect, vi } from "vitest";
import { api } from "../server/api.ts";
import { parseFeeds } from "../server/data.ts";
import { createServer } from "node:http";
it("23 venue writes require matching owner, origin and revision, separate sessions remain isolated", async () => {
  let handle: ReturnType<typeof api>;
  const server = createServer((req, res) =>
    handle(req, res, new URL(req.url!, "http://localhost")),
  );
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const origin =
    "http://127.0.0.1:" + (server.address() as { port: number }).port;
  handle = api("venue", origin);
  const session = Date.now() + "_" + crypto.randomUUID();
  const change = (revision: number, cookie = "", site = origin) =>
    fetch(origin + "/api/policy", {
      method: "POST",
      headers: { origin: site, cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ session, revision, ramp: false, cutoff: 1125 }),
    });
  const read = async (id: string) =>
    (await fetch(origin + "/api/evidence?mode=practice&session=" + id)).json();
  try {
    expect((await change(1, "", "https://example.org")).status).toBe(403);
    const first = await change(1);
    expect(first.status).toBe(200);
    const cookie = first.headers.get("set-cookie")!.split(";")[0];
    expect((await change(2)).status).toBe(409);
    expect((await change(1, cookie)).status).toBe(409);
    expect((await read(session)).revision).toBe(2);
    expect((await read(Date.now() + "_" + crypto.randomUUID())).revision).toBe(
      1,
    );
    expect((await change(2, cookie)).status).toBe(200);
  } finally {
    server.close();
  }
});
it("maps records by exact direction and fails on station drift", () => {
  const item = {
    equipmentno: "EL237",
    elevatorsgtfsstopid: "124",
    serving: "uptown platform",
    isactive: "Y",
  };
  const list = [item, { ...item, equipmentno: "EL238" }];
  expect(parseFeeds(JSON.stringify(list), "[]")("uptown").id).toBe("EL237");
  expect(() => parseFeeds(JSON.stringify(list), "[]")("downtown")).toThrow();
});

it("OFFLINE prevents both city and MTA requests on Node", async () => {
  const network = vi.fn().mockRejectedValue(new Error("unexpected request"));
  vi.stubGlobal("fetch", network);
  vi.stubEnv("OFFLINE", "1");
  const server = createServer();
  try {
    api("transit", "http://127.0.0.1");
    const planner = api("planner", "http://127.0.0.1");
    server.on(
      "request",
      (req, res) =>
        void planner(req, res, new URL(req.url!, "http://localhost")),
    );
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const { port } = server.address() as { port: number };
    const { get } = await import("node:http");
    const status = await new Promise<number | undefined>((resolve, reject) => {
      get("http://127.0.0.1:" + port + "/api/works", (res) => {
        res.resume();
        resolve(res.statusCode);
      }).on("error", reject);
    });
    expect(network).not.toHaveBeenCalled();
    expect(status).toBe(503);
  } finally {
    server.close();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
