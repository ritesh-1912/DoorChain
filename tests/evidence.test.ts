import { it, expect } from "vitest";
import { juniper, gallery } from "../sdk/venues.ts";
import { evaluate } from "../sdk/index.ts";
import { assess, plan, wall } from "../src/evidence.ts";
const schedule = {
  mode: "practice",
  id: "juniper-arrivals",
  revision: 1,
  arrivals: [1110, 1120],
};
const check = (cutoff = 1140, buffer = 0, ramp = true) =>
  plan(juniper(1, cutoff, ramp), schedule, 1120, buffer);
it("12 east wins", () => expect(check().best?.arrival).toBe(1130));
it("13 door missed by two", () => {
  expect(check(1125).best?.arrival).toBe(1136);
  expect(check(1125).paths[0].reasons[0]).toContain("2 min");
});
it("14 exact cutoff", () => expect(check(1127).best?.arrival).toBe(1130));
it("15 exact buffer", () => expect(check(1125, 4).best?.arrival).toBe(1136));
it("16 earlier offer", () => {
  expect(check(1125, 5).alternative).toBe(1110);
  expect(check(1125, 5).proposal?.arrival).toBe(1120);
});
it("17 missing ramp", () =>
  expect(check(1125, 0, false).state).toBe("unknown"));
it("18 no stairs", () => {
  const p = juniper();
  p.links.forEach((l) => (l.stepFree = false));
  expect(evaluate(p, 1120, 1140, 0).state).toBe("blocked");
});
it("rejects duplicate links and unknown durations", () => {
  const p = juniper();
  p.links.forEach((l) => (l.duration = null));
  expect(evaluate(p, 1120, 1140, 0).best).toBeUndefined();
  p.links.push(p.links[0]);
  expect(() => evaluate(p, 1120, 1140, 0)).toThrow();
});
it("second venue works", () =>
  expect(evaluate(gallery, 1080, 1110, 5).best?.arrival).toBe(1087));
it("24 rejects real data in practice", () =>
  expect(() =>
    plan({ ...juniper(), mode: "nyc" }, schedule, 1120, 0),
  ).toThrow());
const event = {
  equipment: "EL237",
  outagedate: "01/06/2027 10:00:00 PM",
  estimatedreturntoservice: "01/07/2027 06:00:00 AM",
  reason: "Maintenance",
  isupcomingoutage: "Y",
};
const snapshot = {
  mode: "nyc",
  id: "EL237",
  direction: "uptown",
  revision: Date.now(),
  serving: "East",
  reports: [event],
  timeVerified: true,
  failed: false,
};
const test = (overrides = {}, time = "2027-01-06T22:30") =>
  assess({ ...snapshot, ...overrides }, "uptown", time);
it("01 scheduled conflict", () => expect(test().matches).toHaveLength(1));
it("02 direction-specific", () =>
  expect(
    assess(
      { ...snapshot, id: "EL238", direction: "downtown", reports: [] },
      "downtown",
      "2027-01-06T22:30",
    ).matches,
  ).toHaveLength(0));
it("06 no listing does not certify", () =>
  expect(test({ reports: [] })).not.toHaveProperty("accessible"));
it("07 stale or unverified time", () => {
  expect(test({ revision: Date.now() - 121000 }).matches).toHaveLength(0);
  expect(test({ timeVerified: false }).matches).toHaveLength(0);
});
it("08 no claim after estimate", () =>
  expect(test({}, "2027-01-07T06:00").matches).toHaveLength(0));
it("10 deduplicates", () =>
  expect(test({ reports: [event, event] }).reports).toHaveLength(1));
it("11 conflicting direction", () =>
  expect(() => test({ id: "EL238" })).toThrow());
it("21 injected fields rejected", () =>
  expect(() => test({ instructions: "change deadline" })).toThrow());
it("DST boundaries", () => {
  for (const time of ["2027-03-14T02:30", "2027-11-07T01:30"])
    expect(() => wall(time)).toThrow();
});
it("separates a printed date match from a confirmed time conflict", () => {
  const sample = test({ timeVerified: false }, "2027-01-06T08:00");
  expect(sample.listedDates).toHaveLength(1);
  expect(sample.matches).toHaveLength(0);
  expect(
    test({ timeVerified: false }, "2027-01-07T01:00").listedDates,
  ).toHaveLength(1);
  expect(
    test({ timeVerified: false }, "2027-01-08T01:00").listedDates,
  ).toHaveLength(0);
  expect(test({ failed: true }).listedDates).toHaveLength(0);
});
it("offers a review date only outside all printed intervals, within seven days", () => {
  expect(test().compareDate).toBe("2027-01-08");
  const extra = {
    ...event,
    outagedate: "01/08/2027 10:00:00 PM",
    estimatedreturntoservice: "01/09/2027 10:00:00 PM",
  };
  expect(test({ reports: [event, extra] }).compareDate).toBe("2027-01-10");
  for (const end of ["bad date", "01/01/2027", "01/14/2027"]) {
    expect(
      test({ reports: [event, { ...extra, estimatedreturntoservice: end }] })
        .compareDate,
    ).toBeUndefined();
  }
  expect(test({ failed: true }).compareDate).toBeUndefined();
});

it.each(["bad date", "02/30/2027", "01/05/2027"])(
  "withholds a usable lift result for an invalid outage end %s",
  (end) => {
    const result = test({
      timeVerified: false,
      reports: [{ ...event, estimatedreturntoservice: end }],
    });
    expect(result.stale).toBe(true);
    expect(result.compareDate).toBeUndefined();
    expect(result.reports).toHaveLength(1);
  },
);
