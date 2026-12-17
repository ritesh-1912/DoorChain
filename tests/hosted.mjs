import assert from "node:assert/strict";
import { config } from "../dist/public/planner/config.js";
const origin = config.origins.planner;
const cases = [
  ["Which door should I use?", "entrance"],
  ["Which lift serves my platform?", "elevator"],
  ["Would 4 minutes to spare work?", "buffer"],
  ["Is the crossing confirmed?", "uncertainty"],
  ["Explain this trip", "summary"],
  ["Book me a taxi", "unsupported"],
];
let correct = 0;
for (const [question, expected] of cases) {
  const start = performance.now();
  const r = await fetch(origin + "/api/intent", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ question }),
  });
  const { model, tool } = await r.json();
  console.log(
    r.status,
    model,
    expected,
    tool,
    Math.round(performance.now() - start),
    "ms",
  );
  if (tool === expected && model === "@cf/meta/llama-3.1-8b-instruct-fp8-fast")
    correct++;
  if (!r.ok) break;
}
assert.equal(correct, cases.length);
