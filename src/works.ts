import { z } from "zod";
// Reviewed sidewalk ways in the four local graphs. A block permit never identifies a precise curb.
export const blocks = [
  [
    "BROADWAY",
    "WEST 65 STREET",
    "WEST 66 STREET",
    [526256108, 526256111, 526256103],
  ],
  [
    "BROADWAY",
    "WEST 64 STREET",
    "WEST 65 STREET",
    [1416887589, 1080306766, 1233025701, 1233025700],
  ],
  ["BROADWAY", "WEST 72 STREET", "WEST 73 STREET", [1100754214]],
  ["BROADWAY", "WEST 73 STREET", "WEST 74 STREET", [942511254]],
  ["BROADWAY", "WEST 74 STREET", "WEST 75 STREET", [942511256]],
  ["BROADWAY", "WEST 94 STREET", "WEST 95 STREET", [1098897150, 937741970]],
  ["BROADWAY", "WEST 95 STREET", "WEST 96 STREET", [937741969]],
  ["WEST 95 STREET", "BROADWAY", "WEST END AVENUE", [1098897107]],
  ["EAST 23 STREET", "PARK AVENUE SOUTH", "MADISON AVENUE", [1111981324]],
  [
    "EAST 23 STREET",
    "MADISON AVENUE",
    "5 AVENUE",
    [428569357, 1112436333, 1112436332],
  ],
  ["EAST 23 STREET", "MADISON AVENUE", "BROADWAY", [428569357, 1112436333]],
  ["EAST 23 STREET", "BROADWAY", "5 AVENUE", [1112436332]],
  ["WEST 23 STREET", "5 AVENUE", "6 AVENUE", [1111974006]],
  ["WEST 23 STREET", "6 AVENUE", "7 AVENUE", [1111767668]],
] as const;
export function blockIndex(street: string, a: string, b: string) {
  const normalize = (s: string) => s.trim().toUpperCase().replace(/\s+/g, " ");
  return blocks.findIndex(
    ([road, from, to]) =>
      road === normalize(street) &&
      ((from === normalize(a) && to === normalize(b)) ||
        (from === normalize(b) && to === normalize(a))),
  );
}
const day = z.iso.date();
export const permit = z.object({
  id: z.string().regex(/^M[A-Z0-9]+$/),
  block: z
    .number()
    .int()
    .min(0)
    .max(blocks.length - 1),
  kind: z.string().max(100),
  start: day,
  end: day,
  closure: z.boolean(),
});
export const incident = z.object({
  id: z.string().regex(/^\d+$/),
  day,
  kind: z.string().max(80),
  lat: z.number().min(40.7).max(40.82),
  lon: z.number().min(-74.02).max(-73.94),
});
export const feed = z.object({
  checked: z.number(),
  dot: z.number().nullable(),
  reports: z.number().nullable(),
  terms: z.number().nullable(),
  permits: z.array(permit).max(1000),
  incidents: z.array(incident).max(1000),
});
export type Works = z.infer<typeof feed>;

export async function fetchWorks(signal: AbortSignal) {
  try {
    const response = await fetch("/api/works", {
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) return;
    return feed.parse(await response.json());
  } catch {
    return;
  }
}
// A failed refresh must not silently reopen a path.
export function refreshed(old: Works | undefined, next: Works | undefined) {
  if (!next || (old && old.checked > next.checked))
    return { works: old, worksFailed: true };
  const reportsLost =
    !next.reports || !!(old?.reports && old.reports > next.reports);
  const permitsLost =
    !next.dot ||
    !next.terms ||
    !!(old?.dot && old.dot > next.dot) ||
    !!(old?.terms && old.terms > next.terms);
  const works = { ...next };
  if (old && reportsLost) {
    works.reports = old.reports;
    works.incidents = old.incidents;
  }
  if (old && permitsLost) {
    works.terms = old.terms;
    works.dot = old.dot;
    works.permits = [
      ...old.permits,
      ...next.permits.filter((p) => !old.permits.some((q) => q.id === p.id)),
    ];
  }
  return { works, worksFailed: reportsLost || permitsLost };
}
