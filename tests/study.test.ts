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
