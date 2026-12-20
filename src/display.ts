// The trip is already a New York wall time. Only timestamps from actual
// events need a time-zone conversion. Leave raw MTA listings untouched.
const day = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const event = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZoneName: "short",
});
export function dateLabel(date: string) {
  const d = new Date(date + "T00:00:00Z");
  return Number.isNaN(d.getTime()) ? "Date unavailable" : day.format(d);
}
export function arrivalLabel(date: string, time: string) {
  return dateLabel(date) + " · " + time + " New York time";
}
export function checkedAt(timestamp: number) {
  return Number.isNaN(new Date(timestamp).getTime())
    ? "Time unavailable"
    : event.format(timestamp);
}
