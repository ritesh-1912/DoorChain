import { clock, pack, evaluate, type Pack, type Path } from "../sdk/index.ts";
import { plan, timetable } from "./evidence.ts";

// Work backwards from each door and the room deadline. Keep the least
// restrictive viable path, excluding any link without affirmative evidence.
export function platformLimit(paths: Path[], roomBy: number) {
  const limits: number[] = [];
  for (const path of paths) {
    let cutoff = roomBy;
    for (const { edge } of [...path.steps].reverse()) {
      if (edge.stepFree !== true || edge.duration === null) {
        cutoff = -1;
        break;
      }
      cutoff = Math.min(edge.lastEntry ?? cutoff, cutoff) - edge.duration;
    }
    if (cutoff >= 0) limits.push(cutoff);
  }
  return limits.length ? Math.max(...limits) : undefined;
}
export type Exchange = {
  source: "Venue" | "Transit" | "Planner";
  detail: string;
};
export async function negotiate(
  site: unknown,
  initial: unknown,
  arrival: number,
  buffer: number,
  request: (latest: number) => Promise<unknown>,
  recheck: () => Promise<unknown>,
  trace: Exchange[],
  onRevision?: (event: string) => void,
): Promise<ReturnType<typeof plan>> {
  const schedule = timetable.parse(initial);
  if (schedule.arrivals.length !== 1)
    throw Error("Unexpected initial schedule");
  const result = plan(site, schedule, arrival, buffer);
  trace.push(
    {
      source: "Venue",
      detail: "Studio A · policy revision " + result.site.revision,
    },
    {
      source: "Transit",
      detail:
        clock(arrival) +
        " arrival listed · timetable revision " +
        schedule.revision,
    },
  );
  if (result.best) return result;
  const limit = platformLimit(result.paths, 1140 - buffer);
  if (limit === undefined || limit >= arrival) return result;
  trace.push({
    source: "Planner",
    detail:
      "Requested a platform arrival by " +
      clock(limit) +
      " to keep " +
      buffer +
      " min to spare.",
  });
  const response = timetable.parse(await request(limit));
  if (
    response.revision !== schedule.revision ||
    response.arrivals.length > 1 ||
    response.arrivals.some((t) => t > limit)
  )
    throw Error("Inconsistent transit offer");
  const option = response.arrivals[0];
  trace.push({
    source: "Transit",
    detail:
      option === undefined
        ? "No earlier service available."
        : "Offered " +
          clock(option) +
          " · timetable revision " +
          response.revision,
  });
  if (option === undefined) return result;
  const confirmed = pack.parse(await recheck());
  if (JSON.stringify(confirmed) !== JSON.stringify(result.site)) {
    if (
      !onRevision ||
      confirmed.revision <= result.site.revision ||
      confirmed.id !== result.site.id ||
      confirmed.destination !== result.site.destination
    )
      throw Error("Venue changed during check");
    const detail =
      "Discarded the first offer. Recalculating with venue revision " +
      confirmed.revision +
      ".";
    trace.push({ source: "Planner", detail });
    onRevision(detail);
    // A single restart inside the same approval and timeout. Never reuse the old offer.
    return negotiate(
      confirmed,
      schedule,
      arrival,
      buffer,
      request,
      recheck,
      trace,
    );
  }
  const revised = plan(
    confirmed,
    { ...schedule, arrivals: [arrival, option] },
    arrival,
    buffer,
  );
  if (!revised.proposal) throw Error("Invalid route");
  trace.push(
    {
      source: "Venue",
      detail: "Reconfirmed revision " + confirmed.revision + ".",
    },
    {
      source: "Planner",
      detail:
        clock(option) +
        " reaches Studio A at " +
        clock(revised.proposal.arrival!) +
        ". Awaiting your choice.",
    },
  );
  return revised;
}

// This answers a hypothetical constraint without predicting unsampled trains.
// Return only finite values and labels from the validated practice snapshot.
export function compareBuffer(site: Pack, arrival: number, buffer: number) {
  if (!Number.isInteger(buffer) || buffer < 0 || buffer > 60)
    throw Error("Invalid buffer");
  const { paths, best } = evaluate(site, arrival, 1140, buffer);
  const limit = platformLimit(paths, 1140 - buffer);
  return {
    mode: "practice",
    revision: site.revision,
    buffer,
    platform: clock(arrival),
    latestPlatform: limit === undefined ? null : clock(limit),
    roomBy: clock(1140 - buffer),
    route: best?.steps[0].edge.id ?? null,
    roomArrival: best ? clock(best.arrival!) : null,
    reasons: paths.flatMap((path) => path.reasons),
    scope:
      "Last checked venue policy only. No service requested or trip changed.",
  };
}
