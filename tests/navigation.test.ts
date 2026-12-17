import { paired } from "../src/street.ts";
import { expect, it } from "vitest";
import { navigate, todayNY } from "../src/navigation.ts";
import { places, stations } from "../src/catalog.ts";
import { route } from "../src/street.ts";
import type { Outcome } from "../src/outcome.ts";
const now = Date.now();
const o = {
  trip: { space: "beacon", dir: "uptown", date: todayNY(now), time: "23:59" },
  lift: { id: "EL239", matches: [], listedDates: [] },
  door: places.beacon.entrance,
} as unknown as Outcome;
const r = route("beacon", "EL239")!;
function check(
  i: number,
  changes: Partial<Outcome> = {},
  accuracy = 3,
  time = now,
) {
  const [lat, lon] = r.g.points[r.nodes[i]];
  return navigate({ ...o, ...changes }, { lat, lon, accuracy, time }, now);
}
it("computes upcoming turns, crossings and curb warnings", () => {
  expect(check(0).steps?.[1].text).toContain("Turn right");
  expect(check(2).steps?.[1].text).toContain("Turn left");
  expect(check(5).steps?.[0].text).toContain("West 73rd");
  expect(check(5).steps?.[0].note).toContain("traffic");
  expect(check(14).near).toBe(true);
  expect(check(14, {}, 10).pause).toBeTruthy();
});
it("splits a long sidewalk without mutating the graph or bypassing exclusions", () => {
  const fix = { lat: 40.77985, lon: -73.98142, accuracy: 3, time: now };
  const n = navigate(o, fix, now);
  expect(n.r?.meters).toBe(75);
  expect(navigate({ ...o, blocked: [942511254] }, fix, now).pause).toBeTruthy();
  expect(
    navigate({ ...o, blocked: ["5115917336:8727756042"] }, fix, now).pause,
  ).toBeTruthy();
  expect(route("beacon", "EL239")!.meters).toBe(174);
});
it("replans for live reports now and respects strict curbs", () => {
  const community = {
    at: now,
    items: [
      {
        way: "525980821-2",
        blocked: 2,
        clear: 0,
        latest: now,
        expires: now + 1000,
        until: now + 1000,
      },
    ],
  };
  expect(check(2).r?.meters).toBe(158);
  expect(check(2, { community }).r?.meters).toBe(208);
  const strict = check(2, { community, curbFilter: true }).r!;
  expect(strict.meters).toBeGreaterThan(208);
  expect(
    strict.crossings.every((c) => paired(c) && c.type !== "unmarked"),
  ).toBe(true);
});
it("rejects stale, imprecise, distant, ambiguous or wrong-day fixes", () => {
  expect(check(2, {}, 13).pause).toBeTruthy();
  expect(check(2, {}, 3, now - 21000).pause).toBeTruthy();
  expect(check(2, {}, 11).pause).toContain("Several");
  expect(
    check(2, { trip: { ...o.trip, date: "2099-01-01" } }).pause,
  ).toBeTruthy();
  expect(
    navigate(o, { lat: 0, lon: 0, time: now, accuracy: 3 }, now).pause,
  ).toContain("Outside");
});
it("starts from all supported station approaches", () => {
  for (const space of Object.keys(places) as (keyof typeof places)[]) {
    for (const dir of ["uptown", "downtown"] as const) {
      const id = stations[places[space].stop][dir];
      const plan = route(space, id)!;
      const [lat, lon] = plan.g.points[plan.nodes[0]];
      const v = navigate(
        {
          ...o,
          trip: { ...o.trip, dir, space },
          door: places[space].entrance,
          lift: { ...o.lift!, id },
        },
        { lat, lon, time: now, accuracy: 3 },
        now,
      );
      expect(v.r?.meters).toBe(plan.meters);
    }
  }
});
