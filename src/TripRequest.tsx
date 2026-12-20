import { dateLabel } from "./display.ts";
import React, { useState } from "react";
import { parseRequest, type RequestDraft } from "./request.ts";
import { wall } from "./evidence.ts";
import { places } from "./catalog.ts";

export function TripRequest({
  text,
  change,
  submit,
}: {
  text: string;
  change: (s: string) => void;
  submit: (d: RequestDraft) => void;
}) {
  const [issue, report] = useState("");
  const [pending, ask] = useState<RequestDraft>();
  return (
    <form
      className="request"
      onSubmit={(event) => {
        event.preventDefault();
        report("");
        const parsed = pending ? { draft: pending } : parseRequest(text);
        if ("issue" in parsed) {
          report(parsed.issue);
          return;
        }
        const direction = (
          event.nativeEvent as SubmitEvent
        ).submitter?.getAttribute("value");
        const draft = { ...parsed.draft };
        if (
          direction === "both" ||
          direction === "uptown" ||
          direction === "downtown"
        )
          draft.dir = direction;
        if (!draft.time)
          draft.time = String(
            new FormData(event.currentTarget).get("arrival") ?? "",
          );
        if (!draft.dir || !draft.time) {
          ask(draft);
          return;
        }
        try {
          if (
            wall(draft.date + "T" + draft.time).toMillis() + 60000 <=
            Date.now()
          ) {
            ask(undefined);
            report(
              "That time has passed. Update your request with a future arrival.",
            );
            return;
          }
        } catch {
          report("Choose a time outside the New York clock change.");
          return;
        }
        submit(draft);
      }}
    >
      <label htmlFor="trip-request">Describe your trip</label>
      <textarea
        id="trip-request"
        rows={2}
        required
        maxLength={240}
        value={text}
        placeholder="Example — Uptown to Beacon Theatre tomorrow at 7 pm"
        aria-describedby="request-help"
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        onChange={(event) => {
          change(event.target.value);
          report("");
          ask(undefined);
        }}
      />
      <div className="planActions">
        <span className="detail" id="request-help">
          Use New York time. Your text stays on this device.
        </span>
        {!pending && <button type="submit">Plan trip →</button>}
      </div>
      {issue && <p role="alert">{issue}</p>}
      {pending && (
        <div role="status">
          {!pending.time && (
            <label>
              Platform arrival on {dateLabel(pending.date)} (New York)
              <input required type="time" name="arrival" />
            </label>
          )}
          {pending.dir ? (
            <button type="submit">Review trip →</button>
          ) : (
            <>
              <p>Which train direction for {places[pending.space].name}?</p>
              <div className="controls">
                {(["uptown", "downtown", "both"] as const).map((dir, i) => (
                  <button
                    type="submit"
                    className="secondary"
                    key={dir}
                    name="direction"
                    value={dir}
                  >
                    {["Uptown", "Downtown", "Check both"][i]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </form>
  );
}
