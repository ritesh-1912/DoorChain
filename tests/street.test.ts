import { test, expect } from "vitest";
import { paired, route, streetFor } from "../src/street.ts";
import { stations, places, space } from "../src/catalog.ts";
import type { Outcome } from "../src/outcome.ts";
for (const destination of space.options)
  for (const dir of ["uptown", "downtown"] as const) {
    test(destination + " " + dir + " has a continuous mapped path", () => {
      const id = stations[places[destination].stop][dir];
      const r = route(destination, id)!;
      expect(r.nodes[0]).toBe(r.start.node);
      expect(r.nodes.at(-1)).toBe(r.end.node);
      expect(r.start.gap).toBeLessThan(3);
      expect(r.end.gap).toBeLessThan(12);
      expect(r.meters).toBeGreaterThan(35);
      expect(r.meters).toBeLessThan(800);
      expect(r.crossings.length).toBeGreaterThan(0);
      expect(new Set(r.nodes).size).toBe(r.nodes.length);
      r.edges.forEach((edge, i) => {
        expect(
          r.g.edges.some(
            ([a, b, k]) =>
              k === edge.id &&
              ((a === r.nodes[i] && b === edge.to) ||
                (b === r.nodes[i] && a === edge.to)),
          ),
        ).toBe(true);
      });
      const strict = route(destination, id, true);
      if (destination === "poster") expect(strict).toBeUndefined();
      else
        expect(
          strict?.crossings.every((c) => paired(c) && c.type !== "unmarked"),
        ).toBe(true);
    });
  }
test("strict curb filter reroutes around missing evidence", () => {
  const a = route("lobby", "EL237")!,
    b = route("lobby", "EL237", true)!;
  expect(a.crossings.some((c) => !paired(c))).toBe(true);
  expect(b.meters).toBeGreaterThan(a.meters);
  expect(a.inclines).toBe(true);
});
test("two nearby surveys alone never qualify a crossing", () => {
  const last = route("poster", "EL299")!.crossings.at(-1)!;
  expect(last.road).toBe("6th Avenue");
  expect(last.ends.every(([, survey]) => !!survey)).toBe(true);
  expect(paired(last)).toBe(false);
});
test("withhold a trip path when either partner is missing, mismatched, stale or disrupted", () => {
  const o = {
    trip: { space: "beacon", dir: "uptown" },
    door: places.beacon.entrance,
    lift: { id: "EL239", matches: [], listedDates: [] },
  } as unknown as Outcome;
  expect(streetFor(o)?.meters).toBe(174);
  for (const changes of [
    { door: undefined },
    { door: places.poster.entrance },
    { lift: undefined },
    ...[
      { id: "EL240" },
      { stale: true },
      { matches: [{}] },
      { listedDates: [{}] },
    ].map((c) => ({ lift: { ...o.lift, ...c } })),
  ])
    expect(streetFor({ ...o, ...changes } as Outcome)).toBeUndefined();
  expect(route("studio", "EL239")).toBeUndefined();
});
