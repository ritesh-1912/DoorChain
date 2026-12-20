import { expect, test } from "vitest";
import { arrivalLabel, checkedAt } from "../src/display.ts";

test("a New York arrival keeps its calendar day and wall time", () => {
  expect(arrivalLabel("2026-12-31", "23:45")).toBe(
    "Dec 31, 2026 · 23:45 New York time",
  );
});

test("event timestamps use New York local time across seasons", () => {
  expect(checkedAt(Date.parse("2026-12-01T04:35Z"))).toMatch(
    /Nov 30, 2026.*23:35/,
  );
  expect(checkedAt(Date.parse("2026-07-01T04:35Z"))).toMatch(
    /Jul 1, 2026.*00:35/,
  );
  expect(checkedAt(1e20)).toBe("Time unavailable");
});
