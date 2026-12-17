import { z } from "zod";
import data from "../data/streets.json" with { type: "json" };

export const lifetime = 90 * 60_000;
const known = new Set(
  Object.values(data).flatMap((graph) => graph.edges.map((e) => e[2])),
);
const way = z
  .union([z.number().int().positive(), z.string().max(32)])
  .refine((id) => known.has(id));
export const observation = z.strictObject({
  way,
  client: z.uuid(),
  action: z.enum(["blocked", "clear", "withdraw"]),
});
export type Observation = z.infer<typeof observation>;
export const bulletin = z.object({
  at: z.number(),
  items: z
    .array(
      z.object({
        way,
        blocked: z.number().int().positive(),
        clear: z.number().int().nonnegative(),
        expires: z.number(),
        until: z.number(),
        latest: z.number(),
      }),
    )
    .max(200),
});
export type Bulletin = z.infer<typeof bulletin>;
export function rehearsal(value: string | null) {
  return z.uuid().safeParse(value).success ? value : null;
}
