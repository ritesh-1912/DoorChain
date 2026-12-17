import { it, expect } from "vitest";
import { lifetime, observation } from "../src/community.ts";
import { applyVote, summarize, networkGroup } from "../server/community.ts";
const way = "525980821-2";
const first = applyVote([], way, "blocked", "a", "1", 100)!;
const pair = applyVote(first, way, "blocked", "b", "2", 200)!;
it("accepts only known paths, structured observations and no location extras", () => {
  const v = { way, client: crypto.randomUUID(), action: "blocked" };
  expect(observation.safeParse(v).success).toBe(true);
  for (const patch of [
    { way: 42 },
    { way: "942511254" },
    { lat: 1 },
    { action: "verified" },
  ])
    expect(observation.safeParse({ ...v, ...patch }).success).toBe(false);
});
it("new cookies on one connection or changing IP on one browser cannot provide a second vote", () => {
  expect(applyVote(first, way, "blocked", "a", "2", 150)).toBeUndefined();
  expect(applyVote(first, way, "blocked", "b", "1", 150)).toBeUndefined();
  expect(networkGroup("2001:db8::1")).toEqual(
    networkGroup("2001:db8:0:0:8:2:1:3"),
  );
});
it("downgrades at first expiry and removes the last report", () => {
  const result = summarize(pair, 210);
  expect(result.items[0]).toMatchObject({ blocked: 2, until: 100 + lifetime });
  expect(Object.keys(result.items[0])).not.toContain("network");
  expect(summarize(pair, lifetime + 100).items[0].until).toBe(0);
  expect(summarize(pair, lifetime + 200).items).toEqual([]);
});
it("requires two later clear observations or a withdrawal of one's own evidence", () => {
  const dispute = applyVote(pair, way, "clear", "c", "3", 250)!;
  expect(summarize(dispute, 251).items[0]).toMatchObject({
    blocked: 2,
    clear: 1,
  });
  expect(applyVote(dispute, way, "clear", "d", "4", 300)).toEqual([]);
  expect(applyVote(pair, way, "withdraw", "z", "3", 300)).toBeUndefined();
  expect(applyVote(pair, way, "withdraw", "a", "1", 300)).toEqual([pair[1]]);
});

import { places } from "../src/catalog.ts";
import { streetFor } from "../src/street.ts";
import type { Outcome } from "../src/outcome.ts";
it("applies corroboration only for arrivals before the first expiry and never overrides other exclusions", () => {
  const now = Date.now();
  const votes = pair.map((v) => ({ ...v, time: now }));
  const trip = {
    space: "beacon",
    dir: "uptown",
    date: "2026-12-17",
    time: "10:30",
  };
  const o = {
    trip,
    door: places.beacon.entrance,
    lift: { id: "EL239", matches: [], listedDates: [] },
    community: summarize(votes, now),
  } as unknown as Outcome;
  expect(streetFor(o)?.meters).toBe(223);
  expect(
    streetFor({ ...o, trip: { ...o.trip, date: "2099-01-01" } })?.meters,
  ).toBe(174);
  expect(streetFor({ ...o, blocked: [942511256] })).toBeUndefined();
  expect(
    streetFor({ ...o, community: summarize(votes.slice(0, 1), now) })?.meters,
  ).toBe(174);
});
