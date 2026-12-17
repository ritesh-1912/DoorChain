import { CommunityPanel, type Choice } from "./CommunityPanel.tsx";
import React from "react";
import {
  restrictions,
  paired,
  project,
  streetFor,
  type StreetRoute,
} from "./street.ts";
import type { Outcome } from "./outcome.ts";
import { ramps } from "./evidence.ts";

function planLegs(route: StreetRoute) {
  const { g, nodes, edges } = route;
  const legs: {
    start: number;
    end: number;
    id: string | number;
    meters: number;
    direction: string;
  }[] = [];
  for (const [i, e] of edges.entries()) {
    const [x, y] = project(g.points[nodes[i]]),
      [u, v] = project(g.points[e.to]);
    const heading = Math.round((Math.atan2(u - x, v - y) * 4) / Math.PI);
    const direction = [
      "north",
      "northeast",
      "east",
      "southeast",
      "south",
      "southwest",
      "west",
      "northwest",
    ][(heading + 8) % 8];
    const last = legs.at(-1);
    if (
      last &&
      ((typeof e.id === "string" && last.id === e.id) ||
        (typeof last.id === "number" &&
          typeof e.id === "number" &&
          last.id === e.id &&
          g.paths[last.id][0] === g.paths[e.id][0] &&
          last.direction === direction))
    ) {
      last.end = i + 1;
      last.meters += e.meters;
    } else
      legs.push({
        start: i,
        end: i + 1,
        id: e.id,
        meters: e.meters,
        direction,
      });
  }
  return legs;
}
function Diagram({ route: r }: { route: StreetRoute }) {
  const { g, nodes, edges } = r;
  const coords = nodes.map((id) => project(g.points[id]));
  const xs = coords.map((p) => p[0]),
    ys = coords.map((p) => p[1]);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.max(...ys),
    bottom = Math.min(...ys);
  const scale = Math.min(412 / (right - left), 270 / (top - bottom));
  function pos(id: number) {
    const [x, y] = project(g.points[id]);
    return [
      240 + (x - (right + left) / 2) * scale,
      168 - (y - (top + bottom) / 2) * scale,
    ];
  }
  const marks = [
    { label: "A", p: pos(nodes[0]) },
    { label: "B", p: pos(nodes.at(-1)!) },
  ];
  r.crossings.forEach((c, i) => {
    let j = c.index;
    while (edges[j + 1]?.id === edges[c.index].id) j++;
    const a = pos(nodes[c.index]),
      b = pos(nodes[j + 1]);
    marks.push({
      label: String(i + 1),
      p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    });
  });
  const placed: number[][] = [];
  return (
    <svg
      viewBox="0 0 480 336"
      role="img"
      aria-label={
        "North-up pedestrian map. A to B via " +
        r.crossings.map((c) => c.road).join(", ")
      }
    >
      <g stroke="var(--line)" strokeWidth="3">
        {g.edges.map(([a, b], i) => (
          <path key={i} d={"M" + pos(a) + "L" + pos(b)} />
        ))}
      </g>
      <polyline
        points={nodes.map((id) => pos(id).join(",")).join(" ")}
        stroke="var(--surface)"
        strokeWidth="14"
        fill="none"
        strokeLinejoin="round"
      />
      <polyline
        points={nodes.map((id) => pos(id).join(",")).join(" ")}
        stroke="var(--brand)"
        strokeWidth="8"
        fill="none"
        strokeLinejoin="round"
      />
      {edges.map(
        (e, i) =>
          g.crossings[e.id] && (
            <path
              key={i}
              d={"M" + pos(nodes[i]) + "L" + pos(e.to)}
              stroke="var(--brown)"
              strokeWidth="8"
              strokeDasharray="6 3"
            />
          ),
      )}
      {marks.map(({ p: [x, y], label }, i) => {
        let u = x,
          v = y;
        for (
          let j = 0;
          j < 100 && placed.some(([a, b]) => Math.hypot(a - u, b - v) < 35);
          j++
        ) {
          const radius = 36 + Math.floor(j / 12) * 12;
          u = Math.min(
            460,
            Math.max(20, x + Math.cos((j * Math.PI) / 6) * radius),
          );
          v = Math.min(
            316,
            Math.max(20, y + Math.sin((j * Math.PI) / 6) * radius),
          );
        }
        placed.push([u, v]);
        return (
          <g key={label}>
            <line
              x1={x}
              y1={y}
              x2={u}
              y2={v}
              stroke="var(--ink)"
              strokeWidth="2"
            />
            <circle
              cx={u}
              cy={v}
              r={16}
              fill={i < 2 ? "var(--brand)" : "var(--amber)"}
              stroke={i < 2 ? "var(--surface)" : "var(--brown)"}
              strokeWidth="2"
            />
            <text
              x={u}
              y={v + 6}
              textAnchor="middle"
              fontWeight="700"
              fontSize="18"
              fill={i < 2 ? "var(--on-brand)" : "var(--brown)"}
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
export function StreetMap({
  outcome: o,
  community,
  filter,
  change,
}: {
  change: (value: Pick<Outcome, "avoidWork" | "blocked">) => void;
  community: import("./useCommunity.ts").Community;
  outcome: Outcome;
  filter: (active: boolean) => void;
}) {
  const [choice, select] = React.useState<Choice>();
  const strict = !!o.curbFilter;
  const base = streetFor(o, false, true);
  if (!base) return null;
  const normal = strict ? streetFor(o, true, true) : base;
  const r = streetFor(o, strict);
  const { alerts, partial } = restrictions(o);
  const changed = normal && r && normal.nodes.join() !== r.nodes.join();
  const stamp = (t?: number | null) =>
    t
      ? new Date(t).toLocaleString("en-US", {
          timeZone: "America/New_York",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      : "Unavailable";
  function block(id: string | number) {
    change({ blocked: [...new Set([...(o.blocked ?? []), id])] });
    document.querySelector<HTMLElement>(".street .works")?.focus();
  }
  const missing = r?.crossings.filter((c) => !paired(c)).length;
  return (
    <section className="street panel" aria-label="Street route">
      <div className="streetHead">
        <div>
          <small>Street route · Planning estimate</small>
          <h2 aria-live="polite">
            {r
              ? `About ${r.meters} m · ${r.crossings.length} crossing${r.crossings.length === 1 ? "" : "s"}`
              : "No matching path in this map"}
          </h2>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={strict}
            onChange={(e) => filter(e.target.checked)}
          />
          Require mapped lowered or flush curbs at both ends
        </label>
      </div>
      <div className="works" tabIndex={-1}>
        <div aria-live="polite">
          <strong>
            {!r && normal
              ? "No detour in this map"
              : changed
                ? "Detour · " + normal!.meters + " m → " + r!.meters + " m"
                : alerts.length
                  ? alerts.length +
                    " nearby street notice" +
                    (alerts.length === 1 ? "" : "s")
                  : "Street notices"}
          </strong>
          <p>
            {!r && normal
              ? "The remaining paths do not connect both ends. Check another approach with the venue."
              : changed
                ? "The new path avoids the affected segments."
                : alerts.some((a) => a.excluded)
                  ? "Affected sections are excluded."
                  : alerts.length
                    ? "Nearby work may affect access. A permit alone does not establish a closure."
                    : "No matching blockages in the available records."}
          </p>
          {partial && (
            <p>
              <strong>City updates incomplete or delayed.</strong> Verify
              conditions before travelling. Earlier warnings may still apply.
            </p>
          )}
        </div>
        {alerts.length > 0 && (
          <label className="check">
            <input
              type="checkbox"
              checked={!!o.avoidWork}
              onChange={(e) => change({ avoidWork: e.target.checked })}
            />
            Also avoid advisory work and reports
          </label>
        )}
        {!!o.blocked?.length && (
          <button className="secondary" onClick={() => change({ blocked: [] })}>
            Clear my blocked sections ({o.blocked.length})
          </button>
        )}
        <details className="workSources">
          <summary>NYC updates · {stamp(o.works?.checked)} ET</summary>
          <p>
            Checked every five minutes. City reports can lag by a day or more.
            Selected blocks only. Permit dates cover whole days and may affect
            just one side. A 311 report excludes nearby paths within 12 m when
            treated as a blockage.
          </p>
          <p>
            <a href="https://data.cityofnewyork.us/d/tqtj-sjs8">DOT permits</a>{" "}
            · {stamp(o.works?.dot)}
            <br />
            <a href="https://data.cityofnewyork.us/d/gsgx-6efw">
              Permit terms
            </a>{" "}
            · {stamp(o.works?.terms)}
            <br />
            <a href="https://data.cityofnewyork.us/d/erm2-nwe9">
              311 requests
            </a>{" "}
            · {stamp(o.works?.reports)}
          </p>
          {alerts.map((a) => (
            <p key={a.id}>
              <strong>
                {a.excluded ? "Excluded" : "Advisory"} · {a.id}
              </strong>
              <br />
              {a.label}
            </p>
          ))}
        </details>
      </div>
      <CommunityPanel
        o={o}
        g={base.g}
        community={community}
        choice={choice}
        select={select}
      />
      {!normal ? (
        <p role="status">
          The original path has incomplete curb evidence or an unmarked crossing
          at{" "}
          {base.crossings
            .filter((c) => !paired(c) || c.type === "unmarked")
            .map((c) => c.road)
            .join(", ")}
          . No qualifying alternative was found in this area. Clear the filter
          to inspect the original path.
        </p>
      ) : !r ? null : (
        <>
          <div className="streetBody">
            <div>
              <div className="routeArt">
                <Diagram route={r} />
              </div>
              <div className="mapCredit">
                <span>↑ North · Dashed crossings</span>
                <a href="https://www.openstreetmap.org/copyright">
                  © OpenStreetMap contributors
                </a>
              </div>
              <p>
                <strong>
                  A ·{" "}
                  {r.house
                    ? o.trip.space === "beacon"
                      ? "Station house · North exit toward 73rd St"
                      : "Station house · South exit toward 95th St"
                    : "Street elevator " + o.lift?.id}
                </strong>
                <br />
                {o.lift?.serving}
              </p>
              <p>
                <strong>B · Venue approach</strong>
                <br />
                {o.door}
              </p>
              <p className="detail">
                The line stops at mapped paths. Approximate gaps of{" "}
                {r.start.gap} m at A and {r.end.gap} m at B are excluded.
                {r.house
                  ? " The indoor link from the elevator to the station exit is unverified."
                  : ""}
              </p>
            </div>
            <div>
              <p className="streetNote">
                {missing
                  ? `Curb details missing at ${missing} crossing${missing === 1 ? "" : "s"}.`
                  : "Lowered or flush curbs mapped at both ends of each crossing."}{" "}
                {r.inclines ? "An incline is mapped. Check its grade. " : ""}
                Current curb and path conditions are unknown. Verify slopes,
                width, construction and the final door approach.
              </p>
              <h3>Crossings from A to B</h3>
              <p className="detail">
                See a blockage? Open a crossing or path segment to avoid it on
                this trip. Avoiding it is private. Reporting requires a separate
                confirmation.
              </p>
              {r.crossings.map((c, i) => (
                <details key={c.index}>
                  <summary>
                    {i + 1} · {c.road}
                    <span className="detail">
                      {paired(c) ? "Both curbs mapped" : "Curb check needed"} ·{" "}
                      {c.type === "traffic_signals"
                        ? "Signals mapped"
                        : c.type === "unmarked"
                          ? "Unmarked crossing"
                          : "Check crossing controls"}
                    </span>
                  </summary>
                  {c.ends.map(([kerb, survey], j) => (
                    <p key={j}>
                      Curb {j + 1} · {kerb}.{" "}
                      {survey
                        ? `DOT survey #${survey[0]} (${survey[1]}) within ${survey[2]} m.`
                        : "No DOT survey within 5 m."}
                    </p>
                  ))}
                  <button
                    className="secondary avoid"
                    onClick={() => block(r.edges[c.index].id)}
                  >
                    Avoid this crossing
                  </button>
                  <button
                    className="quiet"
                    onClick={() =>
                      select({ way: r.edges[c.index].id, action: "blocked" })
                    }
                  >
                    Report blocked crossing
                  </button>{" "}
                  <a href={"https://www.openstreetmap.org/way/" + c.way}>
                    View crossing geometry ↗
                  </a>
                </details>
              ))}
              <details>
                <summary>Path segments and distances</summary>
                {planLegs(r).map((l) => (
                  <p key={l.start}>
                    {Math.round(l.meters) || "<1"} m {l.direction} ·{" "}
                    {typeof l.id === "string"
                      ? "Cross " + r.g.crossings[l.id].road
                      : r.g.paths[l.id][0]}
                    {typeof l.id === "number" && (
                      <button
                        className="quiet"
                        onClick={() => select({ way: l.id, action: "blocked" })}
                      >
                        Report blocked path
                      </button>
                    )}
                    {typeof l.id === "number" && (
                      <button
                        className="secondary avoid"
                        onClick={() => block(l.id)}
                      >
                        Avoid this mapped way
                      </button>
                    )}
                  </p>
                ))}
              </details>
              <p className="detail">
                Map snapshot · 17 Dec 2026. Nearby{" "}
                <a href={ramps}>NYC DOT ramp surveys</a> from 2018–19 may refer
                to a different curb.{" "}
                <a href="https://data.ny.gov/Transportation/i9wp-a4ja">
                  MTA exits
                </a>{" "}
                ·{" "}
                <a href="https://github.com/ritesh-1912/DoorChain/tree/main/data">
                  Data and method
                </a>
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
