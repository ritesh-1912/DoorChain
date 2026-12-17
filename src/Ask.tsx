import { useState } from "react";
import { compareBuffer } from "./recovery.ts";
import type { Outcome } from "./results.tsx";
export function answer(tool: string, q: string, o: Outcome, summary: string) {
  const { lift, door, policy, trip } = o;
  if (tool === "summary") return summary;
  if (tool === "buffer" && policy) {
    const numbers = q.match(/\d+/g);
    if (
      numbers?.length !== 1 ||
      !/\b\d{1,2}\s*(min|mins|minutes?)\b/i.test(q) ||
      /[-+.]/.test(q.replace(/\.$/, ""))
    )
      return "Use one whole number of minutes from 0 to 60.";
    const n = Number(numbers[0]);
    if (n > 60) return "Use a buffer of 0 to 60 minutes.";
    const x = compareBuffer(policy.site, trip.arrival, n);
    return (
      "With " +
      n +
      " minutes to spare, you need to reach the room by " +
      x.roomBy +
      ". " +
      (x.route
        ? x.route + " reaches it at " + x.roomArrival + "."
        : "No verified path meets that target at the selected arrival.") +
      " Practice revision " +
      x.revision +
      " · Trip unchanged."
    );
  }
  if (!trip.practice) {
    if (tool === "entrance")
      return (
        (door
          ? "The listed entrance is " + door + "."
          : "No entrance was verified.") +
        " Street access and door hours remain unconfirmed."
      );
    if (tool === "elevator")
      return lift
        ? lift.id +
            " · " +
            lift.serving +
            ". " +
            (lift.stale
              ? "Refresh this report."
              : lift.listedDates.length
                ? "Outage listed on this date."
                : "No matching date listing.") +
            " Verify operation with MTA before travel."
        : "No validated elevator record. Check directly with MTA.";
    if (tool === "uncertainty")
      return "The street crossing and door hours are unconfirmed. Verify the elevator with MTA and ask venue staff about the step-free approach.";
  }
  return "I can explain the checked trip, look up NYC entrances or elevators, or compare a practice buffer. I can’t make bookings or change your trip.";
}
export function Ask({ o, summary }: { o: Outcome; summary: string }) {
  const [q, set] = useState(""),
    [busy, wait] = useState(false),
    [message, show] = useState("");
  const example = o.trip.practice
    ? "Would 4 minutes to spare work?"
    : "Which door should I use?";
  return (
    <form
      className="panel hosted"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!q.trim() || busy) return;
        wait(true);
        show("");
        try {
          const response = await fetch("/api/intent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: q }),
            signal: AbortSignal.timeout(15000),
          });
          if (!response.ok) throw Error();
          show(answer((await response.json()).tool, q, o, summary));
        } catch {
          show(
            "AI unavailable. Use the checked details above or try again later.",
          );
        } finally {
          wait(false);
        }
      }}
    >
      <small>Cloudflare Workers AI · Llama 3.1</small>
      <h3>Ask about this result</h3>
      <p id="ai-info">
        Only your question goes to the hosted model when you press Ask. Leave
        out personal details. Doorchain answers from this check without
        contacting either site again.
      </p>
      <label>
        Question
        <input
          aria-describedby="ai-info"
          maxLength={180}
          required
          value={q}
          disabled={busy}
          placeholder={example}
          onChange={(e) => {
            set(e.target.value);
            show("");
          }}
        />
      </label>
      <div className="controls">
        <button disabled={busy || !q.trim()}>
          {busy ? "Reading…" : "Ask"}
        </button>
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => {
            set(example);
            show("");
          }}
        >
          Use example
        </button>
      </div>
      <div role="status" className="reply">
        {message}
      </div>
    </form>
  );
}
