import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
mkdirSync("dist", { recursive: true });
const configs = [];
const roles = ["planner", "venue", "transit"];
for (const role of roles) {
  // Never publish stale bundles or a previous version's runtime from dist.
  rmSync("dist/public/" + role, { recursive: true, force: true });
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
    config.main = "../cloud/planner.js";
    config.durable_objects = {
      bindings: [{ name: "BOARDS", class_name: "Boards" }],
    };
    config.migrations = [
      { tag: "community-v1", new_sqlite_classes: ["Boards"] },
    ];
    config.ratelimits = [
      {
        name: "REPORT_LIMIT",
        namespace_id: "1913",
        simple: { limit: 10, period: 60 },
      },
      {
        name: "LIMIT",
        namespace_id: "1912",
        simple: { limit: 10, period: 60 },
      },
    ];
  }
  config.ai = { binding: "AI" };
  config.ratelimits ??= [];
  config.ratelimits.push({
    name: "CHAT_LIMIT",
    namespace_id: "1914",
    simple: { limit: 24, period: 60 },
  });
  if (role === "venue") {
    config.durable_objects = {
      bindings: [{ name: "POLICIES", class_name: "Policies" }],
    };
    config.migrations = [{ tag: "v1", new_sqlite_classes: ["Policies"] }];
  }
  configs.push(config);
}
process.env.DOORCHAIN_CLOUD = "1";
await import("./build.mjs");

// Match the browser's expanded instructions, including approved peer networks.
// No provider credentials or user messages are part of this configuration.
const prompts = Object.fromEntries(
  roles.map((role) => {
    const graph = JSON.parse(
      readFileSync(`dist/public/${role}/${role}_access.network.json`, "utf8"),
    );
    return [
      role,
      graph.tools[0].instructions.replace(
        "{partner_rules}",
        graph.commondefs.replacement_strings.partner_rules ?? "",
      ),
    ];
  }),
);
for (const config of configs) {
  const role = config.vars.SITE;
  config.vars.CHAT_PROMPTS =
    role === "planner" ? prompts : { [role]: prompts[role] };
  writeFileSync("dist/" + role + ".json", JSON.stringify(config, null, 2));
}
