// Only the unique rehearsal object receives writes. Browser IDs stand in for independent networks.
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
const cloud = !!process.env.DOORCHAIN_CLOUD;
const {
  config: { origins },
} = await import(
  cloud ? "../dist/public/planner/config.js" : "../dist/planner/config.js"
);
const room = crypto.randomUUID();
const endpoint = origins.planner + "/api/community?room=" + room;
const browser = await chromium.launch({ channel: "chrome" });
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const report = (p) => p.locator(".community");
const route = (p) => p.locator(".street h2");
const observations = [],
  errors = [];
let reads = 0;
async function visit(i) {
  const ctx = await browser.newContext({
    viewport: { width: i === 2 ? 390 : 1220, height: 900 },
  });
  await ctx.addInitScript(
    (id) => sessionStorage.setItem("dc-rehearsal", id),
    room,
  );
  await ctx.route("**/api/community**", async (r) => {
    if (r.request().method() === "POST") {
      if (r.request().url() !== endpoint) {
        errors.push("wrong room");
        return r.abort();
      }
      const body = r.request().postDataJSON();
      assert.deepEqual(Object.keys(body).sort(), ["action", "client", "way"]);
      observations.push(body.action);
    }
    await r.continue();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.url().includes("/api/evidence")) reads++;
  });
  await p.goto(origins.planner);
  await p.locator(".example").click();
  await click(p, "Check selected sources");
  await report(p)
    .locator(".connection")
    .filter({
      hasText: cloud
        ? "Isolated rehearsal · Live"
        : "Isolated rehearsal · Refreshing",
    })
    .waitFor();
  await route(p).filter({ hasText: "174 m" }).waitFor();
  return p;
}
async function publish(p, label) {
  await click(p, label);
  await click(p, "Share observation");
}
let refresh;
try {
  const [a, b, c] = await Promise.all([visit(0), visit(1), visit(2)]);
  const gps = c.locator(".gps");
  const remaining = (meters) =>
    gps.filter({ hasText: meters + " m remaining" }).waitFor();
  if (process.env.GPS_TEST) {
    await c.context().grantPermissions(["geolocation"]);
    const locate = () =>
      c.context().setGeolocation({
        latitude: 40.7791929,
        longitude: -73.9816922,
        accuracy: 3,
      });
    await locate();
    refresh = setInterval(() => locate().catch(() => {}), 5000);
    await click(c, "Start GPS guidance");
    await remaining(158);
  }
  assert.equal(reads, 6);
  await a.locator(".streetBody summary").first().click();
  await click(a, "Report blocked crossing");
  await click(a, "Cancel");
  assert.equal(observations.length, 0);
  await publish(a, "Report blocked crossing");
  await report(c)
    .getByText(/Unconfirmed/)
    .waitFor();
  assert.match(await route(c).innerText(), /174 m/);
  await publish(a, "I see a blockage");
  await report(a)
    .getByText(/Already counted/)
    .waitFor();
  await report(b)
    .getByText(/Unconfirmed/)
    .waitFor();
  console.log(
    "PASS explicit confirmation, cancel, single warning, duplicate rejected",
  );
  const start = performance.now();
  await publish(b, "I see a blockage");
  await route(c).filter({ hasText: "223 m" }).waitFor();
  if (process.env.GPS_TEST) await remaining(208);
  const elapsed = Math.round(performance.now() - start);
  assert.match(await report(c).innerText(), /Corroborated/);
  await c.locator(".street").screenshot({ path: "/tmp/community-mobile.png" });
  const audit = await new AxeBuilder({ page: c })
    .include(".community")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  assert.deepEqual(
    audit.violations.map((v) => v.id),
    [],
  );
  assert.ok(
    await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log(
    "PASS third browser rerouted 174 to 223 m in",
    elapsed,
    "ms including confirmation UI, axe and mobile",
  );
  await publish(c, "I see it clear");
  await report(b)
    .getByText(/1 clear/)
    .waitFor();
  assert.match(await route(b).innerText(), /223 m/);
  await publish(a, "I see it clear");
  await route(c).filter({ hasText: "174 m" }).waitFor();
  if (process.env.GPS_TEST) {
    await remaining(158);
    await click(c, "Stop navigation");
    console.log(
      "PASS active GPS route 158 → 208 → 158 m via isolated reports without moving the device",
    );
  }
  await report(b)
    .getByText(/No active reports/)
    .waitFor();
  assert.equal(reads, 6);
  assert.deepEqual(errors, []);
  assert.deepEqual((await (await c.request.get(endpoint)).json()).items, []);
  console.log(
    "PASS conflicting observation retained warning, two clear reports removed it, no new partner reads, isolated board empty",
  );
} finally {
  clearInterval(refresh);
  await browser.close();
}
