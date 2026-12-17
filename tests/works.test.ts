import { afterEach, expect, it, vi } from "vitest";
import { collect } from "../server/works.ts";
import { blockIndex } from "../src/works.ts";
afterEach(() => vi.unstubAllGlobals());
it("matches a reviewed block in either order and rejects other streets", () => {
  expect(blockIndex("Broadway", "WEST 74 STREET", "West   73 Street")).toBe(3);
  expect(blockIndex("Broadway", "West 74 Street", "West 76 Street")).toBe(-1);
});
it("distinguishes conditional closure permissions from occupancy and retains partial coverage", async () => {
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("api/views")) return Response.json({ rowsUpdatedAt: 123 });
    if (url.includes("erm2")) return new Response("down", { status: 503 });
    if (url.includes("gsgx"))
      return Response.json([{ permitnumber: "M1", stipulationid: "OCMC92" }]);
    return Response.json(
      ["M1", "M2"].map((permitnumber) => ({
        permitnumber,
        onstreetname: "BROADWAY",
        fromstreetname: "WEST 73 STREET",
        tostreetname: "WEST 74 STREET",
        permittypedesc: "SIDEWALK",
        issuedworkstartdate: "2026-12-01",
        issuedworkenddate: "2026-12-30",
      })),
    );
  });
  const data = await collect();
  expect(data.permits.map((r) => r.closure)).toEqual([true, false]);
  expect(data.reports).toBeNull();
  expect(data.dot).toBe(123000);
});
