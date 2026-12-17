import { places, stations, revision, type Space } from "./catalog.ts";
import { Ask } from "./Ask.tsx";
import { compareBuffer } from "./recovery.ts";
import React, { useState } from "react";
import { clock } from "../sdk/index.ts";
import { origins } from "./bridge.ts";
import { assess, venue, ramps, station, plan } from "./evidence.ts";
export type Trip = {
  practice: boolean;
  dir: "uptown" | "downtown" | "";
  space: Space | "";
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
  if (t && trip.dir && trip.space)
    try {
      data.lift = assess(
        t,
        trip.dir,
        trip.date + "T" + trip.time,
        Date.now(),
        places[trip.space].stop,
      );
    } catch {
      notes.push("Inconsistent lift data.");
    }
  if (v)
    try {
      const result = venue.parse(v);
      if (
        result.id !== trip.space ||
        places[result.id].entrance !== result.entrance ||
        result.revision !== revision(result.id)
      )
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
  if (!o.trip.practice) {
    if (o.lift?.matches.length) return "Reported elevator conflict";
    if (o.lift?.stale) return "Elevator report needs refreshing";
    if (o.lift?.listedDates.length)
      return o.lift.id + " has an outage listing for this date";
    if (!o.lift || !o.door) return "Access check incomplete";
    return "Street connection unconfirmed";
  }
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
      : "NYC · " +
        stations[places[t.space || "studio"].stop].name +
        " · " +
        t.dir +
        " · " +
        places[t.space || "studio"].name,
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
    ...(t.practice
      ? []
      : [
          "Street access and door hours unconfirmed.",
          ...(lift?.listedDates ?? []).map(
            (r) =>
              r.reason +
              " · " +
              r.outagedate +
              " to estimated " +
              r.estimatedreturntoservice +
              " as listed. Verify with MTA before travel.",
          ),
        ]),
    ...o.notes,
    "Checked " + o.checked,
  ].join("\n");
}
function Preview({
  policy,
  trip,
  apply,
}: {
  policy: NonNullable<Outcome["policy"]>;
  trip: Trip;
  apply: (b: number) => void;
}) {
  const [buffer, set] = useState(trip.buffer);
  const preview = compareBuffer(policy.site, trip.arrival, buffer);
  return (
    <section className="preview">
      <div>
        <small>Practice · Venue revision {preview.revision}</small>
        <h2>How much time do you need?</h2>
        <label htmlFor="buffer">
          Minutes to spare · <strong>{buffer}</strong>
        </label>
        <input
          id="buffer"
          type="range"
          min="0"
          max="60"
          value={buffer}
          onChange={(e) => set(e.target.valueAsNumber)}
        />
        <div className="row">
          <span>0 min</span>
          <span>60 min</span>
        </div>
      </div>
      <div>
        <p aria-live="polite">
          {preview.route ? (
            <>
              <strong>
                {preview.route} works at {preview.platform}.
              </strong>{" "}
              You reach Studio A at {preview.roomArrival}, by your{" "}
              {preview.roomBy} target.
            </>
          ) : preview.latestPlatform ? (
            <>
              <strong>Reach the platform by {preview.latestPlatform}.</strong>{" "}
              The {preview.platform} arrival misses your target. Recheck to look
              for a service.
            </>
          ) : (
            <>No complete path has enough evidence for this target.</>
          )}
        </p>
        <button
          className="secondary"
          disabled={buffer === trip.buffer}
          onClick={() => apply(buffer)}
        >
          Review this buffer
        </button>
        <span className="detail">Local estimate only. No new requests.</span>
      </div>
    </section>
  );
}
export function Results({
  o,
  edit,
  again,
  accept,
  testBuffer,
}: {
  o: Outcome;
  edit: () => void;
  again: () => void;
  accept: (time: number) => void;
  testBuffer: (buffer: number) => void;
}) {
  const { trip: t, policy: p, lift, door } = o;
  const place = places[t.space || "studio"],
    stopName = stations[place.stop].name;
  const [msg, status] = useState("");
  const [opened, markOpened] = useState(false);
  const [kept, keep] = useState(false);
  const offer = p?.alternative !== undefined && p.proposal && !kept;
  const resolved = p?.best && t.arrival === 1110 && p.site.revision > 1;
  const [question, setQuestion] = useState(
    "From " +
      stopName +
      (lift ? " elevator " + lift.id : "") +
      ", which step-free crossing reaches " +
      (door ? door : "the " + place.name + " entrance") +
      "? Will the door be staffed at " +
      t.time +
      " on " +
      t.date +
      "?",
  );
  const best = kept ? undefined : (p?.best ?? p?.proposal);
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
            : "New York · " + stopName}
        </small>
        <button className="quiet" onClick={edit}>
          Edit trip
        </button>
      </div>
      <h1 className="resultTitle">{t.practice ? "Studio A" : place.name}</h1>
      <p>
        {t.practice
          ? clock(t.arrival) +
            " platform arrival · Target 19:00 · " +
            t.buffer +
            " min buffer"
          : t.dir + " · " + t.date + " · " + t.time + " New York time"}
      </p>
      <section role="status" className={"notice " + (p?.best ? "good" : "")}>
        <h2>{kept ? "Original time kept · No matching path" : headline(o)}</h2>
        {!t.practice && (
          <p>
            {lift?.matches.length
              ? "A report overlaps your time. "
              : lift?.listedDates.length
                ? "The printed dates include your trip day. Check the exact time with MTA. "
                : ""}
            {lift && door
              ? "The elevator and venue entrance are listed separately. "
              : ""}
            Check the street crossing and door hours before leaving.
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
      <div className="columns">
        <section>
          <h2>{offer ? "Proposed connections" : "Your connections"}</h2>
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
              <LinkRow tag="?" title="Street connection">
                Current curb and path conditions are unknown. Confirm the
                step-free approach with staff.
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
            <p>
              {p?.state === "blocked"
                ? "Neither path meets every condition at this time."
                : "Missing evidence cannot be treated as a step-free path."}
            </p>
          )}
        </section>
        <aside className="panel">
          {t.practice ? (
            <>
              <h2>
                {offer
                  ? "Review the offer"
                  : kept
                    ? "Original time kept"
                    : resolved
                      ? "Plan updated"
                      : opened
                        ? "Ready to recheck?"
                        : p?.site.revision === 1
                          ? "Try an earlier closing"
                          : "Check another option"}
              </h2>
              {offer && p?.alternative !== undefined && (
                <>
                  <div className="ticket">
                    <div>
                      <small>Platform</small>
                      <strong>{clock(p.alternative)}</strong>
                    </div>
                    <span aria-hidden="true">→</span>
                    <div>
                      <small>Studio A</small>
                      <strong>{clock(p.proposal!.arrival!)}</strong>
                    </div>
                  </div>
                  <p>
                    {1140 - p.proposal!.arrival!} minutes to spare · {t.buffer}{" "}
                    required. We’ll check both sites again before changing the
                    plan.
                  </p>
                  <button onClick={() => accept(p.alternative!)}>
                    Use earlier arrival
                  </button>
                  <button className="quiet" onClick={() => keep(true)}>
                    Keep original time
                  </button>
                </>
              )}
              {kept && (
                <button onClick={() => keep(false)}>Review alternative</button>
              )}
              {resolved && (
                <p>
                  The earlier service gets you to Studio A with{" "}
                  {1140 - p.best!.arrival!} minutes to spare. You can save your
                  practice summary below.
                </p>
              )}
              {o.sessionAllowed && !offer && !kept && (
                <>
                  <p>
                    {opened
                      ? "Once the venue confirms the change, run a new check using the same trip."
                      : !p
                        ? "Open the venue site to check your practice session."
                        : p.site.revision === 1
                          ? "Change the cutoff to 18:45 on the venue site, then return and recheck."
                          : t.buffer === 0 && t.arrival === 1120
                            ? "Try editing the trip to require 5 minutes to spare."
                            : "Edit the entry cutoff or ramp evidence and recheck the result."}
                  </p>
                  {opened && (
                    <button onClick={again}>Recheck updated policy</button>
                  )}
                  <a
                    className={opened || resolved ? "" : "venueLink"}
                    onClick={() => markOpened(true)}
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
              {!best && !kept && p?.state === "unknown" && (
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
                <a href={place.source} target="_blank" rel="noreferrer">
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
                <p
                  key={i}
                  className={lift.listedDates.includes(r) ? "listed" : ""}
                >
                  {lift.listedDates.includes(r) && (
                    <strong>Date listed · </strong>
                  )}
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
          <a href="https://www.mta.info/elevator-escalator-status">
            Check MTA lift status ↗
          </a>{" "}
          · <a href={station}>Station data ↗</a> ·{" "}
          <a href={ramps}>Ramp surveys ↗</a> ·{" "}
          <a href={place.source}>
            Venue guide · {revision(t.space || "studio")} ↗
          </a>
        </section>
      )}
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
      {p && <Preview policy={p} trip={t} apply={testBuffer} />}
      {location.protocol === "https:" && <Ask o={o} summary={summary(o)} />}
      <section className="followup">
        <h3>Ask about this check</h3>
        <p>
          Select a question to draft it in chat. You choose whether to send it
          to your model.
        </p>
        {(t.practice
          ? [
              "Why did the two paths give different results?",
              "Would four minutes to spare work on this practice trip?",
            ]
          : [
              "Which part of my trip still needs checking?",
              "Ask the venue agent which entrance serves the " + t.space + ".",
            ]
        ).map((q) => (
          <button
            key={q}
            className="secondary"
            onClick={() => {
              const input =
                document.querySelector<HTMLInputElement>("#ns-input");
              if (!input || input.disabled) {
                document.querySelector("#assistant")?.scrollIntoView();
                return;
              }
              if (
                input.value &&
                input.value !== q &&
                !window.confirm("Replace your unsent question?")
              )
                return;
              input.value = q;
              input.dispatchEvent(new Event("input", { bubbles: true }));
              input.focus();
              input.scrollIntoView({ block: "center" });
            }}
          >
            {q}
          </button>
        ))}
      </section>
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
        <button className="secondary" disabled={saved || kept} onClick={save}>
          {saved ? "Saved on device" : "Save summary"}
        </button>
      </div>
    </>
  );
}
