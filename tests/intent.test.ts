import { it, expect } from "vitest";
import { interpret } from "../cloud/intent.js";
import { answer } from "../src/answer.ts";
import type { Outcome } from "../src/outcome.ts";
const origin = "https://planner.example";
async function run(
  raw: string,
  question = "Which door?",
  site = origin,
  success = true,
) {
  const body = JSON.stringify({ question });
  return interpret(
    new Request(origin + "/api/intent", {
      method: "POST",
      headers: {
        Origin: site,
        "Content-Type": "application/json",
        "Content-Length": String(body.length),
      },
      body,
    }),
    {
      ORIGIN: origin,
      LIMIT: { limit: async () => ({ success }) },
      AI: { run: async () => ({ response: raw }) },
    },
  );
}
it("rejects unexpected model output", async () =>
  expect((await run("book")).status).toBe(502));
it("rejects other origins", async () =>
  expect((await run("entrance", "Hi", "https://other.example")).status).toBe(
    403,
  ));
it("limits inference", async () =>
  expect((await run("summary", "Hi", origin, false)).status).toBe(429));
it("bounds input", async () =>
  expect((await run("summary", "a".repeat(181))).status).toBe(400));
it("cannot turn a missing record into an accessibility claim", () => {
  const o = { trip: { practice: false } } as Outcome;
  expect(answer("entrance", "", o, "")).toContain("No entrance");
  expect(answer("elevator", "", o, "")).toContain("No validated");
  expect(answer("booking", "", o, "")).toContain("can’t make bookings");
});
