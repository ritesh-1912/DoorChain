import { api } from "./api.ts";
import { host } from "../scripts/host.mjs";
if (
  process.env.SITE &&
  !["planner", "venue", "transit"].includes(process.env.SITE)
)
  throw Error("Invalid SITE");
if (process.env.PORT && !process.env.SITE)
  throw Error("Set SITE when using a single port");
for (const [i, role] of ["planner", "venue", "transit"].entries()) {
  if (process.env.SITE && role !== process.env.SITE) continue;
  const { config } = await import("../dist/" + role + "/config.js");
  const origin = config.origins[role];
  const port = process.env.SITE
    ? Number(process.env.PORT || 4310 + i)
    : 4310 + i;
  await host(role, port, api(role, origin), process.env.HOST || "127.0.0.1");
  console.log(role, origin);
}
