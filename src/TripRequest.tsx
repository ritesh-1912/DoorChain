import React, { useState } from "react";
import { parseRequest, type RequestDraft } from "./request.ts";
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
        const parsed = parseRequest(text);
        if ("issue" in parsed) {
          report(parsed.issue);
          return;
        }
        if (!parsed.draft.dir) {
          ask(parsed.draft);
          return;
        }
        submit(parsed.draft);
      }}
    >
      <label htmlFor="trip-request">Describe your trip</label>
      <textarea
        id="trip-request"
        rows={2}
        required
        maxLength={240}
        value={text}
        placeholder="Uptown to Beacon Theatre tomorrow at 7 pm"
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
      <div className="row">
        <span className="detail" id="request-help">
          New York platform time. Your words stay on this device.
        </span>
        <button type="submit">Plan trip →</button>
      </div>
      {issue && <p role="alert">{issue}</p>}
      {pending && (
        <div role="status">
          <p>Which train direction for {places[pending.space].name}?</p>
          <div className="controls">
            {(["uptown", "downtown", "both"] as const).map((dir, i) => (
              <button
                type="button"
                className="secondary"
                key={dir}
                onClick={() => submit({ ...pending, dir })}
              >
                {["Uptown", "Downtown", "Check both"][i]}
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
