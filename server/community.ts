import { lifetime, type Observation, type Bulletin } from "../src/community.ts";
export type Vote = {
  way: Observation["way"];
  browser: string;
  network: string;
  blocked: boolean;
  time: number;
};
export function active(rows: Vote[], now: number) {
  return rows
    .filter((v) => v.time + lifetime > now)
    .filter(
      (v, _, all) => v.blocked || all.some((b) => b.way === v.way && b.blocked),
    );
}
// One vote per browser and per network for a section. Repeating a vote cannot renew it.
export function applyVote(
  input: Vote[],
  way: Observation["way"],
  action: Observation["action"],
  browser: string,
  network: string,
  time: number,
) {
  const rows = active(input, time);
  const own = rows.find((v) => v.way === way && v.browser === browser);
  if (action === "withdraw")
    return own
      ? active(
          rows.filter((v) => v !== own),
          time,
        )
      : undefined;
  if (rows.some((v) => v.way === way && v.network === network && v !== own))
    return;
  const blocked = action === "blocked";
  if (own?.blocked === blocked) return;
  if (!blocked && !rows.some((v) => v.way === way && v.blocked)) return;
  const kept = rows.filter((v) => v !== own);
  if (
    kept.length >= 200 ||
    kept.filter((v) => v.network === network).length >= 8
  )
    return;
  kept.push({ way, browser, network, blocked, time });
  const group = kept.filter((v) => v.way === way);
  const since = Math.max(...group.filter((v) => v.blocked).map((v) => v.time));
  if (group.filter((v) => !v.blocked && v.time > since).length >= 2)
    return kept.filter((v) => v.way !== way);
  return active(kept, time);
}
export function summarize(input: Vote[], at: number): Bulletin {
  const rows = active(input, at);
  return {
    at,
    items: [...new Set(rows.filter((r) => r.blocked).map((r) => r.way))].map(
      (way) => {
        const group = rows.filter((v) => v.way === way);
        const times = group
          .filter((v) => v.blocked)
          .map((v) => v.time)
          .sort((a, b) => b - a);
        const latest = times[0];
        return {
          way,
          latest,
          blocked: times.length,
          clear: group.filter((v) => !v.blocked && v.time > latest).length,
          expires: latest + lifetime,
          until: times.length >= 2 ? times[1] + lifetime : 0,
        };
      },
    ),
  };
}
export function networkGroup(ip: string) {
  if (!ip.includes(":")) return ip;
  // Canonicalize the first 64 bits, including compressed IPv6 addresses.
  const [l, r] = ip.split("::");
  const left = l ? l.split(":") : [],
    right = r ? r.split(":") : [];
  return [
    ...left,
    ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"),
    ...right,
  ]
    .slice(0, 4)
    .map((x) => Number.parseInt(x, 16).toString(16))
    .join(":");
}
