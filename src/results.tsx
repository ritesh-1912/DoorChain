import { arrivalLabel, checkedAt, dateLabel } from "./display.ts";
import { StreetMap } from "./StreetMap.tsx";
import { AgentMap } from "./AgentMap.tsx";
import { places, stations, revision } from "./catalog.ts";
import { Ask } from "./Ask.tsx";
import { compareBuffer } from "./recovery.ts";
import React, { useState } from "react";
import { clock } from "../sdk/index.ts";
import { origins } from "./bridge.ts";
import { ramps, station } from "./evidence.ts";
import { type Outcome, type Trip, summary, headline } from "./outcome.ts";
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
  community,
  onAvoid,
  onCurbFilter,
  o,
  edit,
  again,
  accept,
  checkDate,
  testBuffer,
}: {
  community: import("./useCommunity.ts").Community;
  onAvoid: (change: Pick<Outcome, "avoidWork" | "blocked">) => void;
  onCurbFilter: (active: boolean) => void;
  o: Outcome;
  edit: () => void;
  again: () => void;
  accept: (time: number) => void;
  checkDate: (date: string) => void;
  testBuffer: (buffer: number) => void;
}) {
  const { trip: t, policy: p, lift, door } = o;
  const direction = t.dir === "uptown" ? "Uptown" : "Downtown";
  const needsRetry = t.practice ? !p : !lift || lift.stale || !door;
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
      dateLabel(t.date) +
      "?",
  );
  const best = kept ? undefined : (p?.best ?? p?.proposal);
  const current = summary(o);
  const [snapshot, setSnapshot] = useState<string>();
  const saved = snapshot === current;
  const save = () => {
    if (
      !confirm(
        "Save this summary and replace any previous one in this browser on " +
          location.origin +
          "?\n\n" +
          current,
      )
    )
      return;
    try {
      localStorage.setItem("dc-plan", current);
      setSnapshot(current);
      status("");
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
      <div className="decision">
        <div className="verdict">
          <h1 className="resultTitle">
            {t.practice ? "Studio A" : place.name}
          </h1>
          <p>
            {t.practice
              ? clock(t.arrival) +
                " platform arrival · Target 19:00 · " +
                t.buffer +
                " min buffer"
              : direction + " · " + arrivalLabel(t.date, t.time)}
          </p>
          <section
            role="status"
            className={"notice " + (p?.best ? "good" : "")}
          >
            <h2>
              {kept ? "Original time kept · No matching path" : headline(o)}
            </h2>
            {!t.practice && (
              <p>
                {lift?.invalidDates
                  ? "An outage date is missing or inconsistent. Check the listing with MTA. "
                  : lift?.matches.length
                    ? "A report overlaps your time. "
                    : lift?.listedDates.length
                      ? "The printed dates include your trip day. Check the exact time with MTA. "
                      : ""}
                {lift && door
                  ? "The elevator and entrance come from separate records. "
                  : ""}
                Check the street crossing and door hours before leaving.
              </p>
            )}
            {lift?.compareDate && (
              <div>
                <p>
                  Flexible date? The current report has no listing for{" "}
                  {dateLabel(lift.compareDate)}. This does not confirm elevator
                  service or venue availability.
                </p>
                <button onClick={() => checkDate(lift.compareDate!)}>
                  Review {dateLabel(lift.compareDate)} at {t.time}
                </button>
              </div>
            )}
            {o.change && <p>{o.change}</p>}
            {o.notes.map((n) => (
              <p key={n}>{n}</p>
            ))}
            {needsRetry && <button onClick={again}>Recheck</button>}
            {p?.paths.map((path) => (
              <p key={path.steps[0].edge.id}>
                {path.steps[0].edge.id} ·{" "}
                {path.reasons.join(" · ") ||
                  "Room arrival " + clock(path.arrival!)}
              </p>
            ))}
          </section>
          <div className="controls tripActions">
            {!needsRetry && <button onClick={again}>Recheck</button>}
            {snapshot && !saved && (
              <span role="status">
                This result changed. Your saved copy still shows the earlier
                check.
              </span>
            )}
            <button
              className="secondary"
              disabled={saved || kept}
              onClick={save}
            >
              {saved ? "Saved on device" : "Save summary"}
            </button>
          </div>
        </div>
        {o.frames && <AgentMap frames={o.frames} />}
      </div>
      {!t.practice && (
        <div className="jumpLinks">
          <a href="#connections">Connections ↓</a>
          <a href="#sources">Sources ↓</a>
          {location.protocol === "https:" && (
            <a href="#questions">Ask or compare ↓</a>
          )}
        </div>
      )}
      {!t.practice && (
        <StreetMap
          outcome={o}
          community={community}
          change={(change) => {
            status("");
            onAvoid(change);
          }}
          filter={(active) => {
            status("");
            onCurbFilter(active);
          }}
        />
      )}
      <div id="connections" tabIndex={-1} className="columns connections">
        <section className="panel">
          <h2>{offer ? "Proposed connections" : "Your connections"}</h2>
          {!t.practice ? (
            <ol>
              <LinkRow tag="1" title={direction + " platform"}>
                {lift ? (
                  <>
                    {lift.id} · {lift.serving}
                    <p>
                      {lift.invalidDates
                        ? "Outage dates need verification."
                        : lift.stale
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
              <span className="detail">
                Copy the draft and contact the venue yourself.
              </span>
            </>
          )}
          <div role="status">{msg}</div>
        </aside>
      </div>

      {!t.practice && (
        <section className="sources panel" id="sources" tabIndex={-1}>
          <h3>Source evidence</h3>
          {lift && (
            <>
              <p>
                Elevator data fetched {checkedAt(lift.revision)}.{" "}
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
          <div className="sourceLinks">
            <a href="https://www.mta.info/elevator-escalator-status">
              Check MTA lift status ↗
            </a>{" "}
            <a href={station}>Station data ↗</a>
            <a href={ramps}>Ramp surveys ↗</a>
            <a href={place.source}>
              Venue guide · {dateLabel(revision(t.space || "studio"))} ↗
            </a>
          </div>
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
              ? place.name + " · " + revision(t.space || "studio")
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
      {location.protocol === "https:" && (
        <div id="questions" tabIndex={-1}>
          <Ask o={o} summary={current} />
        </div>
      )}
      <section className="followup">
        <h3>Continue with your own AI provider</h3>
        <p>
          Choose a draft to open optional agent chat. You decide when to send
          it.
        </p>
        {(t.practice
          ? [
              "Why did the two paths give different results?",
              "Would four minutes to spare work on this practice trip?",
            ]
          : [
              "Which part of my trip still needs checking?",
              "Which entrance does the venue list for " + place.name + "?",
            ]
        ).map((q) => (
          <button
            key={q}
            className="secondary"
            onClick={() => {
              const chat =
                document.querySelector<HTMLDetailsElement>("#assistant");
              if (chat) chat.open = true;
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

      <a className="backTop" href="#trip">
        Back to trip ↑
      </a>
    </>
  );
}
