import { config } from "./config.js";
const enumeration = (...values) => ({ type: "string", enum: values });
const space = enumeration("studio", "lobby"),
  direction = enumeration("uptown", "downtown");
const slot = {
  type: "string",
  description: "Local arrival in YYYY-MM-DDTHH:mm format",
};
const mode = enumeration("nyc", "practice");
function register(actions, bridge) {
  const properties =
    config.role === "transit"
      ? { mode, direction, arrival: slot }
      : config.role === "venue"
        ? { mode, space, session: { type: "string" }, arrival: slot }
        : {};
  actions.register({
    name: config.action,
    description:
      config.description +
      (config.role === "venue" ? " Use space studio or lobby." : ""),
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
      return response.json();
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
