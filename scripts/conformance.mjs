import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
const check = resolve(
  process.env.AGENTIC_WEB || "../agentic-web",
  "conformance/check_site.mjs",
);
if (!existsSync(check))
  throw Error(
    "Set AGENTIC_WEB to a checkout of cognizant-ai-labs/agentic-web.",
  );
for (const role of ["planner", "venue", "transit"]) {
  const { config } = await import(
    (process.env.DOORCHAIN_CLOUD ? "../dist/public/" : "../dist/") +
      role +
      "/config.js"
  );
  const origin = config.origins[role];
  const args = [
    check,
    origin + "/",
    ...(origin.startsWith("http:") ? ["--local-site"] : []),
  ];
  const { status } = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (status !== 0) process.exitCode = 1;
}
