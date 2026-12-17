import { useState, useEffect, useRef, useCallback } from "react";
import {
  bulletin,
  rehearsal,
  type Bulletin,
  type Observation,
  lifetime,
} from "./community.ts";
function testRoom() {
  try {
    return rehearsal(sessionStorage.getItem("dc-rehearsal"));
  } catch {
    return null;
  }
}
export const room = testRoom();
const endpoint = "/api/community" + (room ? "?room=" + room : "");
const storageKey = "dc-vote-" + (room ?? "live");
let memory = "";
function identity() {
  if (memory) return memory;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (saved?.expires > Date.now()) memory = saved.client;
  } catch {
    /* Temporary tab identity below. */
  }
  if (!memory) memory = crypto.randomUUID();
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ client: memory, expires: Date.now() + lifetime }),
    );
  } catch {
    /* Private browsing */
  }
  return memory;
}
export function useCommunity(enabled: boolean) {
  const [board, setBoard] = useState<Bulletin>();
  const [state, status] = useState<
    "connecting" | "live" | "polling" | "offline"
  >("connecting");
  const [now, tick] = useState(Date.now);
  const at = useRef(0);
  const accept = useCallback((value: unknown) => {
    const parsed = bulletin.parse(value);
    if (parsed.at < at.current) return;
    at.current = parsed.at;
    setBoard(parsed);
    tick(Date.now());
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let stopped = false,
      ws: WebSocket | undefined,
      retry: number | undefined;
    const abort = new AbortController();
    const poll = async () => {
      try {
        const response = await fetch(endpoint, {
          cache: "no-store",
          credentials: "omit",
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(6000)]),
        });
        if (!response.ok) throw Error();
        const data = await response.json();
        if (stopped) return;
        accept(data);
        if (ws?.readyState !== 1) status("polling");
      } catch {
        if (!stopped && ws?.readyState !== 1) status("offline");
      }
    };
    function connect() {
      if (stopped || location.protocol !== "https:") return;
      ws = new WebSocket("wss://" + location.host + endpoint);
      ws.onmessage = (event) => {
        if (stopped) return;
        try {
          accept(JSON.parse(event.data));
          status("live");
        } catch {
          ws?.close();
        }
      };
      ws.onclose = () => {
        if (stopped) return;
        status("offline");
        void poll();
        retry = window.setTimeout(connect, 15000);
      };
    }
    status("connecting");
    void poll();
    connect();
    const timer = setInterval(() => {
      tick(Date.now());
      if (ws?.readyState !== 1 || Date.now() - at.current > 60000) void poll();
    }, 10000);
    const resume = () => {
      if (!document.hidden) void poll();
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      stopped = true;
      abort.abort();
      ws?.close();
      clearInterval(timer);
      clearTimeout(retry);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [enabled, accept]);
  async function publish(
    way: Observation["way"],
    action: Observation["action"],
  ) {
    const res = await fetch(endpoint, {
      method: "POST",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client: identity(), way, action }),
    });
    if (res.status === 409)
      return "Already counted on this browser or network, or the report has ended.";
    if (res.status === 429)
      return "Too many updates. Wait a minute and try again.";
    if (!res.ok) throw Error();
    accept(await res.json());
    return action === "withdraw"
      ? "Observation withdrawn."
      : "Observation shared.";
  }
  return { board, state, now, publish };
}
export type Community = ReturnType<typeof useCommunity>;
