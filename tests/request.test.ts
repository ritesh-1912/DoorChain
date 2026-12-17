import { test, expect } from "vitest";
import { parseRequest } from "../src/request.ts";
const parse = (s: string) =>
  parseRequest(s, Date.parse("2026-12-18T04:43:00Z"));
test.each([
  [
    "Step-free to Beacon Theater uptown tomorrow at 7:15 p.m.",
    "beacon",
    "uptown",
    "2026-12-18",
    "19:15",
  ],
  [
    "I'm taking a southbound train to Poster House in 30 minutes",
    "poster",
    "downtown",
    "2026-12-18",
    "00:13",
  ],
  [
    "northbound to Griffin Sidewalk Studio Friday at noon",
    "studio",
    "uptown",
    "2026-12-18",
    "12:00",
  ],
  [
    "both directions for Thalia at Symphony Space 2027-01-09 at 18:30",
    "thalia",
    "both",
    "2027-01-09",
    "18:30",
  ],
  [
    "Downtown to David Geffen Hall lobby at 9am",
    "lobby",
    "downtown",
    "2026-12-18",
    "09:00",
  ],
  ["Peter Jay Sharp Theatre now", "sharp", "", "2026-12-17", "23:43"],
  ["Beacon Theatre", "beacon", "", "2026-12-18", "00:15"],
])("understands %s", (s, space, dir, date, time) =>
  expect(parse(s)).toMatchObject({ draft: { space, dir, date, time } }),
);
test.each([
  "Times Square",
  "Symphony Space",
  "uptown Lincoln Center",
  "Beacon or Poster House",
  "not downtown to Thalia",
  "Book Beacon Theatre",
  "Beacon tomorrow at 7",
  "Beacon today 6 pm",
  "Beacon 25:99",
  "Beacon 13pm",
  "Beacon tomorrow or Friday at noon",
  "Beacon 2027-03-14 at 2:30am",
  "Beacon 2027-11-07 at 1:30am",
  "Beacon 2027-02-30 at noon",
  "Thalia at 5pm or 6pm",
  "Poster House next week",
  "Beacon Friday at 4 pm PST",
])("asks for clarification on %s", (s) =>
  expect(parse(s)).toHaveProperty("issue"),
);
test("checks train and station against the destination", () => {
  expect(
    parse("Uptown on the 2 train from 72nd Street to Beacon at noon"),
  ).toMatchObject({ draft: { space: "beacon", dir: "uptown", time: "12:00" } });
  expect(parse("3 train to Poster House")).toHaveProperty("issue");
  expect(parse("From 96 St to Beacon Theatre")).toHaveProperty("issue");
});
test("keeps a date without guessing a missing time", () => {
  expect(parse("Avoid stairs to Thalia tomorrow")).toMatchObject({
    draft: { space: "thalia", date: "2026-12-18", time: "" },
  });
});
