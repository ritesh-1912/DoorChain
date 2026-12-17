import { streetSummary } from "./street.ts";
import { compareBuffer } from "./recovery.ts";
import type { Outcome } from "./outcome.ts";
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
      return (
        streetSummary(o) +
        " The street crossing and door hours are unconfirmed. Verify the elevator with MTA and ask venue staff about the step-free approach."
      );
  }
  return "I can explain the checked trip, look up NYC entrances or elevators, or compare a practice buffer. I can’t make bookings or change your trip.";
}
