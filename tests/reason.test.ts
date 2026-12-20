import { it, expect } from "vitest";
import { reason } from "../cloud/reason.js";
import { nextChecks } from "../src/turn.ts";
const current = { space: "studio", direction: "uptown" };
const request = {
  phase: "plan",
  current,
  question: "What about the other direction?",
  history: [],
};
async function decide(body: unknown, output: unknown) {
  const text = JSON.stringify(body);
  const origin = "https://example.org";
  return reason(
    new Request(origin + "/api/reason", {
      method: "POST",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        "Content-Length": String(text.length),
      },
      body: text,
    }),
    {
      ORIGIN: origin,
      LIMIT: { limit: async () => ({ success: true }) },
      AI: { run: async () => ({ response: JSON.stringify(output) }) },
    },
  );
}
it("requires review for a changed target", async () => {
  const response = await decide(request, {
    space: "studio",
    direction: "downtown",
    tool: "entrance",
  });
  expect((await response.json()).plan.tool).toBe("compare");
});
it("rejects unsupported places, extra fields and model-chosen URLs", async () => {
  expect(
    (
      await decide(request, {
        ...current,
        tool: "compare",
        url: "https://other.example",
      })
    ).status,
  ).toBe(502);
  expect(
    (
      await decide(
        { ...request, current: { ...current, space: "airport" } },
        {},
      )
    ).status,
  ).toBe(400);
  expect((await decide({ ...request, session: "secret" }, {})).status).toBe(
    400,
  );
});
it("prevents the reviewer from masking an outage", async () => {
  const facts = {
    door: true,
    lift: "listed",
    sameDoor: false,
    sameLift: false,
  } as const;
  expect(nextChecks(facts)).toEqual(["outage"]);
  expect(
    (
      await decide(
        { phase: "review", current, previous: current, facts },
        { next: "hours" },
      )
    ).status,
  ).toBe(502);
});
it("keeps the approved direction when comparing venues, even if the model switches it", async () => {
  for (const question of [
    "Compare Beacon Theatre",
    "Could we try Beacon Theatre instead?",
  ]) {
    const response = await decide(
      { ...request, question },
      {
        tool: "compare",
        space: "beacon",
        direction: "downtown",
      },
    );
    expect((await response.json()).plan).toEqual({
      ...current,
      tool: "compare",
      space: "beacon",
    });
  }
});
it("reverses only the direction when asked, then keeps that platform for door questions", async () => {
  const trip = { space: "beacon", direction: "downtown" };
  const response = await decide(
    { ...request, current: trip },
    { ...current, direction: "downtown", tool: "summary" },
  );
  expect((await response.json()).plan).toEqual({
    ...trip,
    tool: "compare",
    direction: "uptown",
  });
  const door = await decide(
    { ...request, current: trip, question: "Which door there?" },
    { ...current, tool: "compare" },
  );
  expect((await door.json()).plan).toEqual({ ...trip, tool: "entrance" });
});
it("respects explicit direction changes and preserves unsupported decisions", async () => {
  for (const tool of ["compare", "unsupported"]) {
    const response = await decide(
      { ...request, question: "Compare Beacon Theatre downtown" },
      { tool, direction: "downtown", space: "beacon" },
    );
    expect((await response.json()).plan).toEqual(
      tool === "compare"
        ? { tool, direction: "downtown", space: "beacon" }
        : { ...current, tool },
    );
  }
});
