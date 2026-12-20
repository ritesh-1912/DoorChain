import { arrivalLabel } from "./display.ts";
import { useCommunity } from "./useCommunity.ts";
import { fetchWorks, refreshed } from "./works.ts";
import { TripRequest } from "./TripRequest.tsx";
import { startActivity, type Frame } from "./activity.ts";
import { AgentMap } from "./AgentMap.tsx";
import { places, space as destinations, stations } from "./catalog.ts";
import { City } from "./City.tsx";
import { clock } from "../sdk/index.ts";
import { compareBuffer, negotiate } from "./recovery.ts";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { wall, nextArrival } from "./evidence.ts";
import {
  approvedReads,
  origins,
  role,
  scenario,
  resetScenario,
  type Peer,
  type Fields,
} from "./bridge.ts";
import {
  headline,
  decide,
  summary,
  type Outcome,
  type Trip,
} from "./outcome.ts";
import { Results } from "./results.tsx";
import { Peer as PeerPage } from "./peers.tsx";
import "./style.css";
function ThemeSwitch() {
  const [dark, setDark] = useState(
    () => getComputedStyle(document.documentElement).colorScheme === "dark",
  );
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      if (!document.documentElement.dataset.theme) setDark(media.matches);
    };
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  function toggle() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem("dc-theme", theme);
    } catch {
      /* Session only */
    }
  }
  return (
    <button
      className="theme"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
    >
      <svg
        width="22"
        height="22"
        aria-hidden="true"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        fill="none"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </>
        ) : (
          <path d="M20.8 14A9 9 0 0110 3.2 9 9 0 1020.8 14Z" />
        )}
      </svg>
    </button>
  );
}
function Header({
  change,
  mode,
}: {
  change?: (m: "nyc" | "practice" | "saved") => void;
  mode?: string;
}) {
  return (
    <header>
      <a className="skip" href="#trip">
        Skip to trip
      </a>
      <nav>
        <a className="logo" href="/">
          <svg width="39" height="38" viewBox="0 0 39 38" aria-hidden="true">
            <path
              d="M3 34V15a11 11 0 0122 0v19M14 34V24a11 11 0 0122 0v10"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
            />
          </svg>
          Doorchain
        </a>
        {change && (
          <div className="tabs">
            {(["nyc", "practice", "saved"] as const).map((m, i) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => change(m)}
              >
                {["Check access", "Practice", "Saved"][i]}
              </button>
            ))}
          </div>
        )}
        <div className="utilities">
          <ThemeSwitch />
          <a
            className="chat"
            href="#assistant"
            onClick={(event) => {
              const chat =
                document.querySelector<HTMLDetailsElement>("#assistant");
              if (!chat) return;
              event.preventDefault();
              chat.open = true;
              chat.querySelector("summary")?.focus({ preventScroll: true });
              chat.scrollIntoView();
            }}
          >
            <span>Agent </span>Chat ↘
          </a>
        </div>
      </nav>
    </header>
  );
}
const first: Trip = {
  practice: false,
  dir: "",
  space: "",
  ...nextArrival(),
  arrival: 1120,
  buffer: 0,
};
function Saved({ reset }: { reset: () => void }) {
  const [value, set] = useState(() => {
    try {
      return localStorage.getItem("dc-plan");
    } catch {
      return null;
    }
  });
  return (
    <>
      <small>On this device</small>
      <h1>Saved summary</h1>
      <div className="panel">
        {value ? (
          <>
            <pre>{value}</pre>
            <p>Recheck before travelling. This is not a booking.</p>
            <button
              onClick={() => {
                if (confirm("Delete this local summary?")) {
                  localStorage.removeItem("dc-plan");
                  set(null);
                }
              }}
            >
              Delete summary
            </button>
          </>
        ) : (
          <p>No summary saved yet.</p>
        )}{" "}
        <button className="quiet" onClick={reset}>
          Plan a trip
        </button>
      </div>
    </>
  );
}
function Planner() {
  const [trip, set] = useState<Trip>(first),
    [step, show] = useState<"edit" | "review" | "busy" | "result" | "saved">(
      "edit",
    );
  const [error, warn] = useState(""),
    [out, result] = useState<Outcome>(),
    [session, sessionSet] = useState("");
  const [request, write] = useState("");
  const [timing, describe] = useState("");
  const [both, compare] = useState(false);
  const [alternate, other] = useState<Outcome>();
  function clearRequest() {
    describe("");
    compare(false);
    other(undefined);
  }
  const [allow, choose] = useState({ venue: true, transit: true });
  const pending = useRef<AbortController | null>(null);
  const [frames, update] = useState<Frame[]>([]);
  const main = useRef<HTMLElement>(null);
  const previousStep = useRef(step);
  const watch =
    step === "result" && !trip.practice && !!out?.lift && !!out?.door;
  const community = useCommunity(watch);
  useEffect(() => {
    if (!watch) return;
    const controller = new AbortController();
    const timer = setInterval(async () => {
      const data = await fetchWorks(controller.signal);
      if (controller.signal.aborted) return;
      const refresh = (value: Outcome | undefined) =>
        value && { ...value, ...refreshed(value.works, data) };
      result(refresh);
      other(refresh);
    }, 300000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [watch]);
  const mode = step === "saved" ? "saved" : trip.practice ? "practice" : "nyc";
  const edit = (m: string) => {
    pending.current?.abort();
    clearRequest();
    set({ ...trip, practice: m === "practice" });
    warn("");
    result(undefined);
    show(m === "saved" ? "saved" : "edit");
  };
  useEffect(() => {
    if (step === "edit" && previousStep.current === "review") {
      main.current?.querySelector<HTMLElement>(".tripForm select")?.focus();
    } else if (step !== "edit" || out) main.current?.focus();
    previousStep.current = step;
    if (main.current && main.current.getBoundingClientRect().top < 0)
      main.current.scrollIntoView({ block: "start" });
  }, [step]);
  useEffect(() => {
    const policy = out?.policy;
    window.compareBuffer =
      policy && step === "result"
        ? (minutes) => compareBuffer(policy.site, out.trip.arrival, minutes)
        : undefined;
    window.tripSummary = () => ({
      mode,
      trip: trip.practice
        ? { arrival: trip.arrival, buffer: trip.buffer }
        : {
            direction: trip.dir,
            space: trip.space,
            arrival: trip.date + "T" + trip.time,
          },
      verifiedSteps: out?.trace,
      assessment: out
        ? summary({ ...out, community: community.board })
        : "No check yet. Ask for missing fields.",
    });
    const draft = (e: Event) => {
      const { direction, space, arrival } = (e as CustomEvent).detail;
      pending.current?.abort();
      clearRequest();
      const date =
        typeof arrival === "string" &&
        /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(arrival)
          ? arrival.split("T")
          : [];
      set({
        ...first,
        dir: direction || "",
        space: destinations.safeParse(space).data ?? "",
        date: date[0] || "",
        time: date[1] || "",
      });
      result(undefined);
      show("edit");
      warn("Review the assistant’s draft before continuing.");
      main.current?.focus();
    };
    window.addEventListener("doorchain-draft", draft);
    return () => window.removeEventListener("doorchain-draft", draft);
  }, [trip, out, mode, step, community.board]);
  const args: Record<Peer, Fields> = trip.practice
    ? {
        venue: { mode: "practice", session },
        transit: { mode: "practice", arrival: clock(trip.arrival) },
      }
    : {
        venue: {
          mode: "nyc",
          space: trip.space,
        },
        transit: {
          mode: "nyc",
          direction: trip.dir,
          station: places[trip.space || "studio"].stop,
        },
      };
  function review() {
    try {
      if (!trip.practice) wall(trip.date + "T" + trip.time);
      else if (
        !Number.isInteger(trip.buffer) ||
        trip.buffer < 0 ||
        trip.buffer > 60
      )
        throw Error("Enter a buffer between 0 and 60 minutes.");
      sessionSet(trip.practice ? scenario() : "");
      warn("");
      show("review");
    } catch (err) {
      warn((err as Error).message);
    }
  }
  async function run() {
    const stop = new AbortController();
    pending.current = stop;
    show("busy");
    const activity = startActivity(update, stop.signal);
    const messages: string[] = [];
    const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(30000)]);
    try {
      await checkTrip(stop, signal, activity, messages);
    } finally {
      stop.abort();
    }
  }
  async function checkTrip(
    stop: AbortController,
    signal: AbortSignal,
    activity: ReturnType<typeof startActivity>,
    messages: string[],
  ) {
    const read = approvedReads(signal);
    const city =
      !trip.practice && allow.venue && allow.transit
        ? fetchWorks(signal)
        : undefined;
    const pair = await Promise.all(
      (["venue", "transit"] as const).map(async (peer) => {
        if (!allow[peer]) {
          activity.skip(peer);
          messages.push("Skipped " + peer + " by request.");
          return;
        }
        try {
          return await activity.read(
            peer,
            peer === "venue"
              ? "Entrance policy"
              : trip.practice
                ? "Platform arrival"
                : "Elevator reports",
            () => read(peer, args[peer]),
          );
        } catch {
          messages.push(
            "Could not verify " +
              peer +
              " data. Check your connection and try again.",
          );
        }
      }),
    );
    if (stop.signal.aborted) return;
    const next = decide(trip, session, pair[0], pair[1], messages, allow.venue);
    let second: Outcome | undefined;
    if (!trip.practice && both && allow.transit) {
      const dir = trip.dir === "uptown" ? "downtown" : "uptown";
      const notes = allow.venue ? [] : ["Skipped venue by request."];
      let record;
      try {
        record = await activity.read(
          "transit",
          "Compare " + dir + " platform",
          () => read("transit", { ...args.transit, direction: dir }),
          "Rechecking",
        );
      } catch {
        notes.push(
          "Could not verify the " +
            dir +
            " elevator. Recheck before travelling.",
        );
      }
      if (stop.signal.aborted) return;
      second = decide(
        { ...trip, dir },
        session,
        pair[0],
        record,
        notes,
        allow.venue,
      );
    }
    const snapshot = city ? refreshed(out?.works, await city) : {};
    if (stop.signal.aborted) return;
    for (const item of [next, second])
      if (item)
        Object.assign(item, snapshot, {
          curbFilter: out?.curbFilter,
          avoidWork: out?.avoidWork,
          blocked: out?.blocked,
        });
    other(second);
    if (trip.practice && next.policy) {
      next.trace = [];
      try {
        next.policy = await negotiate(
          pair[0],
          pair[1],
          trip.arrival,
          trip.buffer,
          (latest) =>
            activity.read(
              "transit",
              "Earlier service by " + clock(latest),
              () => read("transit", { latest: clock(latest) }, "find_arrival"),
              "Searching",
            ),
          () =>
            activity.read(
              "venue",
              "Confirm door policy",
              () => read("venue", args.venue),
              "Rechecking",
            ),
          next.trace,
          (detail) => {
            activity.review(detail);
            next.notes.push(detail);
          },
        );
      } catch (error) {
        next.policy = undefined;
        next.notes.push(
          error instanceof Error &&
            error.message === "Venue changed during check"
            ? "The venue policy did not stabilize. No offer was kept. Recheck both sources."
            : "Could not confirm a matching offer. Check both sources again.",
        );
      }
      if (stop.signal.aborted) return;
    }
    if (
      out?.session === session &&
      out?.policy &&
      next.policy &&
      next.policy.site.revision < out.policy.site.revision
    ) {
      next.policy = undefined;
      next.notes.push(
        "The venue lost this session. Start a new practice session.",
      );
      resetScenario();
    }
    if (
      out?.policy &&
      next.policy &&
      next.policy.site.revision !== out.policy.site.revision
    )
      next.change =
        "Venue policy changed from revision " +
        out.policy.site.revision +
        " to " +
        next.policy.site.revision +
        ".";
    if (out?.policy && next.policy && out.session === next.session) {
      const before = out.policy.site.links.find(
        (edge) => edge.id === "East entrance",
      )?.lastEntry;
      const after = next.policy.site.links.find(
        (edge) => edge.id === "East entrance",
      )?.lastEntry;
      if (before !== undefined && after !== undefined && before !== after)
        next.change =
          "East entry changed from " +
          clock(before) +
          " to " +
          clock(after) +
          ".";
    }
    next.frames = activity.finish(
      next.policy?.alternative !== undefined
        ? "Earlier arrival checked. Your approval is still needed."
        : headline(next),
    );
    if (second) second.frames = next.frames;
    result(next);
    show("result");
  }
  return (
    <>
      <Header mode={mode} change={edit} />
      <main id="trip" tabIndex={-1} ref={main}>
        {step === "saved" ? (
          <Saved reset={() => edit("nyc")} />
        ) : step === "result" && out ? (
          <>
            {alternate && (
              <section className="platforms" aria-label="Platform comparison">
                <h2>Compare platforms</h2>
                <p>
                  Choose the platform your train arrives on. A different
                  platform may require a different train.
                </p>
                <div>
                  {[out, alternate]
                    .sort((a, b) => b.trip.dir.localeCompare(a.trip.dir))
                    .map((item) => (
                      <button
                        key={item.trip.dir}
                        className="secondary"
                        aria-pressed={item === out}
                        onClick={() => {
                          set(item.trip);
                          other(item === out ? alternate : out);
                          result(item);
                        }}
                      >
                        {item.trip.dir === "uptown" ? "Uptown" : "Downtown"} ·{" "}
                        {item.lift?.id ?? "Unknown"}
                        <span>
                          {!item.lift
                            ? "No elevator data"
                            : item.lift.stale
                              ? "Refresh needed"
                              : item.lift.listedDates.length
                                ? "Outage date listed"
                                : "No outage listed for date"}
                        </span>
                      </button>
                    ))}
                </div>
              </section>
            )}
            <Results
              key={out.trip.dir}
              o={{ ...out, community: community.board }}
              community={community}
              onAvoid={(changes) => {
                result({ ...out, ...changes });
                if (alternate) other({ ...alternate, ...changes });
              }}
              onCurbFilter={(curbFilter) => {
                result({ ...out, curbFilter });
                if (alternate) other({ ...alternate, curbFilter });
              }}
              again={review}
              edit={() => {
                clearRequest();
                result(undefined);
                show("edit");
              }}
              checkDate={(date) => {
                describe("");
                set({ ...trip, date });
                show("review");
              }}
              testBuffer={(buffer) => {
                set({ ...trip, buffer });
                review();
              }}
              accept={(arrival) => {
                set({ ...trip, arrival });
                review();
              }}
            />
          </>
        ) : step === "busy" ? (
          <section>
            <h1>Checking connections…</h1>
            <AgentMap frames={frames} />
            {out && (
              <p>
                Previous check · Rechecking
                <br />
                {summary(out)}
              </p>
            )}
            <button
              onClick={() => {
                pending.current?.abort();
                show("review");
              }}
            >
              Stop checking
            </button>
          </section>
        ) : step === "review" ? (
          <>
            <section className="consent">
              <small>
                {trip.practice ? "Practice scenario" : "NYC access check"} ·
                Permissions
              </small>
              <h1>Check these sources?</h1>
              {!trip.practice && trip.space && (
                <p className="brief">
                  <strong>{places[trip.space].name}</strong>
                  <br />
                  {both
                    ? "Uptown and downtown"
                    : trip.dir === "uptown"
                      ? "Uptown"
                      : "Downtown"}{" "}
                  · {stations[places[trip.space].stop].name}
                  <br />
                  {timing && timing + " · "}
                  {arrivalLabel(trip.date, trip.time)}
                </p>
              )}
              {trip.practice && (
                <p className="brief">
                  Reach Studio A at Juniper Theatre by 19:00 without stairs. The
                  venue can change its doors while you plan.
                </p>
              )}
              <p>
                {trip.practice && (
                  <>
                    Platform {trip.arrival === 1110 ? "18:30" : "18:40"} ·{" "}
                    {trip.buffer} min buffer ·{" "}
                  </>
                )}
                {!trip.practice && (
                  <>
                    With both sites selected, Doorchain also checks public NYC
                    street notices every five minutes and listens for shared
                    blockage reports while results are open. Nothing is posted
                    automatically. Your trip time stays here.{" "}
                  </>
                )}
                Choose which sites to contact. You can skip either one.
              </p>
              {trip.practice && (
                <p>
                  If you need an earlier trip, Doorchain will share the latest
                  workable arrival time with transit and recheck the venue. If
                  the door policy changes during that check, it can repeat the
                  search once.
                </p>
              )}
              <div className="panel">
                {(["transit", "venue"] as const).map((peer) => (
                  <label className="check" key={peer}>
                    <input
                      type="checkbox"
                      checked={allow[peer]}
                      onChange={(e) =>
                        choose({ ...allow, [peer]: e.target.checked })
                      }
                    />
                    <span>
                      {peer === "venue"
                        ? "Venue · Entrance policy"
                        : trip.practice
                          ? "Transit · Available arrivals"
                          : "Transit · Platform elevator"}
                      <span className="detail">
                        {origins[peer]}
                        <br />
                        {trip.practice
                          ? peer === "transit"
                            ? "Juniper platform · " + clock(trip.arrival)
                            : "Studio A · Temporary practice ID"
                          : trip.space &&
                            (peer === "venue"
                              ? "Destination · " + places[trip.space].name
                              : "Station · " +
                                stations[places[trip.space].stop].name +
                                " · " +
                                (both
                                  ? "uptown and downtown (two reads)"
                                  : trip.dir))}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              {trip.practice && (
                <details>
                  <summary>View temporary ID</summary>
                  {session}
                </details>
              )}
              {!allow.venue && !allow.transit && (
                <p role="status">
                  Select at least one source or cancel to go back.
                </p>
              )}
              <div className="controls">
                <button onClick={run} disabled={!allow.venue && !allow.transit}>
                  Check selected sources
                </button>
                <button
                  className="secondary"
                  onClick={() => {
                    if (out) set(out.trip);
                    else clearRequest();
                    show(out ? "result" : "edit");
                  }}
                >
                  Cancel
                </button>
              </div>
            </section>
          </>
        ) : (
          <>
            <div className="start">
              <section className="intro">
                <small>
                  {trip.practice
                    ? "Practice scenario"
                    : trip.space
                      ? stations[places[trip.space].stop].name
                      : "NYC · 4 stations · 6 destinations"}
                </small>
                <h1>
                  {trip.practice ? (
                    "Can you make the show?"
                  ) : (
                    <>
                      From platform <br />
                      to <span>entrance.</span>
                    </>
                  )}
                </h1>
                <p>
                  {trip.practice
                    ? "Try a fictional trip to Juniper Theatre. Change a door policy and see how it affects your options."
                    : "Check elevators, street crossings and step-free entrances. Type your trip or use the form."}
                </p>
                <City practice={trip.practice} />
                {!trip.practice && (
                  <TripRequest
                    text={request}
                    change={write}
                    submit={(draft) => {
                      set({
                        ...first,
                        space: draft.space,
                        dir: draft.dir === "both" ? "uptown" : draft.dir,
                        date: draft.date,
                        time: draft.time,
                      });
                      compare(draft.dir === "both");
                      describe(draft.timing);
                      sessionSet("");
                      warn("");
                      show("review");
                    }}
                  />
                )}

                {trip.practice && (
                  <div className="itinerary">
                    <span>Platform</span>
                    <span>Entry cutoff</span>
                    <span>19:00 show</span>
                  </div>
                )}
              </section>
              <form
                className="panel tripForm"
                onSubmit={(e) => {
                  e.preventDefault();
                  review();
                }}
              >
                <div className="row">
                  <h2>{trip.practice ? "Practice details" : "Your trip"}</h2>
                  <span className="stepfree">Step-free</span>
                </div>
                {!trip.practice && !trip.space && !trip.dir && (
                  <button
                    className="quiet example"
                    type="button"
                    onClick={() => {
                      set({
                        ...trip,
                        space: "beacon",
                        dir: "uptown",
                        ...nextArrival(),
                      });
                      warn("");
                      sessionSet("");
                      show("review");
                    }}
                  >
                    Try Uptown to Beacon Theatre{" "}
                    <span aria-hidden="true">→</span>
                  </button>
                )}
                {trip.practice ? (
                  <>
                    <label>
                      Platform arrival
                      <select
                        value={trip.arrival}
                        onChange={(e) =>
                          set({ ...trip, arrival: +e.target.value })
                        }
                      >
                        <option value="1120">18:40</option>
                        <option value="1110">18:30</option>
                      </select>
                    </label>
                    <label>
                      Minutes to spare
                      <input
                        required
                        min="0"
                        max="60"
                        type="number"
                        value={Number.isNaN(trip.buffer) ? "" : trip.buffer}
                        onChange={(e) =>
                          set({ ...trip, buffer: e.target.valueAsNumber })
                        }
                      />
                    </label>
                    <p>
                      Try 5 minutes to spare. After checking, move the east
                      cutoff to 18:45 on the venue site.
                    </p>
                  </>
                ) : (
                  <>
                    <label>
                      Destination
                      <select
                        required
                        value={trip.space}
                        onChange={(e) =>
                          set({
                            ...trip,
                            space: e.target.value as Trip["space"],
                          })
                        }
                      >
                        <option value="">Choose a destination</option>
                        {destinations.options.map((id) => (
                          <option key={id} value={id}>
                            {places[id].name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {trip.space && (
                      <div role="status" className="itinerary">
                        Station · {stations[places[trip.space].stop].name}
                      </div>
                    )}
                    <label>
                      Train direction
                      <select
                        required
                        value={trip.dir}
                        onChange={(e) =>
                          set({ ...trip, dir: e.target.value as Trip["dir"] })
                        }
                      >
                        <option value="">Choose a direction</option>
                        <option value="uptown">Uptown</option>
                        <option value="downtown">Downtown</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="quiet upcoming"
                      onClick={() => {
                        set({ ...trip, ...nextArrival() });
                        warn("");
                      }}
                    >
                      Arrive in about 30 minutes
                    </button>
                    <div className="fields">
                      <label>
                        Arrival date
                        <input
                          required
                          type="date"
                          value={trip.date}
                          onChange={(e) =>
                            set({ ...trip, date: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        New York time
                        <input
                          required
                          type="time"
                          value={trip.time}
                          onChange={(e) =>
                            set({ ...trip, time: e.target.value })
                          }
                        />
                      </label>
                    </div>
                  </>
                )}
                {error && <p role="alert">{error}</p>}
                <div className="planActions">
                  <span className="detail">You approve each check.</span>
                  <button className="primary">
                    {trip.practice ? "Check practice trip" : "Check my trip"}{" "}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </form>
            </div>
            {!trip.practice && (
              <section className="guide" aria-label="How Doorchain works">
                <div>
                  <h2>How your trip is checked</h2>
                  <ol>
                    <li>
                      <strong>Review your trip</strong>
                      <p>
                        Confirm your platform arrival and choose which sites to
                        contact.
                      </p>
                    </li>
                    <li>
                      <strong>Check both ends</strong>
                      <p>
                        Transit checks elevator reports. The venue identifies
                        your entrance.
                      </p>
                    </li>
                    <li>
                      <strong>Inspect the route</strong>
                      <p>
                        Check crossings, avoid blockages and review any gaps in
                        the data.
                      </p>
                    </li>
                  </ol>
                </div>
                <button
                  className="challenge"
                  onClick={() => {
                    resetScenario();
                    set({ ...first, practice: true, buffer: 5 });
                    result(undefined);
                    warn("");
                    sessionSet(scenario());
                    show("review");
                  }}
                >
                  <span className="switch" aria-hidden="true">
                    ↗
                  </span>
                  <span>
                    Try a door closing early
                    <span>
                      Practice with a fictional theatre and see the agents
                      adjust your arrival.
                    </span>
                  </span>
                </button>
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  role === "planner" ? (
    <Planner />
  ) : (
    <>
      <Header />
      <PeerPage />
    </>
  ),
);
