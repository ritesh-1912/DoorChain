import React, { useState, useRef } from "react";
import { room, type Community } from "./useCommunity.ts";
import { nearbyReports, type StreetRoute } from "./street.ts";
import type { Outcome } from "./outcome.ts";
import type { Observation } from "./community.ts";
type Way = Observation["way"];
export type Choice = Pick<Observation, "action" | "way">;
function name(g: StreetRoute["g"], id: Way) {
  if (typeof id === "string") return g.crossings[id].road + " crossing";
  const p = g.paths[id][0];
  const edges = g.edges.filter((e) => e[2] === id);
  const [a, b] = edges[Math.floor(edges.length / 2)];
  const [lat, lon] = g.points[a],
    other = g.points[b];
  return (
    p +
    " near " +
    ((lat + other[0]) / 2).toFixed(5) +
    ", " +
    ((lon + other[1]) / 2).toFixed(5)
  );
}
function link(g: StreetRoute["g"], id: Way) {
  return (
    "https://www.openstreetmap.org/way/" +
    (typeof id === "string" ? g.crossings[id].way : id)
  );
}
export function CommunityPanel({
  o,
  g,
  community,
  choice,
  select,
}: {
  o: Outcome;
  g: StreetRoute["g"];
  community: Community;
  choice?: Choice;
  select: (value?: Choice) => void;
}) {
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    if (choice) dialog.current?.showModal();
    else dialog.current?.close();
  }, [choice]);
  const items = nearbyReports(o, community.now);
  const labels = {
    blocked: "I see a blockage",
    clear: "I see it clear",
    withdraw: "Withdraw my observation",
  };
  async function confirm() {
    if (!choice || busy) return;
    wait(true);
    try {
      say(await community.publish(choice.way, choice.action));
    } catch {
      say(
        "Update could not be confirmed. Check the latest reports before trying again.",
      );
    } finally {
      select();
      wait(false);
    }
  }
  return (
    <section className="community" aria-label="Community reports">
      <div className="row">
        <h3>Community reports</h3>
        <span className="connection">
          {room ? "Isolated rehearsal · " : ""}
          {
            {
              live: "Live",
              polling: "Refreshing",
              connecting: "Connecting",
              offline: "Offline",
            }[community.state]
          }
        </span>
      </div>
      <details className="reportInfo">
        <summary>When does a report change my route?</summary>
        <p className="detail">
          One report warns you. Two browsers on separate networks trigger a
          detour for arrivals during the overlap of their 90-minute reports.
          Conditions can change.
        </p>
      </details>
      <div role="status">
        {message && <p>{message}</p>}
        {community.state === "offline" ? (
          <p>Live updates interrupted. Earlier reports may still apply.</p>
        ) : community.board && !items.length ? (
          <p>No active reports in this map.</p>
        ) : null}
        {items.map((r) => (
          <div className="incident" key={r.way}>
            <strong>
              {r.excluded
                ? "Corroborated · Avoided"
                : r.until > community.now
                  ? "Outside your arrival window"
                  : "Unconfirmed · Check access"}
            </strong>
            <p>
              <a href={link(g, r.way)} target="_blank" rel="noreferrer">
                {name(g, r.way)} ↗
              </a>
            </p>
            <p>
              {r.blocked} blocked · {r.clear} clear since latest blockage ·
              Latest report expires at{" "}
              {new Date(r.expires).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
                timeZone: "America/New_York",
              })}{" "}
              ET
            </p>
            <div className="actions">
              {(["blocked", "clear", "withdraw"] as const).map((action) => (
                <button
                  className="secondary"
                  key={action}
                  onClick={() => select({ way: r.way, action })}
                >
                  {labels[action]}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="confirm-report"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) select();
        }}
      >
        {choice && (
          <>
            <h2 id="confirm-report">
              {choice.action === "withdraw"
                ? "Withdraw your observation?"
                : "Share what you see now?"}
            </h2>
            <p>
              <strong>{labels[choice.action]}</strong> ·{" "}
              <a href={link(g, choice.way)} target="_blank" rel="noreferrer">
                {name(g, choice.way)} ↗
              </a>
            </p>
            <p>
              {room
                ? "This test room is isolated from public routes."
                : "Only report first-hand conditions. Other visitors can see the section, counts and timing for up to 90 minutes."}
            </p>
            <p>
              Doorchain uses a random browser ID and a network address hash to
              prevent duplicate votes. No GPS or trip details are sent. Two
              later clear reports retire a blockage.
            </p>
            <div className="actions">
              <button
                className="secondary"
                disabled={busy}
                onClick={() => select()}
              >
                Cancel
              </button>
              <button disabled={busy} onClick={confirm}>
                {busy
                  ? "Sending…"
                  : choice.action === "withdraw"
                    ? "Withdraw"
                    : "Share observation"}
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
