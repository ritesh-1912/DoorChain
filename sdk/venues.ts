import type { Pack } from "./index.ts";
export function juniper(revision = 1, cutoff = 1140, ramp = true): Pack {
  return {
    mode: "practice",
    id: "juniper",
    revision,
    destination: "studio",
    links: [
      {
        id: "East lift",
        from: "platform",
        to: "plaza",
        duration: 3,
        stepFree: true,
      },
      {
        id: "East entrance",
        from: "plaza",
        to: "lobby",
        duration: 4,
        stepFree: true,
        lastEntry: cutoff,
      },
      {
        id: "East corridor",
        from: "lobby",
        to: "studio",
        duration: 3,
        stepFree: true,
      },
      {
        id: "West lift",
        from: "platform",
        to: "street",
        duration: 4,
        stepFree: true,
      },
      {
        id: "West ramp",
        from: "street",
        to: "side",
        duration: 8,
        stepFree: ramp ? true : null,
        lastEntry: 1140,
      },
      {
        id: "West corridor",
        from: "side",
        to: "studio",
        duration: 4,
        stepFree: true,
      },
    ],
  };
}
export const gallery: Pack = {
  mode: "practice",
  id: "gallery",
  destination: "art",
  revision: 1,
  links: [
    {
      id: "Museum lift",
      from: "platform",
      to: "hall",
      duration: 5,
      stepFree: true,
    },
    {
      id: "Exhibition door",
      from: "hall",
      to: "art",
      duration: 2,
      stepFree: true,
      lastEntry: 1100,
    },
  ],
};
