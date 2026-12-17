import { expect, it, vi } from "vitest";
import { compareBuffer, negotiate } from "../src/recovery.ts";
import { juniper } from "../sdk/venues.ts";
const trip = {
  mode: "practice",
  id: "juniper-arrivals",
  revision: 1,
  arrivals: [1120],
};
const offer = { ...trip, arrivals: [1110] };
const changed = juniper(2, 1125);
it("avoids a needless request on a feasible path", async () => {
  const request = vi.fn();
  await negotiate(changed, trip, 1120, 4, request, vi.fn(), []);
  expect(request).not.toHaveBeenCalled();
});
it("requests a counteroffer and checks both the buffer and the current revision", async () => {
  const request = vi.fn(async () => offer);
  const recheck = vi.fn(async () => changed);
  const result = await negotiate(changed, trip, 1120, 5, request, recheck, []);
  expect(request).toHaveBeenCalledWith(1119);
  expect(recheck).toHaveBeenCalledOnce();
  expect(result.proposal?.arrival).toBe(1120);
});
it("ignores the West route when its ramp is unconfirmed", async () => {
  const request = vi.fn(async () => ({ ...trip, arrivals: [] }));
  await negotiate(juniper(2, 1125, false), trip, 1120, 5, request, vi.fn(), []);
  expect(request).toHaveBeenCalledWith(1118);
});
it("withdraws an offer if the venue changed during negotiation", async () => {
  await expect(
    negotiate(
      changed,
      trip,
      1120,
      5,
      async () => offer,
      async () => juniper(3),
      [],
    ),
  ).rejects.toThrow(/Venue changed/);
});
it("rejects late, mismatched and extra offers", async () => {
  for (const value of [
    trip,
    { ...offer, revision: 3 },
    { ...offer, arrivals: [1110, 1111] },
  ])
    await expect(
      negotiate(changed, trip, 1120, 5, async () => value, vi.fn(), []),
    ).rejects.toThrow();
});
it("compares a buffer on the existing policy and separates cutoff from service", () => {
  const feasible = compareBuffer(changed, 1120, 4);
  expect(feasible.route).toBe("West lift");
  const late = compareBuffer(changed, 1120, 5);
  expect(late.route).toBeNull();
  expect(late.latestPlatform).toBe("18:39");
  expect(late.roomBy).toBe("18:55");
  expect(() => compareBuffer(changed, 1120, -1)).toThrow();
});
it("discards the offer on a revision change and requests a stricter cutoff once", async () => {
  const ask = vi.fn(async () => offer);
  const newer = juniper(3, 1125, false);
  const review = vi.fn(async () => newer);
  const restart = vi.fn();
  const result = await negotiate(
    changed,
    trip,
    1120,
    5,
    ask,
    review,
    [],
    restart,
  );
  expect(ask.mock.calls).toEqual([[1119], [1118]]);
  expect(review).toHaveBeenCalledTimes(2);
  expect(restart).toHaveBeenCalledOnce();
  expect(result.site.revision).toBe(3);
  expect(result.proposal?.steps[0].edge.id).toBe("East lift");
});
it("keeps the original time when a revised policy allows it", async () => {
  const result = await negotiate(
    changed,
    trip,
    1120,
    5,
    async () => offer,
    async () => juniper(3),
    [],
    vi.fn(),
  );
  expect(result.best?.arrival).toBe(1130);
  expect(result.proposal).toBeUndefined();
});
it("fails closed after a second change, rollback or conflicting same revision", async () => {
  for (const revision of [1, 2, 3]) {
    let rev = revision;
    const ask = vi.fn(async () => offer);
    await expect(
      negotiate(
        changed,
        trip,
        1120,
        5,
        ask,
        async () => juniper(rev++, 1125, false),
        [],
        vi.fn(),
      ),
    ).rejects.toThrow(/Venue changed/);
    expect(ask).toHaveBeenCalledTimes(revision === 3 ? 2 : 1);
  }
});
