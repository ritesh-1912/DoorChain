// Read a private file via stdin. Never print individual rows.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export function score(text) {
  const rows = text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter((x) => x && x !== "Doorchain study v1")
    .map((x) => x.split(" | "));
  if (!rows.length || rows.length % 2) throw Error("Expected complete pairs");
  const times = [],
    orders = { planner: 0, separate: 0 },
    directions = { uptown: 0, downtown: 0 };
  const stats = () => ({
    perfect: 0,
    wrongLift: 0,
    wrongEntrance: 0,
    unsupportedCrossing: 0,
    unsure: 0,
  });
  const byMethod = { planner: stats(), separate: stats() };
  let unavailable = 0,
    interrupted = 0;
  for (let i = 0; i < rows.length; i += 2) {
    const pair = rows.slice(i, i + 2);
    for (const [method, dir, time, a, b, c, issue, ...extra] of pair) {
      if (
        !["planner", "separate"].includes(method) ||
        !["uptown", "downtown"].includes(dir) ||
        !/^\d{1,6}$/.test(time) ||
        ![a, b, c].every((v) => ["wrong", "correct", "unsure"].includes(v)) ||
        !["No", "Interrupted", "Unavailable"].includes(issue) ||
        extra.length
      )
        throw Error("Invalid pair " + (1 + i / 2));
    }
    if (pair[0][0] === pair[1][0] || pair[0][1] === pair[1][1])
      throw Error("Unmatched tasks");
    if (pair.some((r) => r[6] === "Unavailable")) {
      unavailable++;
      continue;
    }
    if (pair.some((r) => r[6] === "Interrupted")) {
      interrupted++;
      continue;
    }
    orders[pair[0][0]]++;
    let delta = 0;
    for (const [method, dir, time, a, b, c] of pair) {
      const s = byMethod[method];
      if (method === "planner") directions[dir]++;
      delta += Number(time) * (method === "planner" ? -1 : 1);
      if ([a, b, c].every((x) => x === "correct")) s.perfect++;
      if (a === "wrong") s.wrongLift++;
      if (b === "wrong") s.wrongEntrance++;
      if (c === "wrong") s.unsupportedCrossing++;
      s.unsure += [a, b, c].filter((x) => x === "unsure").length;
    }
    times.push(delta);
  }
  times.sort((a, b) => a - b);
  return {
    pairs: rows.length / 2,
    usable: times.length,
    unavailable,
    interrupted,
    firstMethod: orders,
    plannerDirection: directions,
    byMethod,
    medianSeparateMinusPlannerSeconds: times.length
      ? (times[Math.floor(times.length / 2)] +
          times[Math.floor((times.length - 1) / 2)]) /
        2
      : null,
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(score(readFileSync(0, "utf8")), null, 2));
