import React, { useEffect, useState } from "react";
import type { Outcome } from "./outcome.ts";
import { navigate, todayNY, type Fix } from "./navigation.ts";
import type { StreetRoute } from "./street.ts";

export function Navigation({
  o,
  diagram,
  offline,
}: {
  o: Outcome;
  diagram: (r: StreetRoute) => React.ReactNode;
  offline: boolean;
}) {
  const [on, start] = useState(false);
  const [fix, update] = useState<Fix>();
  const [message, say] = useState("");
  const [now, tick] = useState(Date.now);
  const today = o.trip.date === todayNY(on ? now : Date.now());
  function stop(reason: string) {
    start(false);
    update(undefined);
    say(reason);
  }
  useEffect(() => {
    if (!on) return;
    if (!today) {
      stop("Check today’s trip before starting again.");
      return;
    }
    let active = true;
    const geo = navigator.geolocation;
    let watch: number;
    try {
      watch = geo.watchPosition(
        ({ coords, timestamp }) => {
          if (!active) return;
          tick(Date.now());
          update({
            lat: coords.latitude,
            lon: coords.longitude,
            accuracy: coords.accuracy,
            time: timestamp,
          });
          say("");
        },
        (error) => {
          if (!active) return;
          update(undefined);
          if (error.code === 1)
            stop(
              "Location permission denied. Allow location in site settings or use the trip overview.",
            );
          else say("Location unavailable. Waiting for another signal.");
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
      );
    } catch {
      stop("Location is unavailable in this browser.");
      return;
    }
    const timer = setInterval(() => tick(Date.now()), 2000);
    const hide = () => {
      if (document.hidden) stop("Guidance stopped while the page was hidden.");
    };
    const leave = () => stop("Guidance stopped.");
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    return () => {
      active = false;
      geo.clearWatch(watch);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
    };
  }, [on, today]);
  const guide = on && fix ? navigate(o, fix, now) : undefined;
  const first = guide?.steps?.[0],
    next = guide?.steps?.[1];
  const title = guide?.near
    ? "Near the venue approach"
    : (first?.text ?? guide?.pause ?? message);
  return (
    <section className="gps" aria-label="GPS navigation">
      <div className="gpsBar">
        <strong>
          {on
            ? guide?.r
              ? "Live guidance"
              : "Guidance paused"
            : "Turn-by-turn guidance"}
        </strong>
        <button
          className={on ? "secondary" : ""}
          disabled={!today && !on}
          onClick={() => {
            if (on) stop("Guidance stopped.");
            else {
              tick(Date.now());
              say("Waiting for your location…");
              start(true);
            }
          }}
        >
          {on ? "Stop navigation" : "Start GPS guidance"}
        </button>
      </div>
      {!on && (
        <p className="detail">
          {today
            ? "Start outdoors near a mapped path. Doorchain uses location only in this tab, without saving or sharing it. Keep the page visible."
            : "Available for trips today in New York."}
        </p>
      )}
      <div role="status" aria-atomic="true">
        {title && (
          <>
            <h3>{title}</h3>
            {guide?.near ? (
              <p>
                {o.door} · The final {guide.r.end.gap} m gap is approximate and
                unverified. Check the entrance on site.
              </p>
            ) : (
              first && (
                <>
                  <p>
                    {first.meters} m{first.note && " · " + first.note}
                  </p>
                  {next && (
                    <p>
                      <strong>Next</strong> · {next.text} · {next.meters} m
                      <br />
                      {next.note}
                    </p>
                  )}
                </>
              )
            )}
          </>
        )}
      </div>
      {on && guide?.r && fix && (
        <>
          <div className="gpsStats">
            <strong>{guide.r.meters} m remaining</strong>
            <span>
              GPS ±{Math.ceil(fix.accuracy)} m · Path offset {guide.offset} m
            </span>
          </div>
          {!guide.near && (
            <>
              <div className="routeArt">{diagram(guide.r)}</div>
              <div className="mapCredit">
                <span>↑ North · A ≈ you · B approach</span>
                <a href="https://www.openstreetmap.org/copyright">
                  © OpenStreetMap
                </a>
              </div>
              <details>
                <summary>Remaining steps · {guide.steps.length}</summary>
                <ol>
                  {guide.steps.map((s, i) => (
                    <li key={i}>
                      {s.text} · {s.meters} m {s.note}
                    </li>
                  ))}
                </ol>
              </details>
            </>
          )}
          <p className="detail">
            {o.door} · Guidance ends at the mapped approach.{" "}
            {guide.partial ? "City data incomplete. " : ""}
            {offline ? "Community updates offline. " : ""}GPS can misplace you.
            Verify curbs, signals and traffic before crossing.
          </p>
        </>
      )}
      {on && (
        <strong className="gpsOverview">
          Trip overview below · From the station
        </strong>
      )}
    </section>
  );
}
