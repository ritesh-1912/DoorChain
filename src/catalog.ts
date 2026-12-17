import { z } from "zod";
export const stop = z.enum(["124", "123", "120", "634"]);
export const space = z.enum([
  "studio",
  "lobby",
  "beacon",
  "sharp",
  "thalia",
  "poster",
]);
export type Space = z.infer<typeof space>;
export type Stop = z.infer<typeof stop>;
export const stations = {
  "124": {
    name: "66 St–Lincoln Center · 1",
    uptown: "EL237",
    downtown: "EL238",
  },
  "123": { name: "72 St · 1/2/3", uptown: "EL239", downtown: "EL240" },
  "120": { name: "96 St · 1/2/3", uptown: "EL146", downtown: "EL145" },
  "634": { name: "23 St · 6", uptown: "EL298", downtown: "EL299" },
} as const;
const geffen =
  "https://www.lincolncenter.org/venue/david-geffen-hall/info/accessibility-david-geffen-hall";
const symphony = "https://www.symphonyspace.org/your-visit/accessibility";
export const places = {
  studio: {
    stop: "124",
    name: "Griffin Sidewalk Studio",
    entrance: "Broadway at the south side of W 65th Street",
    source: geffen,
  },
  lobby: {
    stop: "124",
    name: "David Geffen Hall lobby",
    entrance: "Josie Robertson Plaza",
    source: geffen,
  },
  beacon: {
    stop: "123",
    name: "Beacon Theatre",
    entrance: "Front door at 2124 Broadway, between W 74th and W 75th Streets",
    source: "https://www.msg.com/beacon-theatre/accessibility-services",
  },
  sharp: {
    stop: "120",
    name: "Symphony Space · Peter Jay Sharp Theatre",
    entrance: "Main entrance at Broadway and W 95th Street, southwest corner",
    source: symphony,
  },
  thalia: {
    stop: "120",
    name: "Symphony Space · Leonard Nimoy Thalia",
    entrance: "Thalia entrance at 250 W 95th Street",
    source: symphony,
  },
  poster: {
    stop: "634",
    name: "Poster House",
    entrance: "Main entrance on W 23rd Street at 119 W 23rd Street",
    source: "https://posterhouse.org/accessibility/",
  },
} as const satisfies Record<
  Space,
  { stop: Stop; name: string; entrance: string; source: string }
>;
export function revision(id: Space) {
  return places[id].stop === "124" ? "2026-12-16" : "2026-12-17";
}
