import { arrivalLabel } from "./display.ts";
import { streetSummary } from "./street.ts";
import { startActivity, type Frame } from "./activity.ts";
import { AgentMap } from "./AgentMap.tsx";
import { read } from "./bridge.ts";
import { useEffect, useRef, useState } from "react";
import { decide, summary, type Outcome } from "./outcome.ts";
import { places, stations } from "./catalog.ts";
import {
  nextChecks,
  plan,
  prompts,
  type Plan,
  type Target,
  type Facts,
} from "./turn.ts";
import { answer } from "./answer.ts";

function targetOf(o: Outcome): Target {
  if (!o.trip.space || !o.trip.dir) throw Error("Incomplete target");
  return { space: o.trip.space, direction: o.trip.dir };
}
function title(t: Target) {
  return (
    places[t.space].name +
    " · " +
    stations[places[t.space].stop].name +
    " · " +
    t.direction
  );
}
async function infer(data: unknown, signal: AbortSignal) {
  const response = await fetch("/api/reason", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.any([signal, AbortSignal.timeout(14000)]),
  });
  if (!response.ok) throw Error();
  return response.json();
}
type Entry = { question: string; message: string; selection: Plan };
export function Conversation({
  initial,
  close,
}: {
  initial: Outcome;
  close: () => void;
}) {
  const [frames, setFrames] = useState<Frame[]>([]);
  const [current, setCurrent] = useState(initial);
  const [turns, setTurns] = useState<Entry[]>([]);
  const [q, setQ] = useState("");
  const [pending, review] = useState<Plan>();
  const [busy, status] = useState("");
  const [warning, warn] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const target = targetOf(current);
  function record(selection: Plan, message: string) {
    setTurns((old) => [...old, { question: q, message, selection }].slice(-6));
    setQ("");
    review(undefined);
  }
  async function ask() {
    if (!q.trim() || busy || pending) return;
    const controller = (active.current = new AbortController());
    status("Interpreting your question…");
    warn("");
    try {
      const output = await infer(
        {
          phase: "plan",
          current: target,
          question: q,
          history: turns.slice(-3).map((t) => t.selection),
        },
        controller.signal,
      );
      const selection = plan.parse(output.plan);
      if (selection.tool === "unsupported") {
        warn(
          "Try a listed venue, elevator, entrance or direction. Bookings are unavailable.",
        );
        return;
      }
      if (
        selection.tool === "compare" ||
        selection.space !== target.space ||
        selection.direction !== target.direction
      ) {
        review(selection);
        return;
      }
      record(selection, answer(selection.tool, q, current, summary(current)));
    } catch {
      warn(
        "No reliable interpretation. Try a shorter question or use the trip form.",
      );
    } finally {
      status("");
    }
  }
  async function check(selection: Plan) {
    if (busy) return;
    const controller = (active.current = new AbortController());
    const activity = startActivity(setFrames, controller.signal);
    status("Checking venue and transit…");
    warn("");
    const { space, direction } = selection;
    const station = places[space].stop;
    try {
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(22000),
      ]);
      const [v, t] = await Promise.all([
        activity
          .read("venue", "Entrance", () =>
            read("venue", { mode: "nyc", space }, signal),
          )
          .catch(() => null),
        activity
          .read("transit", "Elevator reports", () =>
            read("transit", { mode: "nyc", station, direction }, signal),
          )
          .catch(() => null),
      ]);
      controller.signal.throwIfAborted();
      const result = decide(
        { ...initial.trip, dir: direction, space },
        "",
        v,
        t,
        [],
        true,
      );
      result.curbFilter = initial.curbFilter;
      result.community = initial.community;
      result.works = initial.works;
      result.worksFailed = initial.worksFailed;
      result.blocked = initial.blocked;
      result.avoidWork = initial.avoidWork;
      const { lift, door } = result;
      const facts: Facts = {
        door: !!door,
        lift: !lift
          ? "missing"
          : lift.stale
            ? "stale"
            : lift.listedDates.length
              ? "listed"
              : "record",
        sameLift: !!lift && lift.id === current.lift?.id,
        sameDoor: !!door && door === current.door,
      };
      activity.review("Hosted model reviewing evidence flags.");
      status("Reviewing the two replies…");
      const options = nextChecks(facts);
      let advice = "";
      try {
        const { next } = await infer(
          {
            phase: "review",
            previous: target,
            current: { space, direction },
            facts,
          },
          controller.signal,
        );
        if (!options.includes(next)) throw Error();
        advice = "AI suggested check · " + prompts[next];
      } catch {
        advice = "AI review unavailable. " + prompts[options[0]];
      }
      controller.signal.throwIfAborted();
      const lines = [
        "Elevator · " +
          (lift
            ? lift.id + " · " + lift.serving
            : "No verified elevator record"),
        "Entrance · " + (door ?? "No verified entrance"),
        lift && current.lift
          ? facts.sameLift
            ? "Same elevator as before."
            : "Previously " + current.lift.id + "."
          : "",
        door && current.door
          ? facts.sameDoor
            ? "Same entrance as before."
            : "The entrance changes."
          : "",
        facts.lift === "stale"
          ? "Stale elevator data."
          : facts.lift === "listed"
            ? "Outage listed for the selected date."
            : "",
        streetSummary(result),
        "Street access, elevator operation and door hours remain unconfirmed.",
        advice,
      ];
      activity.finish(
        !door || !lift
          ? "Comparison incomplete. See missing evidence."
          : advice,
      );
      setCurrent(result);
      record(selection, lines.filter(Boolean).join("\n"));
    } catch {
      activity.finish("Comparison stopped.");
      warn(
        "Could not complete this comparison. Your previous check is unchanged.",
      );
    } finally {
      status("");
      review(undefined);
    }
  }
  const example =
    target.space === "beacon"
      ? "Compare Poster House"
      : "Compare Beacon Theatre";
  const origins = window.doorchain.origins;
  return (
    <section className="panel hosted" aria-label="Trip comparison">
      <div className="row">
        <small>Cloudflare Workers AI · Llama 3.1</small>
        <button className="quiet" onClick={close}>
          End comparison
        </button>
      </div>
      <h3>Compare trips</h3>
      <p>
        Ask about another venue or direction for{" "}
        {arrivalLabel(initial.trip.date, initial.trip.time)}. Your original trip
        stays unchanged.
      </p>
      <p className="detail">
        Llama receives your question, the current venue and direction, and up to
        three previous choices. After approval it reviews availability and
        change flags. No saved trip or practice ID is sent. Leave out personal
        details.
      </p>
      <div role="log" aria-label="Comparison history">
        {turns.map((t, i) => (
          <div className="reply" key={i}>
            <strong>{t.question}</strong>
            <p>{title(t.selection)}</p>
            {t.message}
          </div>
        ))}
      </div>
      {frames.length > 0 && (
        <AgentMap
          key={
            frames[frames.length - 1].planner === "Finished" ? "done" : "live"
          }
          frames={frames}
        />
      )}
      <p className="context">Current comparison · {title(target)}</p>
      {pending ? (
        <div className="approval">
          <h3>Check both sites?</h3>
          <p>{q}</p>
          <strong>{title(pending)}</strong>
          <p>
            Venue · {origins.venue} · {pending.space}
            <br />
            Transit · {origins.transit} · station {places[pending.space].stop} ·{" "}
            {pending.direction}
          </p>
          <p>
            Each site receives the NYC lookup fields shown above. Your question
            stays out of both requests.
          </p>
          <div className="controls">
            <button disabled={!!busy} onClick={() => check(pending)}>
              Check both sites
            </button>
            <button
              className="secondary"
              disabled={!!busy}
              onClick={() => {
                review(undefined);
                warn("Declined. Neither partner was contacted.");
              }}
            >
              Decline
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask();
          }}
        >
          <label>
            Follow-up question
            <input
              value={q}
              disabled={!!busy}
              maxLength={180}
              onChange={(e) => {
                setQ(e.target.value);
                warn("");
              }}
              placeholder={example}
            />
          </label>
          <div className="controls">
            <button disabled={!!busy || !q.trim()}>Ask</button>
            {[
              example,
              "What about the other direction?",
              "Which door there?",
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                className="secondary"
                disabled={!!busy}
                onClick={() => {
                  setQ(sample);
                  warn("");
                }}
              >
                {sample}
              </button>
            ))}
          </div>
        </form>
      )}
      <div role="status">{busy || warning}</div>
    </section>
  );
}
