import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
const roles = ["planner", "venue", "transit"];
for (const role of roles) {
  const name = "doorchain-" + role;
  const origin = "https://" + name + ".doorchain-1912.workers.dev";
  process.env[role.toUpperCase() + "_ORIGIN"] = origin;
  const config = {
    name,
    main: "../cloud/" + (role === "venue" ? "venue" : "worker") + ".js",
    compatibility_date: "2026-06-01",
    workers_dev: true,
    preview_urls: false,
    vars: { SITE: role, ORIGIN: origin },
    assets: {
      directory: "./public/" + role,
      binding: "ASSETS",
      run_worker_first: true,
      html_handling: "none",
    },
  };
  if (role === "planner") {
    config.ai = { binding: "AI" };
    config.ratelimits = [
      {
        name: "LIMIT",
        namespace_id: "1912",
        simple: { limit: 10, period: 60 },
      },
    ];
  }
  if (role === "venue") {
    config.durable_objects = {
      bindings: [{ name: "POLICIES", class_name: "Policies" }],
    };
    config.migrations = [{ tag: "v1", new_sqlite_classes: ["Policies"] }];
  }
  writeFileSync("dist/" + role + ".json", JSON.stringify(config, null, 2));
}
process.env.DOORCHAIN_CLOUD = "1";
await import("./build.mjs");
