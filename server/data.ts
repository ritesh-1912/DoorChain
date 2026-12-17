import { z } from "zod";
import { stations, stop } from "../src/catalog.ts";
import { report, direction } from "../src/evidence.ts";
const inventory = z
  .array(
    z.object({
      equipmentno: z.string(),
      elevatorsgtfsstopid: z.string().optional(),
      serving: z.string(),
      isactive: z.string().optional(),
    }),
  )
  .min(2);
export function parseFeeds(equipment: string, outages: string) {
  const items = inventory.parse(JSON.parse(equipment));
  const ids = new Set(items.map((x) => x.equipmentno));
  const records = z.array(report).parse(JSON.parse(outages));
  if (ids.size !== items.length || records.some((x) => !ids.has(x.equipment)))
    throw Error("Feed ID mismatch");
  return (d: string, station = "124") => {
    const travel = direction.parse(d),
      id = stations[stop.parse(station)][travel];
    const item = items.find((x) => x.equipmentno === id);
    if (
      !item ||
      item.elevatorsgtfsstopid !== station ||
      !item.serving.toLowerCase().includes(travel) ||
      item.isactive !== "Y"
    )
      throw Error("Station mapping changed");
    return {
      mode: "nyc",
      direction: travel,
      id,
      serving: item.serving,
      reports: records.filter((x) => x.equipment === id),
    };
  };
}
export const url =
  "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fnyct_ene";
export async function download(path: string) {
  const r = await fetch(path, {
    redirect: "manual",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error("Feed unavailable " + r.status);
  return r.text();
}
export function feed() {
  let saved:
    | {
        inventory: string;
        outages: string;
        inventoryTime: number;
        revision: number;
        read: ReturnType<typeof parseFeeds>;
      }
    | undefined;
  let failed = false,
    delay = 60000;
  async function update() {
    try {
      const refresh = !saved || Date.now() - saved.inventoryTime >= 86400000;
      const [equipment, outages] = await Promise.all([
        refresh ? download(url + "_equipments.json") : saved!.inventory,
        download(url + ".json"),
      ]);
      const read = parseFeeds(equipment, outages);
      read("uptown");
      read("downtown");
      saved = {
        inventory: equipment,
        outages,
        inventoryTime: refresh ? Date.now() : saved!.inventoryTime,
        revision: Date.now(),
        read,
      };
      delay = 60000;
      failed = false;
    } catch (e) {
      console.warn("MTA refresh failed", String(e).slice(0, 200));
      failed = true;
      delay = saved ? Math.min(300000, delay * 2) : 15000;
    }
    setTimeout(update, delay).unref();
  }
  if (!process.env.OFFLINE) void update();
  return (d: string, station = "124") =>
    saved
      ? {
          ...saved.read(d, station),
          revision: saved.revision,
          failed,
          timeVerified: process.env.MTA_ZONE_CONFIRMED === "yes",
        }
      : { ok: false, reason: "Elevator reports unavailable. Recheck later." };
}
