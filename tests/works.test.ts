import { afterEach, expect, it, vi } from "vitest";
import { collect } from "../server/works.ts";
import { blockIndex } from "../src/works.ts";
afterEach(() => vi.unstubAllGlobals());
it("matches a reviewed block in either order and rejects other streets", () => {
  expect(blockIndex("Broadway", "WEST 74 STREET", "West   73 Street")).toBe(3);
  expect(blockIndex("Broadway", "West 74 Street", "West 76 Street")).toBe(-1);
});
it("distinguishes conditional closure permissions from occupancy and retains partial coverage", async () => {
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("api/views")) return Response.json({ rowsUpdatedAt: 123 });
    if (url.includes("erm2")) return new Response("down", { status: 503 });
    if (url.includes("gsgx"))
      return Response.json([{ permitnumber: "M1", stipulationid: "OCMC92" }]);
    return Response.json(
      ["M1", "M2"].map((permitnumber) => ({
        permitnumber,
        onstreetname: "BROADWAY",
        fromstreetname: "WEST 73 STREET",
        tostreetname: "WEST 74 STREET",
        permittypedesc: "SIDEWALK",
        issuedworkstartdate: "2026-12-01",
        issuedworkenddate: "2026-12-30",
      })),
    );
  });
  const data = await collect();
  expect(data.permits.map((r) => r.closure)).toEqual([true, false]);
  expect(data.reports).toBeNull();
  expect(data.dot).toBe(123000);
});

import { restrictions, streetFor, streetSummary } from "../src/street.ts";
import { places } from "../src/catalog.ts";
import type { Outcome } from "../src/outcome.ts";
function trip() {
  const now = Date.now();
  return {
    trip: { space: "beacon", dir: "uptown", date: "2026-12-17" },
    door: places.beacon.entrance,
    lift: { id: "EL239", matches: [], listedDates: [] },
    works: {
      checked: now,
      dot: now,
      terms: now,
      reports: now,
      incidents: [],
      permits: [
        {
          id: "M1",
          block: 3,
          kind: "REPAIR SIDEWALK",
          start: "2026-12-17",
          end: "2026-12-17",
          closure: false,
        },
      ],
    },
  } as unknown as Outcome;
}
it("keeps advisory work distinct from a closure and honors start and end dates", () => {
  const o = trip();
  expect(streetFor(o)?.meters).toBe(174);
  expect(streetFor({ ...o, avoidWork: true })?.meters).toBe(244);
  o.works!.permits[0].closure = true;
  expect(streetFor(o)?.meters).toBe(244);
  for (const date of ["2026-12-16", "2026-12-18"])
    expect(streetFor({ ...o, trip: { ...o.trip, date } })?.meters).toBe(174);
});
it("removes the affected links for an open 311 report, preserves strict constraints and ignores old or distant reports", () => {
  const o = trip();
  const event = {
    id: "12345",
    kind: "Blocked - Construction",
    day: o.trip.date,
    lat: 40.7798,
    lon: -73.98142,
  };
  o.works!.incidents = [event];
  expect(streetFor(o)?.meters).toBeGreaterThan(174);
  const strict = streetFor(o, true)!;
  const { avoid } = restrictions(o);
  expect(avoid.size).toBeGreaterThan(0);
  for (const [i, e] of strict.edges.entries()) {
    const a = strict.nodes[i],
      b = e.to;
    expect(avoid.has(Math.min(a, b) + ":" + Math.max(a, b))).toBe(false);
  }
  event.day = "2026-11-01";
  expect(streetFor(o)?.meters).toBe(174);
  event.day = o.trip.date;
  event.lat = 40.74;
  expect(streetFor(o)?.meters).toBe(174);
});
it("retains exclusions on feed failure and withholds disconnected paths", () => {
  const o = trip();
  o.worksFailed = true;
  o.blocked = [942511256];
  expect(restrictions(o).partial).toBe(true);
  expect(streetFor(o)).toBeUndefined();
  expect(streetSummary(o)).toMatch(/No mapped detour/);
});
