import { z } from "zod";
export const minute = z.number().int().min(0).max(1439);
export const link = z.strictObject({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  duration: minute.nullable(),
  stepFree: z.boolean().nullable(),
  lastEntry: minute.optional(),
});
export const pack = z.strictObject({
  mode: z.literal("practice"),
  id: z.string().min(1),
  revision: z.number().int().nonnegative(),
  destination: z.string().min(1),
  links: z.array(link).min(1).max(36),
});
export type Link = z.infer<typeof link>;
export type Pack = z.infer<typeof pack>;
export const clock = (m: number) =>
  String(Math.floor(m / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");
export const minutes = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
export type Path = {
  steps: { edge: Link; time: number | null }[];
  state: "supported" | "unknown" | "blocked";
  reasons: string[];
  arrival: number | null;
};
export function evaluate(
  input: Pack,
  arrival: number,
  deadline: number,
  buffer: number,
) {
  const { links, destination } = pack.parse(input);
  [arrival, deadline, buffer].forEach((v) => minute.parse(v));
  if (new Set(links.map((e) => e.id)).size !== links.length)
    throw Error("Conflicting connection IDs");
  const paths: Path[] = [];
  let visits = 0;
  function walk(node: string, edges: Link[], seen: Set<string>) {
    if (++visits > 500) throw Error("Too many connections");
    if (node === destination && edges.length) {
      let time: number | null = arrival;
      let blocked = false,
        unknown = false;
      const reasons: string[] = [];
      const steps: Path["steps"] = [];
      for (const edge of edges) {
        if (!edge.stepFree || edge.duration === null) {
          if (edge.stepFree === false) {
            blocked = true;
            reasons.push(edge.id + " requires stairs");
          } else {
            unknown = true;
            reasons.push(edge.id + " unconfirmed");
          }
        }
        time =
          time === null || edge.duration === null ? null : time + edge.duration;
        if (
          time !== null &&
          edge.lastEntry !== undefined &&
          time > edge.lastEntry
        ) {
          blocked = true;
          reasons.push(
            edge.id + " misses entry by " + (time - edge.lastEntry) + " min",
          );
        }
        steps.push({ edge, time });
      }
      if (time !== null && time + buffer > deadline) {
        blocked = true;
        reasons.push(
          "Needs " +
            (time + buffer - deadline) +
            " more min to meet your target",
        );
      }
      paths.push({
        steps,
        state: blocked ? "blocked" : unknown ? "unknown" : "supported",
        reasons,
        arrival: time,
      });
      return;
    }
    for (const edge of links)
      if (edge.from === node && !seen.has(edge.to))
        walk(edge.to, [...edges, edge], new Set([...seen, edge.to]));
  }
  walk("platform", [], new Set(["platform"]));
  const best = paths
    .filter((p) => p.state === "supported")
    .sort(
      (a, b) =>
        a.arrival! - b.arrival! ||
        a.steps[0].edge.id.localeCompare(b.steps[0].edge.id),
    )[0];
  return {
    paths,
    best,
    state: best
      ? "supported"
      : paths.length && paths.every((p) => p.state === "blocked")
        ? "blocked"
        : "unknown",
  };
}
