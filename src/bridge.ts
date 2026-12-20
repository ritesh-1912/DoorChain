import { z } from "zod";
type Role = "planner" | "venue" | "transit";
export type Peer = Exclude<Role, "planner">;
export type Fields = Record<string, string>;
declare global {
  interface Window {
    doorchain: { role: Role; origins: Record<Role, string> };
    compareBuffer?: (minutes: number) => unknown;
    tripSummary?: () => unknown;
  }
}
export const { origins, role } = window.doorchain;
let temporary = "";
export function resetScenario() {
  temporary = "";
  try {
    sessionStorage.removeItem("dc-session");
  } catch {
    /* Storage is optional. */
  }
}
export function scenario() {
  let key = temporary;
  if (!key) {
    try {
      key = sessionStorage.getItem("dc-session") || "";
    } catch {
      /* Use memory for this tab. */
    }
  }
  if (!key || Number(key.split("_")[0]) < Date.now() - 3600000) {
    key = Date.now() + "_" + crypto.randomUUID();
    try {
      sessionStorage.setItem("dc-session", key);
    } catch {
      /* Keep the same session through rechecks. */
    }
  }
  temporary = key;
  return key;
}
// Only obtain a manifest after the user has approved this origin and exact fields.
async function connect(peer: Peer, signal: AbortSignal) {
  const base = origins[peer];
  const response = await fetch(base + "/agent-manifest.json", {
    signal,
    credentials: "omit",
    redirect: "error",
  });
  const network = z
    .object({
      networks: z.array(z.object({ name: z.string() })),
      actions: z.object({ bridge: z.literal("./bridge/action-bridge.html") }),
    })
    .parse(await response.json());
  if (!network.networks.some((n) => n.name === peer + "_access"))
    throw Error("Wrong peer network");
  const path = import.meta.env.VITE_RUNTIME_PATH + "/action-transport.js";
  const { ActionBridgeClient } = await import(/* @vite-ignore */ path);
  const client = new ActionBridgeClient(
    new URL(network.actions.bridge, base).href,
    peer,
  );
  const stop = () => client.dispose();
  signal.throwIfAborted();
  signal.addEventListener("abort", stop, { once: true });
  try {
    await client.connect();
    return client;
  } catch (err) {
    signal.removeEventListener("abort", stop);
    stop();
    throw err;
  }
}

// Only reuse the transport within one approval. Ask for the current catalog
// and execute a new request every time, including policy reconfirmations.
export function approvedReads(signal: AbortSignal) {
  const clients = new Map<Peer, ReturnType<typeof connect>>();
  return async (peer: Peer, args: Fields, name = "read_" + peer) => {
    signal.throwIfAborted();
    if (!clients.has(peer)) clients.set(peer, connect(peer, signal));
    const client = await clients.get(peer)!;
    signal.throwIfAborted();
    const catalog = await client.request("catalog");

    if (
      !catalog.some(
        (a: { name: string; effect: string }) =>
          a.name === name && a.effect === "read",
      )
    )
      throw Error("Read unavailable");
    const result = await client.request("execute", {
      name,
      args,
      requestId: crypto.randomUUID(),
    });
    if (result?.ok === false) throw Error("No confirmed evidence");
    return result;
  };
}

export async function read(peer: Peer, args: Fields, signal: AbortSignal) {
  const scope = new AbortController();
  try {
    return await approvedReads(AbortSignal.any([signal, scope.signal]))(
      peer,
      args,
    );
  } finally {
    scope.abort();
  }
}
