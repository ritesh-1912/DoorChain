import { DateTime } from "luxon";
import { z } from "zod";
import { blockIndex, feed, type Works } from "../src/works.ts";
const root = "https://data.cityofnewyork.us/";
const zone = "America/New_York";
const dot = "tqtj-sjs8",
  reports = "erm2-nwe9",
  terms = "gsgx-6efw";
const rows = z.array(z.record(z.string(), z.string())).max(999);
async function request(path: string, retry = true): Promise<unknown> {
  const res = await fetch(root + path, {
    signal: AbortSignal.timeout(8000),
    headers: {
      Accept: "application/json",
      "User-Agent": "Doorchain/1.0 (https://github.com/ritesh-1912/DoorChain)",
    },
    redirect: "manual",
  });
  if (
    retry &&
    [502, 503, 504].includes(res.status) &&
    !res.headers.has("retry-after")
  ) {
    await res.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 350));
    return request(path, false);
  }
  if (!res.ok)
    throw new Error(
      (path.startsWith("api") ? "metadata " : "query ") + res.status,
    );
  return res.json();
}
async function updated(id: string) {
  return (
    z
      .object({ rowsUpdatedAt: z.number() })
      .parse(await request("api/views/" + id)).rowsUpdatedAt * 1000
  );
}
async function query(id: string, select: string, where: string) {
  const params = new URLSearchParams({
    $select: select,
    $where: where,
    $limit: "1000",
  });
  return rows.parse(await request("resource/" + id + ".json?" + params));
}
export async function collect(now = Date.now()): Promise<Works> {
  const today = DateTime.fromMillis(now, { zone });
  const result: Works = {
    checked: now,
    dot: null,
    terms: null,
    reports: null,
    permits: [],
    incidents: [],
  };
  async function permits() {
    const [data, stamp] = await Promise.all([
      query(
        dot,
        "permitnumber,issuedworkstartdate,issuedworkenddate,onstreetname,fromstreetname,tostreetname,permittypedesc",
        "issuedworkenddate >= '" +
          today.toISODate() +
          "' AND boroughname='MANHATTAN' AND permitstatusshortdesc='ISSUED & PRINTED' AND onstreetname in('BROADWAY','WEST   95 STREET','WEST   23 STREET','EAST   23 STREET') AND (permittypedesc like '%SIDEWALK%' OR permittypedesc like '%RECONSTRUCTION%')",
      ),
      updated(dot),
    ]);
    const matched = data.flatMap((r) => {
      const block = blockIndex(
        r.onstreetname,
        r.fromstreetname ?? "",
        r.tostreetname ?? "",
      );
      if (block < 0) return [];
      return [
        {
          id: r.permitnumber,
          block,
          kind: r.permittypedesc,
          start: r.issuedworkstartdate.slice(0, 10),
          end: r.issuedworkenddate.slice(0, 10),
          closure: false,
        },
      ];
    });
    result.permits = feed.shape.permits.parse(matched);
    result.dot = stamp;
    if (!matched.length) {
      result.terms = stamp;
      return;
    }
    const ids = result.permits.map((r) => "'" + r.id + "'").join(",");
    const [restrictions, modified] = await Promise.all([
      query(
        terms,
        "permitnumber,stipulationid",
        "permitnumber in(" + ids + ") AND stipulationid in('OCMC12','OCMC92')",
      ),
      updated(terms),
    ]);
    for (const p of result.permits)
      p.closure = restrictions.some((x) => x.permitnumber === p.id);
    result.terms = modified;
  }
  async function issues() {
    const [data, stamp] = await Promise.all([
      query(
        reports,
        "unique_key,created_date,descriptor,latitude,longitude",
        "created_date>='" +
          today.minus({ days: 14 }).toISODate() +
          "' AND borough='MANHATTAN' AND status in('Open','In Progress','Assigned','Pending','Started') AND ((complaint_type='Sidewalk Condition' AND descriptor in('Blocked - Construction','Sidewalk Collapsed','Dumpster - Construction Waste','Broken Sidewalk')) OR descriptor in('Blocked Sidewalk','Sidewalk Zone Blocked'))",
      ),
      updated(reports),
    ]);
    result.incidents = feed.shape.incidents.parse(
      data.flatMap((r) => {
        const lat = Number(r.latitude),
          lon = Number(r.longitude);
        if (!(
          lat >= 40.737 &&
          lat <= 40.798 &&
          lon >= -73.998 &&
          lon <= -73.967
        ))
          return [];
        return [
          {
            id: r.unique_key,
            day: r.created_date.slice(0, 10),
            kind: r.descriptor,
            lat,
            lon,
          },
        ];
      }),
    );
    result.reports = stamp;
  }
  const checks = await Promise.allSettled([permits(), issues()]);
  const failures = checks.flatMap((check, i) => {
    if (check.status === "fulfilled") return [];
    const e = check.reason;
    const status = /^(metadata|query) [0-9]{3}$/.test(e?.message)
      ? e.message
      : e instanceof z.ZodError
        ? "schema"
        : e instanceof SyntaxError
          ? "invalid JSON"
          : e instanceof TypeError
            ? "network"
            : e?.name === "TimeoutError"
              ? "timeout"
              : "unavailable";
    return [(i === 0 ? "DOT" : "311") + " " + status];
  });
  return { ...feed.parse(result), ...(failures.length ? { failures } : {}) };
}
let cached: Works | undefined;
export async function currentWorks() {
  if (
    cached &&
    Date.now() - cached.checked <
      (cached.dot && cached.terms && cached.reports ? 300000 : 30000)
  )
    return cached;
  const snapshot = await collect();
  if (!cached || cached.checked < snapshot.checked) cached = snapshot;
  return snapshot;
}
