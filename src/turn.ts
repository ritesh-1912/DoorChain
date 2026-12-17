import { z } from "zod";
import { space } from "./catalog.ts";
export const target = z.strictObject({
  space,
  direction: z.enum(["uptown", "downtown"]),
});
export const plan = target.extend({
  tool: z.enum([
    "compare",
    "entrance",
    "elevator",
    "uncertainty",
    "summary",
    "unsupported",
  ]),
});
export const facts = z.strictObject({
  door: z.boolean(),
  lift: z.enum(["missing", "stale", "listed", "record"]),
  sameLift: z.boolean(),
  sameDoor: z.boolean(),
});
export const turn = z.discriminatedUnion("phase", [
  z.strictObject({
    phase: z.literal("plan"),
    current: target,
    history: z.array(plan).max(3),
    question: z.string().trim().min(1).max(180),
  }),
  z.strictObject({
    phase: z.literal("review"),
    previous: target,
    current: target,
    facts,
  }),
]);
export type Target = z.infer<typeof target>;
export type Plan = z.infer<typeof plan>;
export type Facts = z.infer<typeof facts>;
export function nextChecks(f: Facts) {
  const choices = [];
  if (f.lift === "missing" || f.lift === "stale") choices.push("refresh");
  if (f.lift === "listed") choices.push("outage");
  if (!f.door) choices.push("door");
  if (!choices.length) choices.push("crossing", "hours");
  return choices;
}
export const prompts: Record<string, string> = {
  refresh: "Recheck the elevator with MTA. A current record is missing.",
  outage: "Verify the listed outage time with MTA before choosing this trip.",
  door: "Ask venue staff to confirm the entrance. The venue record is missing.",
  crossing: "Ask staff about a step-free street crossing from this elevator.",
  hours: "Confirm when this entrance will be open and staffed.",
};
