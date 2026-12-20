import { checkedAt } from "./display.ts";
import { streetSummary } from "./street.ts";
import { clock } from "../sdk/index.ts";
import { places, stations, revision, type Space } from "./catalog.ts";
import { assess, venue, plan } from "./evidence.ts";
export type Trip = {
  practice: boolean;
  dir: "uptown" | "downtown" | "";
  space: Space | "";
  date: string;
  time: string;
  arrival: number;
  buffer: number;
};
export type Outcome = {
  curbFilter?: boolean;
  community?: import("./community.ts").Bulletin;
  works?: import("./works.ts").Works;
  worksFailed?: boolean;
  avoidWork?: boolean;
  blocked?: (number | string)[];
  trip: Trip;
  session: string;
  checked: string;
  notes: string[];
  policy?: ReturnType<typeof plan>;
  lift?: ReturnType<typeof assess>;
  door?: string;
  sessionAllowed: boolean;
  change?: string;
  frames?: import("./activity.ts").Frame[];
  trace?: import("./recovery.ts").Exchange[];
};
export function decide(
  trip: Trip,
  session: string,
  v: unknown,
  t: unknown,
  notes: string[],
  sessionAllowed: boolean,
): Outcome {
  const data: Outcome = {
    trip,
    session,
    notes,
    checked: checkedAt(Date.now()),
    sessionAllowed,
  };
  if (trip.practice) {
    if (v && t)
      try {
        data.policy = plan(v, t, trip.arrival, trip.buffer);
      } catch {
        notes.push("Practice sources did not match.");
      }
    return data;
  }
  if (t && trip.dir && trip.space)
    try {
      data.lift = assess(
        t,
        trip.dir,
        trip.date + "T" + trip.time,
        Date.now(),
        places[trip.space].stop,
      );
    } catch {
      notes.push("Inconsistent lift data.");
    }
  if (v)
    try {
      const result = venue.parse(v);
      if (
        result.id !== trip.space ||
        places[result.id].entrance !== result.entrance ||
        result.revision !== revision(result.id)
      )
        throw Error();
      data.door = result.entrance;
    } catch {
      notes.push("Entrance could not be verified.");
    }
  return data;
}
export function headline(o: Outcome) {
  if (!o.trip.practice) {
    if (o.lift?.matches.length) return "Reported elevator conflict";
    if (o.lift?.stale) return "Elevator report needs refreshing";
    if (o.lift?.listedDates.length)
      return o.lift.id + " has an outage listing for this date";
    if (!o.lift || !o.door) return "Access check incomplete";
    return "Street connection unconfirmed";
  }
  const p = o.policy;
  if (!p) return "Practice sources incomplete";
  if (p.best)
    return p.best.steps[0].edge.id + " · Arrive at " + clock(p.best.arrival!);
  if (p.alternative !== undefined)
    return "Arrive " + (o.trip.arrival - p.alternative) + " minutes earlier?";
  return p.state === "blocked" ? "No matching path" : "Connection unconfirmed";
}
export function summary(o: Outcome) {
  const { trip: t, policy: p, lift } = o;
  return [
    t.practice
      ? "Practice scenario · Juniper Theatre · Studio A"
      : "NYC · " +
        stations[places[t.space || "studio"].stop].name +
        " · " +
        t.dir +
        " · " +
        places[t.space || "studio"].name,
    t.practice
      ? clock(t.arrival) +
        " arrival · " +
        t.buffer +
        " min buffer · revision " +
        (p?.site.revision ?? "unknown")
      : t.date +
        " " +
        t.time +
        " New York · " +
        (lift?.id ?? "Lift unconfirmed") +
        " · " +
        (o.door ?? "Entrance unconfirmed"),
    headline(o),
    ...(t.practice
      ? []
      : [
          streetSummary(o),
          "Street access and door hours unconfirmed.",
          ...(lift?.listedDates ?? []).map(
            (r) =>
              r.reason +
              " · " +
              r.outagedate +
              " to estimated " +
              r.estimatedreturntoservice +
              " as listed. Verify with MTA before travel.",
          ),
        ]),
    ...o.notes,
    "Checked " + o.checked,
  ].join("\n");
}
