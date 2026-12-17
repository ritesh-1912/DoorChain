import { expect, test } from "vitest";
import { nextArrival, wall } from "../src/evidence.ts";
test.each([
  ["2026-12-18T04:43:00Z", "2026-12-18", "00:15"],
  ["2027-03-14T06:30:00Z", "2027-03-14", "03:00"],
  ["2027-11-07T04:30:00Z", "2027-11-07", "02:00"],
])("upcoming New York arrival from %s", (iso, date, time) => {
  const now = Date.parse(iso);
  expect(nextArrival(now)).toEqual({ date, time });
  expect(wall(date + "T" + time).toMillis()).toBeGreaterThan(now);
});
