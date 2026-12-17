import { useState, useEffect } from "react";
import type { Frame } from "./activity.ts";
const icons = {
  transit:
    "M5 15V6Q5 3 8 3H16Q19 3 19 6V15Q19 18 16 18H8Q5 18 5 15ZM5 11H19M8 14h1m6 0h1M9 18l-3 3m9-3 3 3",
  planner: "M3 20V9a6 6 0 0112 0v11M9 20v-6a6 6 0 0112 0v6",
  venue: "M2 9L12 3l10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M3 21h18",
};
function Elapsed({ ms }: { ms: number }) {
  const [value, set] = useState(ms);
  useEffect(() => {
    const start = performance.now() - ms;
    set(ms);
    const id = setInterval(() => set(performance.now() - start), 200);
    return () => clearInterval(id);
  }, [ms]);
  return <>{(value / 1000).toFixed(1)} s</>;
}
export function AgentMap({ frames }: { frames: Frame[] }) {
  const [cursor, select] = useState<number | null>(null);
  if (!frames.length) return null;
  const last = frames.length - 1;
  const live = frames[last].planner !== "Finished";
  const pos = live ? last : Math.min(cursor ?? last, last);
  const frame = frames[pos];
  return (
    <section className="rail" aria-label="Agent activity">
      <div className="railTop">
        <strong>Agent exchange</strong>
        <span>
          {live ? "● Live" : pos === last ? "Complete" : "History"} ·{" "}
          {live ? (
            <Elapsed ms={frame.ms} />
          ) : (
            (frame.ms / 1000).toFixed(2) + " s"
          )}
        </span>
      </div>
      <div className="railNodes">
        {(["transit", "planner", "venue"] as const).map((key) => {
          const state = frame[key];
          const active = [
            "Reading",
            "Searching",
            "Rechecking",
            "Checking",
            "Reviewing",
          ].includes(state);
          return (
            <div
              key={key}
              className={
                "stop " + key + " " + state + (active && live ? " active" : "")
              }
            >
              {key !== "planner" && (
                <svg
                  aria-hidden="true"
                  className="track"
                  viewBox="0 0 200 48"
                  preserveAspectRatio="none"
                >
                  <path d="M0 24H65C90 24 90 8 115 8H140C165 8 165 24 190 24H200" />
                  <path d="M0 24H65C90 24 90 8 115 8H140C165 8 165 24 190 24H200" />
                </svg>
              )}
              <span className="stationIcon">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="26"
                  height="26"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <path d={icons[key]} />
                </svg>
              </span>
              <strong>{key[0].toUpperCase() + key.slice(1)}</strong>
              <span>{state}</span>
            </div>
          );
        })}
      </div>
      <div className="railCaption" role="status" aria-atomic="true">
        {frame.detail}
      </div>
      <div className="railFoot">
        <span>
          {frame.reads} {frame.reads === 1 ? "read" : "reads"} ·{" "}
          {live ? "In progress" : "Event " + (pos + 1) + " of " + frames.length}
        </span>
        {!live && (
          <div>
            <button
              type="button"
              aria-label="Previous event"
              disabled={!pos}
              onClick={() => select(pos - 1)}
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Next event"
              disabled={pos === last}
              onClick={() => select(pos + 1)}
            >
              →
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
