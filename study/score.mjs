// Read a private file via stdin. Never print individual rows.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return (
    (sorted[Math.floor(sorted.length / 2)] +
      sorted[Math.floor((sorted.length - 1) / 2)]) /
    2
  );
}
export function score(text) {
  const rows = text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter((x) => x && !/^Doorchain study v[12]$/.test(x))
    .map((x) => x.split(" | "));
  if (!rows.length || rows.length % 2) throw Error("Expected complete pairs");
  const version = rows[0].length === 11 ? 2 : 1;
  if (
    rows.some((r) => r.length !== (version === 2 ? 11 : 7)) ||
    text.includes("Doorchain study v" + (version === 2 ? 1 : 2))
  )
    throw Error("Check versions and row lengths before pooling");
  const ratings = () => ({ seconds: [], ease: [], confidence: [] });
  const samples = { planner: ratings(), separate: ratings() };
  const perfectPairs = { both: 0, plannerOnly: 0, separateOnly: 0, neither: 0 };
  let incompleteLinks = 0;
  const perfectTimes = [],
    easeDifferences = [];
  const times = [],
    orders = { planner: 0, separate: 0 },
    directions = { uptown: 0, downtown: 0 };
  const stats = () => ({
    perfect: 0,
    highConfidenceErrors: 0,
    scenarioCounts: {},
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
        (version === 2 &&
          (!/^[0-3]$/.test(extra[0]) ||
            !/^[012]$/.test(extra[1]) ||
            +extra[1] > (method === "planner" ? 1 : 2) ||
            !extra.slice(2).every((x) => /^[-1-5]$/.test(x))))
      )
        throw Error("Invalid pair " + (1 + i / 2));
    }
    if (pair[0][0] === pair[1][0] || pair[0][1] === pair[1][1])
      throw Error("Unmatched tasks");
    if (version === 2 && (+pair[0][7] ^ 1) !== +pair[1][7])
      throw Error("Unmatched scenarios");
    if (pair.some((r) => r[6] === "Unavailable")) {
      unavailable++;
      continue;
    }
    if (pair.some((r) => r[6] === "Interrupted")) {
      interrupted++;
      continue;
    }
    if (
      version === 2 &&
      pair.some((r) => +r[8] < (r[0] === "planner" ? 1 : 2))
    ) {
      incompleteLinks++;
      continue;
    }
    const planner = pair.find((r) => r[0] === "planner"),
      separate = pair.find((r) => r[0] === "separate");
    const perfect = (r) => r.slice(3, 6).every((x) => x === "correct");
    const category = perfect(planner)
      ? perfect(separate)
        ? "both"
        : "plannerOnly"
      : perfect(separate)
        ? "separateOnly"
        : "neither";
    perfectPairs[category]++;
    if (category === "both") perfectTimes.push(+separate[2] - +planner[2]);
    if (version === 2 && planner[9] !== "-" && separate[9] !== "-")
      easeDifferences.push(+planner[9] - +separate[9]);
    orders[pair[0][0]]++;
    let delta = 0;
    for (const [
      method,
      dir,
      time,
      a,
      b,
      c,
      ,
      scenario,
      ,
      ease,
      confidence,
    ] of pair) {
      const s = byMethod[method];
      if (method === "planner") directions[dir]++;
      samples[method].seconds.push(+time);
      if (version === 2) {
        s.scenarioCounts[scenario] = (s.scenarioCounts[scenario] ?? 0) + 1;
        if (ease !== "-") samples[method].ease.push(+ease);
        if (confidence !== "-") samples[method].confidence.push(+confidence);
        if (+confidence >= 4 && [a, b, c].includes("wrong"))
          s.highConfidenceErrors++;
      }
      delta += Number(time) * (method === "planner" ? -1 : 1);
      if ([a, b, c].every((x) => x === "correct")) s.perfect++;
      if (a === "wrong") s.wrongLift++;
      if (b === "wrong") s.wrongEntrance++;
      if (c === "wrong") s.unsupportedCrossing++;
      s.unsure += [a, b, c].filter((x) => x === "unsure").length;
    }
    times.push(delta);
  }
  function summarize(method) {
    const sample = samples[method];
    return {
      ...byMethod[method],
      medianSeconds: median(sample.seconds),
      easeRatings: sample.ease.length,
      medianEase: median(sample.ease),
      confidenceRatings: sample.confidence.length,
      medianConfidence: median(sample.confidence),
    };
  }
  return {
    pairs: rows.length / 2,
    usable: times.length,
    unavailable,
    interrupted,
    firstMethod: orders,
    plannerDirection: directions,
    byMethod: {
      planner: summarize("planner"),
      separate: summarize("separate"),
    },
    version,
    incompleteLinks,
    perfectPairs,
    medianSeparateMinusPlannerSeconds: median(times),
    medianSecondsSavedWhenBothPerfect: median(perfectTimes),
    pairedEaseCount: easeDifferences.length,
    medianPlannerMinusSeparateEase: median(easeDifferences),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(score(readFileSync(0, "utf8")), null, 2));
