import { DateTime } from "luxon";
import { places, stations, type Space } from "./catalog.ts";
import { nextArrival, wall, zone } from "./evidence.ts";

const names: Record<Space, RegExp> = {
  beacon: /\bbeacon(?: theat(?:er|re))?\b/,
  poster: /\bposter house\b/,
  lobby: /\b(?:geffen(?: hall)?(?: lobby)?|lincoln center lobby)\b/,
  studio: /\b(?:griffin(?: sidewalk)?|sidewalk studio)\b/,
  sharp: /\b(?:peter jay sharp|sharp theat(?:er|re)|symphony space main)\b/,
  thalia: /\b(?:thalia|leonard nimoy)\b/,
};
const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];
export type RequestDraft = {
  space: Space;
  dir: "uptown" | "downtown" | "both" | "";
  date: string;
  time: string;
  timing: string;
};
type Parsed = { draft: RequestDraft } | { issue: string };
const unclear = {
  issue:
    "Give one New York arrival, like tomorrow at 7 pm or 2027-01-09 at 18:30. You can also use the fields below.",
};

export function parseRequest(input: string, now = Date.now()): Parsed {
  const text = input
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b([ap])\.m\.?/g, "$1m");
  if (
    !text ||
    text.length > 240 ||
    /\b(?:not|except|instead|avoid (?:uptown|downtown)|don['’]t|book|reserve|buy|cancel|from (?:the )?(?:beacon|poster house|griffin|symphony space|geffen|thalia|peter jay sharp|david geffen))\b/.test(
      text,
    )
  )
    return {
      issue:
        "Describe one destination and the direction of your arriving train. Doorchain checks platform access and entrances only.",
    };
  let hits = (Object.keys(names) as Space[]).filter((id) =>
    names[id].test(text),
  );
  if (hits.includes("studio") && !/\blobby\b/.test(text))
    hits = hits.filter((id) => id !== "lobby");
  if (
    hits.length !== 1 ||
    (/\bsymphony space\b/.test(text) &&
      !hits.some((x) => x === "sharp" || x === "thalia"))
  )
    return {
      issue: /\bsymphony space\b/.test(text)
        ? "Which Symphony Space entrance? Specify Peter Jay Sharp or Thalia."
        : "Choose one of the six destinations below, or name one in your request. For Lincoln Center, specify Griffin Sidewalk Studio or the Geffen Hall lobby.",
    };
  const stop = stations[places[hits[0]].stop];
  const [street, lines] = stop.name.split(" · ");
  const route = text
    .replace(/\b(\d{1,3})(?:st|nd|rd|th)? (?:street|st)\b/g, (match, n) =>
      street.startsWith(n + " ") ? "station" : match,
    )
    .replace(
      /\b(?:train|line) ([1-7])\b|\b([1-7]) (?:train|line)\b/g,
      (match, before, after) =>
        lines.split("/").includes(before ?? after) ? "train" : match,
    );
  if (
    /\b(?:\d+(?:st|nd|rd|th)? (?:st|street)|(?:train|line) \d+|\d+ (?:train|line))\b/.test(
      route,
    )
  )
    return {
      issue:
        "That station or train does not match the supported approach. Choose a destination below to see the station and lines Doorchain can check.",
    };
  const up = /\b(?:up ?town|north[ -]?bound)\b/.test(text);
  const down = /\b(?:down ?town|south[ -]?bound)\b/.test(text);
  const both =
    /\b(?:both (?:directions|platforms|ways)|either direction|compare (?:uptown and downtown|downtown and uptown))\b/.test(
      text,
    );
  const dir = both ? "both" : up === down ? "" : up ? "uptown" : "downtown";
  const draft: RequestDraft = {
    space: hits[0],
    dir,
    ...nextArrival(now),
    timing: "Suggested platform arrival",
  };
  const local = DateTime.fromMillis(now, { zone });
  const dates = [
    ...text.matchAll(
      /\b(today|tonight|tomorrow|20\d\d-\d\d-\d\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/g,
    ),
  ];
  const times = [
    ...text.matchAll(
      /\b(noon|midnight|now|in \d{1,3} (?:minutes?|mins?|hours?|hrs?)|(\d{1,2})(?::(\d\d))?\s*([ap]m)|(\d{1,2}):(\d\d))\b/g,
    ),
  ];
  const residue = route
    .replace(dates[0]?.[0] ?? "", " ")
    .replace(times[0]?.[0] ?? "", " ");
  if (
    dates.length > 1 ||
    times.length > 1 ||
    /\d|:\d|\b(?:morning|afternoon|evening|night|later|next|yesterday|weekend|week|month|after|before|pst|pdt|gmt|utc|ist|january|february|march|april|may|june|july|august|september|october|november|december)\b/.test(
      residue,
    )
  )
    return unclear;
  const day = dates[0]?.[0],
    time = times[0];
  if (!time) {
    if (!day) return { draft };
    let date = local;
    if (day === "tomorrow") date = local.plus({ days: 1 });
    if (day.startsWith("20")) date = DateTime.fromISO(day, { zone });
    if (weekdays.includes(day))
      date = local.plus({
        days: (weekdays.indexOf(day) + 1 - local.weekday + 7) % 7,
      });
    if (!date.isValid || date.startOf("day") < local.startOf("day"))
      return unclear;
    return {
      draft: {
        ...draft,
        date: date.toISODate()!,
        time: "",
        timing: "Requested platform arrival",
      },
    };
  }
  let arrival = local;
  if (time[0] === "now" || time[0].startsWith("in ")) {
    if (day) return unclear;
    if (time[0] !== "now") {
      const [, n, unit] = time[0].split(" ");
      arrival = local.plus({
        minutes: Number(n) * (unit.startsWith("h") ? 60 : 1),
      });
    }
    draft.timing = "Requested platform arrival";
  } else {
    if (day === "tomorrow") arrival = local.plus({ days: 1 });
    if (day?.startsWith("20")) arrival = DateTime.fromISO(day, { zone });
    if (day && weekdays.includes(day))
      arrival = local.plus({
        days: (weekdays.indexOf(day) + 1 - local.weekday + 7) % 7,
      });
    let hour = Number(time[2] ?? time[5] ?? (time[0] === "noon" ? 12 : 0));
    const minute = Number(time[3] ?? time[6] ?? 0);
    if (time[4]) {
      if (hour < 1 || hour > 12) return unclear;
      hour = (hour % 12) + (time[4] === "pm" ? 12 : 0);
    }
    if (
      hour > 23 ||
      minute > 59 ||
      !arrival.isValid ||
      (day === "tonight" && hour < 12)
    )
      return unclear;
    const clock =
      String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
    if (!day && clock < local.toFormat("HH:mm"))
      arrival = arrival.plus({ days: 1 });
    if (
      day &&
      weekdays.includes(day) &&
      arrival.hasSame(local, "day") &&
      clock < local.toFormat("HH:mm")
    )
      arrival = arrival.plus({ days: 7 });
    try {
      arrival = wall(arrival.toISODate() + "T" + clock);
    } catch {
      return unclear;
    }
    if (arrival < local.startOf("minute"))
      return {
        issue: "That arrival has passed in New York. Choose a future arrival.",
      };
    draft.timing = day
      ? "Requested platform arrival"
      : "Next occurrence of that time";
  }
  draft.date = arrival.toISODate()!;
  draft.time = arrival.toFormat("HH:mm");
  try {
    wall(draft.date + "T" + draft.time);
  } catch {
    return unclear;
  }
  return { draft };
}
