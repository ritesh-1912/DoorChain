import { it, expect } from "vitest";
import { stations, stop, places, space } from "../src/catalog.ts";
import { assess } from "../src/evidence.ts";
import { parseFeeds } from "../server/data.ts";
const items = stop.options.flatMap((id) =>
  ["uptown", "downtown"].map((d) => ({
    equipmentno: stations[id][d as "uptown" | "downtown"],
    isactive: "Y",
    serving: d + " platform",
    elevatorsgtfsstopid: id,
  })),
);
const read = parseFeeds(JSON.stringify(items), "[]");
it("maps eight unique lifts to four stops and six destinations", () => {
  expect(new Set(items.map((x) => x.equipmentno)).size).toBe(8);
  expect(space.options).toHaveLength(6);
  for (const key of space.options) {
    const { stop: id } = places[key];
    for (const d of ["uptown", "downtown"] as const) {
      const raw = {
        ...read(d, id),
        failed: false,
        revision: Date.now(),
        timeVerified: false,
      };
      expect(assess(raw, d, "2027-01-01T18:40", Date.now(), id).id).toBe(
        stations[id][d],
      );
      expect(() =>
        assess(
          raw,
          d,
          "2027-01-01T18:40",
          Date.now(),
          id === "124" ? "123" : "124",
        ),
      ).toThrow();
    }
  }
});
it("rejects unknown stops and feed remapping", () => {
  expect(() => read("uptown", "unknown")).toThrow();
  expect(() =>
    parseFeeds(
      JSON.stringify(items.map((x) => ({ ...x, elevatorsgtfsstopid: "124" }))),
      "[]",
    )("uptown", "120"),
  ).toThrow();
});
