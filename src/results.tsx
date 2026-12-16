import React, { useState } from "react";
import { clock } from "../sdk/index.ts";
import { origins } from "./bridge.ts";
import {
  assess,
  assets,
  entrances,
  venue,
  hall,
  ramps,
  station,
  plan,
} from "./evidence.ts";
export type Trip = {
  practice: boolean;
  dir: "uptown" | "downtown" | "";
  space: "studio" | "lobby" | "";
  date: string;
  time: string;
  arrival: number;
  buffer: number;
};
export type Outcome = {
  trip: Trip;
  session: string;
  checked: string;
  notes: string[];
  policy?: ReturnType<typeof plan>;
  lift?: ReturnType<typeof assess>;
  door?: string;
  sessionAllowed: boolean;
  change?: string;
  trace?: import("./recovery.ts").Exchange[];
};
export function decide(
  trip: Trip,
  session: string,
  v: unknown,
  t: unknown,
  notes: string[],
  sessionAllowed: boolean,
): Outcome {
  const data: Outcome = {
    trip,
    session,
    notes,
    checked: new Date().toLocaleString(),
    sessionAllowed,
  };
  if (trip.practice) {
    if (v && t)
      try {
        data.policy = plan(v, t, trip.arrival, trip.buffer);
      } catch {
        notes.push("Practice sources did not match.");
      }
    return data;
  }
  if (t && trip.dir)
    try {
      data.lift = assess(t, trip.dir, trip.date + "T" + trip.time);
    } catch {
      notes.push("Inconsistent lift data.");
    }
  if (v)
    try {
      const result = venue.parse(v);
      if (result.id !== trip.space || entrances[result.id] !== result.entrance)
        throw Error();
      data.door = result.entrance;
    } catch {
      notes.push("Entrance could not be verified.");
    }
  return data;
}
function LinkRow({
  tag,
  title,
  children,
}: {
  tag: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <b className={tag === "?" ? "unknown" : ""}>{tag}</b>
      <div>
        <h3>{title}</h3>
        {children}
      </div>
    </li>
  );
}
export function headline(o: Outcome) {
  if (!o.trip.practice)
    return o.lift?.matches.length
      ? "Reported elevator conflict"
      : "Street connection unconfirmed";
  const p = o.policy;
  if (!p) return "Practice sources incomplete";
  if (p.best)
    return p.best.steps[0].edge.id + " · Arrive at " + clock(p.best.arrival!);
  if (p.alternative !== undefined)
    return "Arrive " + (o.trip.arrival - p.alternative) + " minutes earlier?";
  return p.state === "blocked" ? "No matching path" : "Connection unconfirmed";
}
export function summary(o: Outcome) {
  const { trip: t, policy: p, lift } = o;
  return [
    t.practice
      ? "Practice scenario · Juniper Theatre · Studio A"
      : "NYC · 66 St · " + t.dir + " · " + t.space,
    t.practice
      ? clock(t.arrival) +
        " arrival · " +
        t.buffer +
        " min buffer · revision " +
        (p?.site.revision ?? "unknown")
      : t.date +
        " " +
        t.time +
        " New York · " +
        (lift?.id ?? "Lift unconfirmed") +
        " · " +
        (o.door ?? "Entrance unconfirmed"),
    headline(o),
    ...o.notes,
    "Checked " + o.checked,
  ].join("\n");
}
export function Results({
  o,
  edit,
  again,
  accept,
}: {
  o: Outcome;
  edit: () => void;
  again: () => void;
  accept: (time: number) => void;
}) {
  const { trip: t, policy: p, lift, door } = o;
  const [msg, status] = useState("");
  const [question, setQuestion] = useState(
    "From the " +
      assets[t.dir || "uptown"].side +
      " side of Broadway at 66th, which step-free crossing reaches the " +
      t.space +
      " entrance? Will the door be staffed at " +
      t.time +
      " on " +
      t.date +
      "?",
  );
  const best = p?.best ?? p?.proposal;
  const [saved, setSaved] = useState(false);
  const save = () => {
    if (
      !confirm(
        "Save this summary and replace any previous one in this browser on " +
          location.origin +
          "?\n\n" +
          summary(o),
      )
    )
      return;
    try {
      localStorage.setItem("dc-plan", summary(o));
      setSaved(true);
      status("Saved on this device. No reservation was made.");
    } catch {
      status("Storage unavailable.");
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(question);
      status("Question copied.");
    } catch {
      status("Please select and copy the text manually.");
    }
  };
  return (
    <>
      <div className="row">
        <small>
          {t.practice
            ? "Practice scenario · Juniper Theatre"
            : "New York · 66 St–Lincoln Center"}
        </small>
        <button className="quiet" onClick={edit}>
          Edit trip
        </button>
      </div>
      <h1 className="resultTitle">
        {t.practice
          ? "Studio A"
          : t.space === "studio"
            ? "Griffin Sidewalk Studio"
            : "David Geffen Hall lobby"}
      </h1>
      <p>
        {t.practice
          ? clock(t.arrival) +
            " platform arrival · Target 19:00 · " +
            t.buffer +
            " min buffer"
          : t.dir + " · " + t.date + " · " + t.time + " New York time"}
      </p>
      <section role="status" className={"notice " + (p?.best ? "good" : "")}>
        <h2>{headline(o)}</h2>
        {!t.practice && (
          <p>
            {lift?.matches.length ? "A report overlaps your time. " : ""}Nearby
            ramp surveys date to 2018. The crossing and opening hours need
            checking.
          </p>
        )}
        {o.change && <p>{o.change}</p>}
        {o.notes.map((n) => (
          <p key={n}>{n}</p>
        ))}
        {p?.paths.map((path) => (
          <p key={path.steps[0].edge.id}>
            {path.steps[0].edge.id} ·{" "}
            {path.reasons.join(" · ") || "Room arrival " + clock(path.arrival!)}
          </p>
        ))}
      </section>
      {o.trace?.length ? (
        <details className="exchange" open={Boolean(p?.alternative)}>
          <summary>How the sites coordinated · {o.trace.length} steps</summary>
          {o.trace.map((entry, i) => (
            <div key={i}>
              <strong>{entry.source}</strong>
              <span>{entry.detail}</span>
            </div>
          ))}
        </details>
      ) : null}
      <div className="columns">
        <section>
          <h2>{p?.proposal ? "Proposed connections" : "Your connections"}</h2>
          {!t.practice ? (
            <ol>
              <LinkRow tag="1" title={t.dir + " platform"}>
                {lift ? (
                  <>
                    {lift.id} · {lift.serving}
                    <p>
                      {lift.stale
                        ? "Stale report. Recheck before use."
                        : lift.reports.length
                          ? "See listed disruptions below."
                          : "No report listed. Operation unconfirmed."}
                    </p>
                  </>
                ) : (
                  "Elevator status unavailable"
                )}
              </LinkRow>
              <LinkRow tag="?" title="Broadway crossing">
                Current curb and path conditions are unknown.
              </LinkRow>
              <LinkRow tag="3" title="Venue entrance">
                {door || "Entrance unavailable"}
                <p>Opening time needs confirmation.</p>
              </LinkRow>
            </ol>
          ) : best ? (
            <>
              <ol>
                <LinkRow tag="1" title="Platform">
                  {clock(p?.alternative ?? t.arrival)}
                </LinkRow>
                {best.steps.map(({ edge, time }, i) => (
                  <LinkRow
                    key={edge.id}
                    tag={String(i + 2)}
                    title={i === 2 ? "Studio A" : edge.id}
                  >
                    {clock(time!)} · {edge.duration} min
                    {edge.lastEntry !== undefined
                      ? " · Entry until " + clock(edge.lastEntry)
                      : ""}
                  </LinkRow>
                ))}
              </ol>
              <strong>{1140 - best.arrival!} minutes to spare</strong>
            </>
          ) : (
            <p>Missing evidence cannot be treated as a step-free path.</p>
          )}
        </section>
        <aside className="panel">
          {t.practice ? (
            <>
              <h2>
                {p?.alternative !== undefined
                  ? "Review the offer"
                  : "Change the conditions"}
              </h2>
              {p?.alternative !== undefined && (
                <>
                  <p>
                    Use the earlier arrival at {clock(p.alternative)}. We’ll
                    recheck both sources.
                  </p>
                  <button onClick={() => accept(p.alternative!)}>
                    Use earlier arrival
                  </button>
                  <button
                    className="quiet"
                    onClick={() =>
                      status("Original time kept. No change made.")
                    }
                  >
                    Keep original time
                  </button>
                </>
              )}
              {o.sessionAllowed && (
                <>
                  <p>
                    {!p
                      ? "Open the venue site to check your practice session."
                      : p.site.revision === 1
                        ? "Change the cutoff to 18:45 on the venue site, then return and recheck."
                        : t.buffer === 0 && t.arrival === 1120
                          ? "Try editing the trip to require 5 minutes to spare."
                          : "Edit the entry cutoff or ramp evidence and recheck the result."}
                  </p>
                  <a
                    href={origins.venue + "/#edit=" + o.session}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Edit venue policy ↗
                  </a>
                  <p>
                    Practice session · Revision {p?.site.revision ?? "unknown"}
                  </p>
                </>
              )}
              {!best && (
                <p>
                  Ask the venue to confirm the west ramp before planning this
                  connection.
                </p>
              )}
            </>
          ) : (
            <>
              <h2>Ask the venue</h2>
              <textarea
                aria-label="Question for the venue"
                rows={6}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button onClick={copy}>Copy question</button>
              <p>
                <a href={hall} target="_blank" rel="noreferrer">
                  Venue access guide ↗
                </a>
              </p>
              <p>Nothing is sent automatically.</p>
            </>
          )}
          <div role="status">{msg}</div>
        </aside>
      </div>
      {!t.practice && (
        <section className="sources">
          <h3>Source evidence</h3>
          {lift && (
            <>
              <p>
                Elevator data fetched {new Date(lift.revision).toLocaleString()}
                .{" "}
                {lift.timeVerified
                  ? ""
                  : "Times shown as listed. Time zone unverified, so no time-based verdict."}
              </p>
              {lift.reports.map((r, i) => (
                <p key={i}>
                  {r.equipment} · {r.reason} · {r.outagedate} to estimated{" "}
                  {r.estimatedreturntoservice}
                </p>
              ))}
            </>
          )}
          <p>
            Obtained from MTA and stored by Doorchain. Information may be
            delayed, incomplete or inaccurate.
          </p>
          <a href={station}>Station data ↗</a> ·{" "}
          <a href={ramps}>Ramp surveys ↗</a> ·{" "}
          <a href={hall}>Venue guide, reviewed Dec 16, 2026 ↗</a>
        </section>
      )}
      <details className="receipt">
        <summary>Connection details · {o.checked}</summary>
        <p>These reads use the Cognizant browser bridge. Chat is optional.</p>
        <p>
          Transit · {origins.transit} ·{" "}
          {p ? "juniper-arrivals" : (lift?.id ?? "No validated record")}
        </p>
        <p>
          Venue · {origins.venue} ·{" "}
          {p
            ? "Juniper revision " + p.site.revision
            : door
              ? t.space + " · 2026-12-16"
              : "No validated record"}
        </p>
        {p &&
          p.paths.map((path) => (
            <p key={path.steps[0].edge.id}>
              {path.steps
                .map(
                  (s) =>
                    s.edge.id +
                    " " +
                    (s.time === null ? "?" : clock(s.time)) +
                    (s.edge.lastEntry !== undefined
                      ? " (until " + clock(s.edge.lastEntry) + ")"
                      : ""),
                )
                .join(" → ")}
            </p>
          ))}
      </details>
      <div className="controls">
        <button onClick={again}>Recheck</button>
        <button className="secondary" disabled={saved} onClick={save}>
          {saved ? "Saved on device" : "Save summary"}
        </button>
      </div>
    </>
  );
}
