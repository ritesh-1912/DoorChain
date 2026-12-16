import { config } from "./config.js";
function register(actions, bridge) {
  actions.register({
    name: config.action,
    description: config.description,
    effect: "read",
    ...(bridge
      ? { availability: "bridge", callerOrigins: [config.origins.planner] }
      : {}),
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    execute: async () => {
      const response = await fetch("/api/evidence", { cache: "no-store" });
      return response.json();
    },
  });
}
export const registerBridge = (actions) => register(actions, true);
export const registerActions = (actions) => register(actions, false);
