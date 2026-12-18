import { space, stations, type Stop } from "./catalog.ts";
import { DateTime } from "luxon";
import { z } from "zod";
import { minute, pack, evaluate } from "../sdk/index.ts";
export const zone = "America/New_York";
export const direction = z.enum(["uptown", "downtown"]);
export const station =
  "https://data.ny.gov/Transportation/MTA-Subway-Stations/39hk-dx4f";
export const ramps =
  "https://data.cityofnewyork.us/Transportation/Pedestrian-Ramp-Locations/ufzp-rrqu";
export const report = z.object({
  equipment: z.string(),
  outagedate: z.string(),
  estimatedreturntoservice: z.string(),
  isupcomingoutage: z.enum(["Y", "N"]),
  reason: z.string(),
});
export const transit = z.strictObject({
  mode: z.literal("nyc"),
  id: z.string(),
  direction,
  serving: z.string(),
  revision: z.number(),
  failed: z.boolean(),
  reports: z.array(report),
  timeVerified: z.boolean(),
});
export const venue = z.strictObject({
  mode: z.literal("nyc"),
  id: space,
  revision: z.string(),
  entrance: z.string(),
});
export const timetable = z.strictObject({
  mode: z.literal("practice"),
  id: z.literal("juniper-arrivals"),
  revision: z.number(),
  arrivals: z.array(minute).max(20),
});
// Skip ambiguous fall-back times even when the device uses a different zone.
export function nextArrival(now = Date.now()) {
  let arrival = DateTime.fromMillis(
    Math.ceil((now + 30 * 60000) / 900000) * 900000,
    { zone },
  );
  while (arrival.getPossibleOffsets().length > 1)
    arrival = arrival.plus({ minutes: 15 });
  return { date: arrival.toISODate()!, time: arrival.toFormat("HH:mm") };
}
export function wall(iso: string) {
  const time = DateTime.fromISO(iso, { zone });
  if (
    !time.isValid ||
    time.toFormat("yyyy-MM-dd'T'HH:mm") !== iso ||
    time.getPossibleOffsets().length !== 1
  )
    throw Error(
      "Choose a unique New York date and time outside the clock change.",
    );
  return time;
}
export function assess(
  raw: unknown,
  dir: z.infer<typeof direction>,
  iso: string,
  now = Date.now(),
  stationId: Stop = "124",
) {
  const record = transit.parse(raw),
    time = wall(iso);
  if (
    record.direction !== dir ||
    record.id !== stations[stationId][dir] ||
    record.reports.some((r) => r.equipment !== record.id)
  )
    throw Error("Equipment mapping conflict");
  const reports = [
    ...new Map(record.reports.map((r) => [JSON.stringify(r), r])).values(),
  ];
  // Compare the printed calendar dates only. A date hit is not an outage
  // prediction, even if the selected time appears to overlap.
  const day = time.toISODate()!;
  const printed = (s: string) =>
    DateTime.fromFormat(s.slice(0, 10), "MM/dd/yyyy", {
      zone: "UTC",
      locale: "en-US",
    }).toISODate();
  const ranges = reports.map((r) => ({
    r,
    start: printed(r.outagedate),
    end: printed(r.estimatedreturntoservice),
  }));
  // Unknown calendar ranges must never be interpreted as a clear day.
  const invalidDates = ranges.some(
    ({ start, end }) => !start || !end || start > end,
  );
  const stale =
    invalidDates ||
    record.failed ||
    record.revision > now ||
    now - record.revision > 120000;
  const parse = (s: string) =>
    DateTime.fromFormat(s, "MM/dd/yyyy hh:mm:ss a", { zone, locale: "en-US" });
  const matches = reports.filter((r) => {
    const start = parse(r.outagedate),
      end = parse(r.estimatedreturntoservice);
    return (
      !stale &&
      record.timeVerified &&
      start.isValid &&
      end.isValid &&
      start.getPossibleOffsets().length === 1 &&
      end.getPossibleOffsets().length === 1 &&
      time >= start &&
      time < end
    );
  });
  const listed = (date: string) =>
    ranges
      .filter(({ start, end }) => start && end && start <= date && date <= end)
      .map((x) => x.r);
  const listedDates = stale ? [] : listed(day);
  let compareDate: string | undefined;
  if (listedDates.length) {
    for (let i = 1; i <= 7; i++) {
      const candidate = time.plus({ days: i }).toISODate()!;
      if (listed(candidate).length) continue;
      try {
        wall(candidate + "T" + iso.slice(11));
      } catch {
        continue;
      }
      compareDate = candidate;
      break;
    }
  }
  return {
    ...record,
    stale,
    invalidDates,
    reports,
    matches,
    listedDates,
    compareDate,
  };
}
export function plan(
  raw: unknown,
  schedule: unknown,
  arrival: number,
  buffer: number,
) {
  const site = pack.parse(raw),
    trains = timetable.parse(schedule);
  if (
    site.id !== "juniper" ||
    site.destination !== "studio" ||
    !trains.arrivals.includes(arrival)
  )
    throw Error("Wrong scenario or missing arrival");
  const run = (a: number) => evaluate(site, a, 1140, buffer);
  const result = run(arrival);
  const alternative = !result.best
    ? trains.arrivals
        .filter((a) => a < arrival)
        .sort((a, b) => b - a)
        .find((a) => run(a).best)
    : undefined;
  return {
    ...result,
    site,
    alternative,
    proposal: alternative !== undefined ? run(alternative).best : undefined,
  };
}
