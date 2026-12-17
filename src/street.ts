import { blocks } from "./works.ts";
import { DateTime } from "luxon";
import snapshot from "../data/streets.json" with { type: "json" };
import { places, stations, type Space, type Stop } from "./catalog.ts";
import type { Outcome } from "./outcome.ts";

type Anchor = { node: number; gap: number; point: number[] };
type End = [string, [string, string, number] | null];
export type Crossing = { way: number; road: string; type: string; ends: End[] };
type Graph = {
  anchors: Record<string, Anchor>;
  points: Record<number, number[]>;
  edges: [number, number, number | string][];
  paths: Record<number, [string, string | null, string | null]>;
  crossings: Record<string, Crossing>;
};
const graphs = snapshot as unknown as Record<Stop, Graph>;
export const project = ([lat, lon]: number[]) => [lon * 84300, lat * 111100];
export function paired(c: Crossing) {
  return (
    c.ends.length === 2 &&
    c.ends.every(([k]) => k === "lowered" || k === "flush")
  );
}
type Edge = { to: number; meters: number; cost: number; id: number | string };
type Avoid = Set<string | number>;
export function edgeKey(a: number, b: number) {
  return Math.min(a, b) + ":" + Math.max(a, b);
}
export function route(
  space: Space,
  lift: string,
  strict = false,
  avoid: Avoid = new Set(),
  origin?: { index: number; fraction: number; point: number[] },
) {
  const stop = places[space].stop;
  const station = stations[stop];
  if (lift !== station.uptown && lift !== station.downtown) return;
  let g = graphs[stop];
  let start = g.anchors[lift] ?? g.anchors.house;
  const end = g.anchors[space];
  if (origin) {
    const { index, fraction, point } = origin;
    const [a, b, id] = g.edges[index];
    const node =
      fraction === 0 ? a : fraction === 1 ? b : Number.MIN_SAFE_INTEGER;
    if (node !== a && node !== b) {
      if (avoid.has(edgeKey(a, b))) return;
      const edges = g.edges.slice();
      edges.splice(index, 1, [a, node, id], [node, b, id]);
      g = { ...g, edges, points: { ...g.points, [node]: point } };
    }
    start = { node, point, gap: 0 };
  }
  const links = new Map<number, Edge[]>();
  for (const [a, b, id] of g.edges) {
    if (avoid.has(id) || avoid.has(edgeKey(a, b))) continue;
    const c = g.crossings[id];
    if (c && strict && (!paired(c) || c.type === "unmarked")) continue;
    const [x, y] = project(g.points[a]),
      [u, v] = project(g.points[b]);
    const meters = Math.hypot(u - x, v - y);
    // Prefer documented curb transitions and signalised crossings. Costs are not durations.
    let weight = 1;
    if (c) {
      weight += 0.5;
      if (!paired(c)) weight += 2;
      if (c.type !== "traffic_signals") weight += 1;
      if (c.type === "unmarked") weight += 5;
      const [first, last] = c.ends;
      if (!first[1] || !last[1] || first[1][0] === last[1][0]) weight += 0.5;
    }
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      if (!links.has(from)) links.set(from, []);
      links.get(from)!.push({ to, id, meters, cost: meters * weight });
    }
  }
  const cost = new Map([[start.node, 0]]);
  const prev = new Map<number, { from: number; edge: Edge }>();
  const queue = new Set([start.node]);
  while (queue.size) {
    let from = queue.values().next().value!;
    for (const v of queue) if (cost.get(v)! < cost.get(from)!) from = v;
    if (from === end.node) break;
    queue.delete(from);
    for (const edge of links.get(from) ?? []) {
      const total = cost.get(from)! + edge.cost;
      if (total >= (cost.get(edge.to) ?? Infinity)) continue;
      cost.set(edge.to, total);
      prev.set(edge.to, { from, edge });
      queue.add(edge.to);
    }
  }
  if (start.node !== end.node && !prev.has(end.node)) return;
  const edges: Edge[] = [];
  for (let v = end.node; v !== start.node;) {
    const entry = prev.get(v)!;
    edges.unshift(entry.edge);
    v = entry.from;
  }
  const nodes = [start.node, ...edges.map((e) => e.to)];
  const crossings = edges.flatMap((e, i) =>
    g.crossings[e.id] && edges[i - 1]?.id !== e.id
      ? [{ ...g.crossings[e.id], index: i }]
      : [],
  );
  const inclines = edges.some(
    (e) => typeof e.id === "number" && g.paths[e.id][1],
  );
  return {
    g,
    start,
    end,
    house: !!g.anchors.house,
    nodes,
    edges,
    crossings,
    inclines,
    meters: Math.round(edges.reduce((sum, e) => sum + e.meters, 0)),
  };
}
export type StreetRoute = NonNullable<ReturnType<typeof route>>;
export function streetFor(o: Outcome, strict = false, ignoreBlocks = false) {
  const { trip, door, lift } = o;
  if (
    trip.practice ||
    !trip.space ||
    !trip.dir ||
    !lift ||
    lift.stale ||
    lift.matches.length ||
    lift.listedDates.length ||
    door !== places[trip.space].entrance ||
    lift.id !== stations[places[trip.space].stop][trip.dir]
  )
    return;
  return route(
    trip.space,
    lift.id,
    strict,
    ignoreBlocks ? undefined : restrictions(o).avoid,
  );
}

export function streetSummary(o: Outcome) {
  if (o.trip.practice) return "";
  const r = streetFor(o, o.curbFilter);
  if (!r && streetFor(o, !!o.curbFilter, true))
    return "No mapped detour avoids the reported disruption. Do not rely on the original path.";
  if (!r)
    return o.curbFilter && streetFor(o)
      ? "No mapped path meets the curb filter."
      : "Street route withheld until the entrance and elevator checks are clear.";
  const info = restrictions(o);
  const gaps = r.crossings.filter((c) => !paired(c)).map((c) => c.road);
  return [
    "Mapped street estimate · " +
      r.meters +
      " m from the " +
      (r.house ? "station house" : "elevator area") +
      " to the venue approach.",
    "Crossings in order · " + r.crossings.map((c) => c.road).join(" → ") + ".",
    gaps.length
      ? "Check missing curb details at " + gaps.join(", ") + "."
      : "Lowered or flush curbs mapped at both ends of each crossing.",
    r.inclines ? "Verify the incline." : "",
    nearbyReports(o).some((r) => r.excluded)
      ? "Community-corroborated blockage avoided. Recheck before leaving."
      : nearbyReports(o).length
        ? "Community report nearby. Verify access."
        : "",
    info.avoid.size ? "Reported exclusions applied." : "",
    info.alerts.length
      ? info.alerts.length + " work or obstruction notices near this approach."
      : "",
    info.partial ? "City updates incomplete." : "City reports can be delayed.",
    "Endpoint gaps excluded. Street conditions unconfirmed.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function nearbyReports(o: Outcome, now = Date.now()) {
  if (!o.trip.space || o.trip.practice) return [];
  const g = graphs[places[o.trip.space].stop];
  const arrival = DateTime.fromISO(o.trip.date + "T" + o.trip.time, {
    zone: "America/New_York",
  }).toMillis();
  return (o.community?.items ?? [])
    .filter(
      (r) =>
        r.expires > now &&
        (typeof r.way === "number" ? g.paths[r.way] : g.crossings[r.way]),
    )
    .map((r) => ({ ...r, excluded: r.until > Math.max(now, arrival) }));
}
export function restrictions(o: Outcome) {
  const avoid: Avoid = new Set(o.blocked);
  const alerts: { id: string; label: string; excluded: boolean }[] = [];
  const { works: w, trip } = o;
  const now = Date.now();
  const partial =
    !!o.worksFailed ||
    !w ||
    now - w.checked > 600000 ||
    [w?.dot, w?.terms, w?.reports].some(
      (d) => !d || now - d > 72 * 3600000 || d > now + 60000,
    );
  for (const report of nearbyReports(o, now))
    if (report.excluded) avoid.add(report.way);
  if (!trip.space || !w) return { avoid, alerts, partial };
  const g = graphs[places[trip.space].stop];
  for (const p of w.permits) {
    if (trip.date < p.start || trip.date > p.end) continue;
    const [road, a, b, ids] = blocks[p.block];
    const relevant = ids.filter((id) => g.paths[id]);
    if (!relevant.length) continue;
    const excluded = p.closure || !!o.avoidWork;
    if (excluded) relevant.forEach((id) => avoid.add(id));
    alerts.push({
      id: p.id,
      label: [
        road + " · " + a + " to " + b,
        p.closure ? "Full sidewalk closure permitted under conditions" : p.kind,
        p.start + " – " + p.end,
      ].join(" · "),
      excluded,
    });
  }
  for (const report of w.incidents) {
    const age = DateTime.fromISO(trip.date, { zone: "America/New_York" }).diff(
      DateTime.fromISO(report.day, { zone: "America/New_York" }),
      "days",
    ).days;
    if (age < 0 || age > 14) continue;
    const [x, y] = project([report.lat, report.lon]);
    const hits: string[] = [];
    for (const [a, b] of g.edges) {
      const [u, v] = project(g.points[a]),
        [s, t] = project(g.points[b]);
      const dx = s - u,
        dy = t - v;
      const z = Math.min(
        1,
        Math.max(0, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1)),
      );
      if (Math.hypot(x - u - z * dx, y - v - z * dy) <= 12)
        hits.push(edgeKey(a, b));
    }
    if (!hits.length) continue;
    const excluded =
      report.kind === "Blocked - Construction" ||
      report.kind === "Sidewalk Collapsed" ||
      (age <= 1 &&
        ["Blocked Sidewalk", "Sidewalk Zone Blocked"].includes(report.kind)) ||
      !!o.avoidWork;
    if (excluded) hits.forEach((id) => avoid.add(id));
    alerts.push({
      id: report.id,
      label:
        "311 · " + report.kind + " · " + report.day + " · approximate location",
      excluded,
    });
  }
  return { avoid, alerts, partial };
}
