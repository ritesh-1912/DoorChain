import { it, expect } from "vitest";
import { score } from "../study/score.mjs";
const pair =
  "planner | uptown | 30 | correct | correct | correct | No\nseparate | downtown | 52 | unsure | wrong | wrong | No";
it("pairs by method and counts errors separately from uncertainty", () => {
  const report = score(pair + "\n" + pair.replace("52", "20"));
  expect(report.medianSeparateMinusPlannerSeconds).toBe(6);
  expect(report.byMethod.separate).toMatchObject({
    wrongEntrance: 2,
    unsupportedCrossing: 2,
    unsure: 2,
    wrongLift: 0,
  });
});
it("reports interruptions and missing sites without inventing a time difference", () => {
  const report = score(
    pair.replace("No", "Interrupted") +
      "\n" +
      pair.replace("No", "Unavailable"),
  );
  expect(report).toMatchObject({
    usable: 0,
    interrupted: 1,
    unavailable: 1,
    medianSeparateMinusPlannerSeconds: null,
  });
});
it("refuses unpaired or malformed trial records", () => {
  expect(() => score(pair.split("\n")[0])).toThrow();
  expect(() => score(pair.replace("downtown", "uptown"))).toThrow();
  expect(() => score(pair.replace("30", "abc"))).toThrow();
});
const v2 =
  "Doorchain study v2\nplanner | uptown | 45 | correct | correct | correct | No | 2 | 1 | 5 | -\nseparate | downtown | 31 | correct | correct | wrong | No | 3 | 2 | 2 | 4";
it("reports confidence errors and avoids claiming faster accurate trials on an imperfect pair", () => {
  const r = score(v2);
  expect(r.medianSeparateMinusPlannerSeconds).toBe(-14);
  expect(r.medianSecondsSavedWhenBothPerfect).toBeNull();
  expect(r.medianPlannerMinusSeparateEase).toBe(3);
  expect(r.byMethod.separate.highConfidenceErrors).toBe(1);
  expect(r.byMethod.planner.medianConfidence).toBeNull();
  expect(r.perfectPairs.plannerOnly).toBe(1);
  expect(
    score(v2.replace("wrong", "correct")).medianSecondsSavedWhenBothPerfect,
  ).toBe(-14);
});
it("flags missing link opens and rejects invalid surveys", () => {
  expect(score(v2.replace("3 | 2 | 2", "3 | 1 | 2")).incompleteLinks).toBe(1);
  expect(() => score(v2 + "\n" + pair)).toThrow();
  expect(() => score(v2.replace("5 | -", "8 | -"))).toThrow();
  expect(() => score(v2.replace("3 | 2 | 2", "1 | 2 | 2"))).toThrow();
});
