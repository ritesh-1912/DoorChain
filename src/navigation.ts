import { DateTime } from "luxon";
import type { Outcome } from "./outcome.ts";
import {
  paired,
  project,
  restrictions,
  route,
  streetFor,
  type StreetRoute,
} from "./street.ts";
export function planLegs(route: StreetRoute) {
  const { g, nodes, edges } = route;
  const legs: {
    start: number;
    end: number;
    id: string | number;
    meters: number;
    direction: string;
  }[] = [];
  for (const [i, e] of edges.entries()) {
    const [x, y] = project(g.points[nodes[i]]),
      [u, v] = project(g.points[e.to]);
    const heading = Math.round((Math.atan2(u - x, v - y) * 4) / Math.PI);
    const direction = [
      "north",
      "northeast",
      "east",
      "southeast",
      "south",
      "southwest",
      "west",
      "northwest",
    ][(heading + 8) % 8];
    const last = legs.at(-1);
    if (
      last &&
      ((typeof e.id === "string" && last.id === e.id) ||
        (typeof last.id === "number" &&
          typeof e.id === "number" &&
          last.id === e.id &&
          g.paths[last.id][0] === g.paths[e.id][0] &&
          last.direction === direction))
    ) {
      last.end = i + 1;
      last.meters += e.meters;
    } else
      legs.push({
        start: i,
        end: i + 1,
        id: e.id,
        meters: e.meters,
        direction,
      });
  }
  return legs;
}
export type Fix = { lat: number; lon: number; accuracy: number; time: number };
export function todayNY(now: number) {
  return DateTime.fromMillis(now, { zone: "America/New_York" }).toISODate();
}
function distance(a: number[], b: number[]) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
export function navigate(o: Outcome, f: Fix, now: number) {
  const base = streetFor(o, false, true);
  if (!base || !o.trip.space || !o.lift || o.trip.date !== todayNY(now))
    return {
      pause: "Check today’s elevator and entrance before navigating.",
    } as const;
  if (
    ![f.time, f.lat, f.lon, f.accuracy].every(Number.isFinite) ||
    f.time > now + 2000 ||
    now - f.time > 20000 ||
    f.accuracy <= 0 ||
    f.accuracy > 12
  )
    return {
      pause: "Waiting for a recent location accurate to 12 m or better.",
    } as const;
  const { g } = base;
  const here = project([f.lat, f.lon]);
  const matches = g.edges
    .map(([a, b], index) => {
      const p = g.points[a],
        q = g.points[b];
      const [x, y] = project(p),
        [u, v] = project(q);
      const dx = u - x,
        dy = v - y;
      const fraction = Math.max(
        0,
        Math.min(
          1,
          ((here[0] - x) * dx + (here[1] - y) * dy) / (dx * dx + dy * dy || 1),
        ),
      );
      const point = p.map((n, i) => n + (q[i] - n) * fraction);
      const xy = project(point);
      return { index, fraction, point, xy, gap: distance(here, xy) };
    })
    .sort((a, b) => a.gap - b.gap);
  const nearest = matches[0];
  if (nearest.gap > Math.min(9, f.accuracy + 3))
    return {
      pause: "Outside the mapped paths. Check your surroundings and location.",
    } as const;
  if (
    matches.some((m) => m.gap <= f.accuracy && distance(m.xy, nearest.xy) > 6)
  )
    return {
      pause: "Several paths fit this location. Waiting for a clearer signal.",
    } as const;
  // During navigation exclude currently corroborated blockages, even for later planned arrivals.
  const live = { ...o, trip: { ...o.trip, time: "00:00" } };
  const { avoid, partial } = restrictions(live);
  const r = route(o.trip.space, o.lift.id, !!o.curbFilter, avoid, nearest);
  if (!r)
    return {
      pause:
        "No matching path from here. Check blockages and curb requirements.",
    } as const;
  const legs = planLegs(r);
  const headings = [
    "north",
    "northeast",
    "east",
    "southeast",
    "south",
    "southwest",
    "west",
    "northwest",
  ];
  const steps = legs.map((leg, i) => {
    const c = r.g.crossings[leg.id];
    const delta = i
      ? (headings.indexOf(leg.direction) -
          headings.indexOf(legs[i - 1].direction) +
          8) %
        8
      : 0;
    const turn =
      i === 0
        ? "Head"
        : delta === 0
          ? "Continue"
          : delta === 4
            ? "Reverse direction"
            : delta < 4
              ? "Turn right"
              : "Turn left";
    const text = c
      ? "Check " + c.road + " crossing · " + leg.direction
      : turn + " " + leg.direction + " on " + g.paths[Number(leg.id)][0];
    const note = c
      ? (paired(c) ? "Both curbs mapped. " : "Curb details incomplete. ") +
        (c.type === "unmarked" ? "Unmarked crossing. " : "") +
        "Check signals and traffic on site."
      : g.paths[Number(leg.id)][1]
        ? "Incline mapped. Check grade."
        : "";
    return {
      text,
      note,
      meters: Math.max(1, Math.round(leg.meters)),
      id: leg.id,
    };
  });
  const near =
    r.meters <= 5 && f.accuracy <= 5 && nearest.gap <= 4 && !r.crossings.length;
  if (!steps.length && !near)
    return {
      pause: "Near the mapped endpoint. Waiting for a more precise location.",
    } as const;
  return { r, steps, near, partial, offset: Math.round(nearest.gap) } as const;
}
