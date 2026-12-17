import { Conversation } from "./Conversation.tsx";
import { useState } from "react";
import { answer } from "./answer.ts";
import type { Outcome } from "./outcome.ts";
export function Ask({ o, summary }: { o: Outcome; summary: string }) {
  const [q, set] = useState(""),
    [busy, wait] = useState(false),
    [message, show] = useState("");
  const [compare, open] = useState(false);
  if (compare) return <Conversation initial={o} close={() => open(false)} />;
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
      {!o.trip.practice && (
        <div className="compareStart">
          <span>
            Explore a different venue or train direction in a conversation.
          </span>
          <button type="button" disabled={busy} onClick={() => open(true)}>
            Compare trips
          </button>
        </div>
      )}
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
