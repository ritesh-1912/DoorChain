import { checkedAt, dateLabel } from "./display.ts";
import React, { useState, useEffect } from "react";
import { clock, minutes, pack, type Pack } from "../sdk/index.ts";
import { role, origins } from "./bridge.ts";
import { transit } from "./evidence.ts";
import {
  places,
  revision,
  space,
  stop,
  stations,
  type Stop,
} from "./catalog.ts";
export function Venue() {
  if (location.hash.startsWith("#edit="))
    return <Editor session={location.hash.slice(6)} />;
  return (
    <>
      <small>Venue agent · New York</small>
      <h1>Venue entrances</h1>
      <p>
        Choose your room or theatre. These addresses come from published venue
        guides. Confirm opening hours and the street crossing separately.
      </p>
      <div className="directory">
        {space.options.map((id) => {
          const place = places[id];
          return (
            <section className="panel" key={id}>
              <small>{stations[place.stop].name}</small>
              <h2>{place.name}</h2>
              <p>{place.entrance}</p>
              <a href={place.source}>Venue guide ↗</a>
              <p className="detail">Reviewed {dateLabel(revision(id))}</p>
            </section>
          );
        })}
      </div>
      <p>
        Testing a fictional policy change? Open{" "}
        <a href={origins.planner}>the planner</a>, select “Try a door closing
        early” and follow the venue link in the result.
      </p>
    </>
  );
}
function Editor({ session }: { session: string }) {
  const [site, setSite] = useState<Pack>();
  const [cut, setCut] = useState("18:45"),
    [ramp, setRamp] = useState(true);
  const [message, setMessage] = useState(""),
    [saving, setSaving] = useState(false);
  async function refresh() {
    const result = await fetch(
      "/api/evidence?mode=practice&session=" + encodeURIComponent(session),
      { cache: "no-store", signal: AbortSignal.timeout(6000) },
    );
    if (!result.ok) throw Error();
    const s = pack.parse(await result.json());
    setSite(s);
    setRamp(s.links[4].stepFree === true);
    setCut(s.revision === 1 ? "18:45" : clock(s.links[1].lastEntry!));
    return s;
  }
  useEffect(() => {
    refresh().catch(() =>
      setMessage("Session unavailable. Reopen the editor from the planner."),
    );
  }, []);
  async function save() {
    if (
      !site ||
      !confirm(
        "Change Juniper Theatre on this venue site? East entry until " +
          cut +
          ", West ramp " +
          (ramp ? "confirmed" : "unconfirmed") +
          ". Only this practice session will change.",
      )
    )
      return;
    setSaving(true);
    setMessage("Checking the venue revision…");
    try {
      // A dropped reply can follow a committed edit. Never replay the write.
      const response = await fetch("/api/policy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session,
          revision: site.revision,
          cutoff: minutes(cut),
          ramp,
        }),
        signal: AbortSignal.timeout(8000),
        redirect: "error",
      }).catch(() => undefined);
      const after = await refresh();
      const matches =
        after.revision === site.revision + 1 &&
        after.links[1].lastEntry === minutes(cut) &&
        Boolean(after.links[4].stepFree) === ramp;
      if (matches && (!response || response.ok || response.status >= 500)) {
        setMessage(
          "Revision " +
            after.revision +
            " confirmed. Return to your planner tab and select Recheck.",
        );
      } else {
        setMessage(
          "Change not confirmed. Showing the latest venue settings. Review them before making another change.",
        );
      }
    } catch {
      setSite(undefined);
      setMessage(
        "Outcome unknown. Check the latest settings before making another change.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <small>Venue agent · Practice scenario</small>
      <h1>Juniper Theatre</h1>
      <div className="columns">
        <section className="panel">
          <h2>Studio A access</h2>
          <p>
            Current east cutoff · {site ? clock(site.links[1].lastEntry!) : "—"}{" "}
            · Revision {site?.revision}
          </p>
          <p>
            Practice edits last up to one hour. This session expires at{" "}
            {new Date(
              Number(session.split("_")[0]) + 3600000,
            ).toLocaleTimeString()}
            .
          </p>
          <label>
            New east entry cutoff
            <input
              type="time"
              disabled={!site || saving}
              value={cut}
              onChange={(e) => setCut(e.target.value)}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={ramp}
              disabled={!site || saving}
              onChange={(e) => setRamp(e.target.checked)}
            />
            West ramp confirmed
          </label>
          <button disabled={!site || saving || !cut} onClick={save}>
            Review change
          </button>
          <p role="status">{message}</p>
          {!site && message && (
            <button
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await refresh();
                  setMessage("Latest settings loaded. Review before changing.");
                } catch {
                  setMessage(
                    "Session unavailable. Reopen the editor from the planner.",
                  );
                } finally {
                  setSaving(false);
                }
              }}
            >
              Check latest settings
            </button>
          )}
          {message.startsWith("Revision ") && (
            <button onClick={() => window.close()}>
              Return to planner tab
            </button>
          )}
        </section>
        <section>
          <small>How to test a change</small>
          <h2>What if the door shuts early?</h2>
          <p>
            Set the cutoff to 18:45 and leave the west ramp confirmed. Review
            your change, then return to Doorchain.
          </p>
          <p>
            The east entrance is seven minutes from the platform. A visitor
            arriving at 18:40 would reach it two minutes late.
          </p>
          <p>
            Only this fictional theatre changes. The planner must read the new
            revision to update its advice.
          </p>
        </section>
      </div>
    </>
  );
}
export function Transit() {
  const [id, set] = useState<Stop>("124");
  return (
    <>
      <small>Transit agent · New York</small>
      <h1>Platform elevators</h1>
      <label>
        Station
        <select value={id} onChange={(e) => set(stop.parse(e.target.value))}>
          {stop.options.map((key) => (
            <option value={key} key={key}>
              {stations[key].name}
            </option>
          ))}
        </select>
      </label>
      <Lifts key={id} id={id} />
    </>
  );
}
function Lifts({ id }: { id: Stop }) {
  const [items, setItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  async function refresh() {
    setLoading(true);
    setItems(
      await Promise.all(
        (["uptown", "downtown"] as const).map(async (d) => {
          try {
            const snap = transit.parse(
              await (
                await fetch("/api/evidence?station=" + id + "&direction=" + d)
              ).json(),
            );
            if (snap.id !== stations[id][d] || snap.direction !== d)
              throw Error();
            return (
              snap.id +
              " · " +
              snap.serving +
              " · " +
              snap.reports.length +
              " listed disruptions · fetched " +
              checkedAt(snap.revision) +
              (snap.failed ? " · stale" : "")
            );
          } catch {
            return stations[id][d] + " · " + d + " · No current feed available";
          }
        }),
      ),
    );
    setLoading(false);
  }
  useEffect(() => {
    void refresh();
  }, []);
  return (
    <>
      <div className="columns">
        <section className="panel">
          <h2>Platform lifts</h2>
          <div role="status">
            {loading
              ? "Checking both platforms…"
              : items.map((i, n) => (
                  <div key={n}>
                    <h3>{n ? "Downtown" : "Uptown"}</h3>
                    <p>{i}</p>
                  </div>
                ))}
          </div>
          <button disabled={loading} onClick={refresh}>
            Refresh status
          </button>
          <p>
            Obtained from MTA and stored by Doorchain. Information may be
            delayed, incomplete or inaccurate. A missing report does not confirm
            operation.
          </p>
        </section>
        <section>
          <small>Practice scenario</small>
          <h2>Juniper arrivals</h2>
          <p>
            18:30 and 18:40 at the theatre platform. These times are fictional.
          </p>
        </section>
      </div>
    </>
  );
}
export function Peer() {
  return (
    <main id="trip" tabIndex={-1}>
      {role === "venue" && location.hash.startsWith("#edit=") ? (
        <button className="quiet" onClick={() => window.close()}>
          ← Back to planner tab
        </button>
      ) : (
        <a href={origins.planner}>← Planner</a>
      )}
      <br />
      <br />
      {role === "venue" ? <Venue /> : <Transit />}
    </main>
  );
}
