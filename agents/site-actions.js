import { config } from "./config.js";
const enumeration = (...values) => ({ type: "string", enum: values });
const space = enumeration(
    "studio",
    "lobby",
    "beacon",
    "sharp",
    "thalia",
    "poster",
  ),
  direction = enumeration("uptown", "downtown");
const slot = {
  type: "string",
  description: "NYC YYYY-MM-DDTHH:mm or practice HH:mm",
};
const mode = enumeration("nyc", "practice");
function register(actions, bridge) {
  const properties =
    config.role === "transit"
      ? {
          mode,
          direction,
          station: enumeration("124", "123", "120", "634"),
          arrival: slot,
        }
      : config.role === "venue"
        ? { mode, space, session: { type: "string" }, arrival: slot }
        : {};
  if (config.role === "transit")
    actions.register({
      name: "find_arrival",
      description:
        "Practice only. Find the latest Juniper platform arrival at or before the given local HH:mm cutoff. No reservations.",
      effect: "read",
      ...(bridge
        ? { availability: "bridge", callerOrigins: [config.origins.planner] }
        : {}),
      inputSchema: {
        type: "object",
        properties: {
          latest: {
            type: "string",
            minLength: 5,
            maxLength: 5,
          },
        },
        required: ["latest"],
        additionalProperties: false,
      },
      execute: async ({ latest }) => {
        if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(latest))
          return { ok: false, reason: "Use HH:mm" };
        const data = await (
          await fetch("/api/evidence?mode=practice", {
            cache: "no-store",
            redirect: "error",
          })
        ).json();
        const limit = Number(latest.slice(0, 2)) * 60 + Number(latest.slice(3));
        return {
          ...data,
          arrivals: data.arrivals
            .filter((t) => t <= limit)
            .sort((a, b) => b - a)
            .slice(0, 1),
        };
      },
    });
  actions.register({
    name: config.action,
    description:
      config.description +
      (config.role === "venue"
        ? " Use space studio, lobby, beacon, sharp, thalia or poster."
        : ""),
    effect: "read",
    ...(bridge
      ? { availability: "bridge", callerOrigins: [config.origins.planner] }
      : {}),
    inputSchema: { type: "object", properties, additionalProperties: false },
    execute: async (args) => {
      if (config.role === "planner" && window.tripSummary)
        return window.tripSummary();
      const response = await fetch(
        "/api/evidence?" + new URLSearchParams(args),
        { cache: "no-store", redirect: "error" },
      );
      const data = await response.json();
      if (
        config.role === "transit" &&
        args.mode === "practice" &&
        args.arrival
      ) {
        const slot =
          Number(args.arrival.slice(0, 2)) * 60 + Number(args.arrival.slice(3));
        return { ...data, arrivals: data.arrivals.filter((t) => t === slot) };
      }
      return data;
    },
  });
  if (config.role === "planner" && !bridge)
    actions.register({
      name: "compare_buffer",
      description:
        "Calculate a hypothetical 0–60 minute buffer from the last checked Juniper venue. Does not change the confirmed trip or contact a peer.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: { minutes: { type: "integer", minimum: 0, maximum: 60 } },
        required: ["minutes"],
        additionalProperties: false,
      },
      execute: ({ minutes }) =>
        window.compareBuffer?.(minutes) ?? {
          ok: false,
          reason: "First check a practice trip on the planner.",
        },
    });
  if (config.role === "planner" && !bridge)
    actions.register({
      name: "draft_trip",
      description:
        "Fill in NYC trip fields for review. Never submits or contacts a peer.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        properties: { direction, space, arrival: slot },
        additionalProperties: false,
      },
      execute(args) {
        window.dispatchEvent(
          new CustomEvent("doorchain-draft", { detail: args }),
        );
        return { review: args, submitted: false };
      },
    });
}
export const registerBridge = (actions) => register(actions, true);
export const registerActions = (actions) => register(actions, false);
