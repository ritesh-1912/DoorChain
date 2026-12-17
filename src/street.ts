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
export function route(space: Space, lift: string, strict = false) {
  const stop = places[space].stop;
  const station = stations[stop];
  if (lift !== station.uptown && lift !== station.downtown) return;
  const g = graphs[stop];
  const start = g.anchors[lift] ?? g.anchors.house;
  const end = g.anchors[space];
  const links = new Map<number, Edge[]>();
  for (const [a, b, id] of g.edges) {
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
  if (!prev.has(end.node)) return;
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
export function streetFor(o: Outcome, strict = false) {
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
  return route(trip.space, lift.id, strict);
}

export function streetSummary(o: Outcome) {
  if (o.trip.practice) return "";
  const r = streetFor(o, o.curbFilter);
  if (!r)
    return o.curbFilter && streetFor(o)
      ? "No mapped path meets the curb filter."
      : "Street route withheld until the entrance and elevator checks are clear.";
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
    "Endpoint gaps excluded. Street conditions unconfirmed.",
  ]
    .filter(Boolean)
    .join(" ");
}
