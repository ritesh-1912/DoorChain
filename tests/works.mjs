// Only the city notices are simulated. The trip still contacts the two partner sites.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const {
  config: { origins },
} = await import(
  process.env.DOORCHAIN_CLOUD
    ? "../dist/public/planner/config.js"
    : "../dist/planner/config.js"
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.clock.install();
  page.setDefaultTimeout(26000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let checks = 0,
    reads = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/evidence")) reads++;
  });
  await page.route(origins.planner + "/api/works", async (route) => {
    const step = checks++;
    if (step === 2) return route.abort();
    const now = Date.now() + step * 300000;
    await route.fulfill({
      json: {
        checked: now,
        dot: now,
        terms: now,
        reports: now,
        incidents: [],
        permits:
          step === 4
            ? []
            : [
                {
                  id: "M123",
                  block: step === 3 ? 4 : 3,
                  kind: "REPAIR SIDEWALK",
                  start: "2026-01-01",
                  end: "2030-01-01",
                  closure: step > 0,
                },
              ],
      },
    });
  });
  await page.goto(origins.planner);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.locator(".example").click();
  assert.equal(checks, 0);
  await click("Check selected sources");
  const map = page.locator(".street");
  await map.waitFor();
  const distance = async (m) =>
    map
      .locator("h2")
      .filter({ hasText: m + " m" })
      .waitFor();
  await distance(174);
  await map.locator(".streetBody summary").first().click();
  await click("Avoid this crossing");
  await distance(223);
  await map.getByRole("button", { name: /Clear my/ }).click();
  await distance(174);
  await map.getByLabel(/Also avoid/).check();
  await distance(244);
  await map.getByLabel(/Also avoid/).uncheck();
  await distance(174);
  console.log(
    "PASS advisory permit, local crossing avoidance, undo and opt-in construction detour",
  );
  page.once("dialog", (d) => d.accept());
  await click("Save summary");
  const saved = () => page.evaluate(() => localStorage.getItem("dc-plan"));
  assert.match(await saved(), /174 m/);
  const tick = async () => page.clock.fastForward(300100);
  await tick();
  await distance(244);
  await page.getByText(/Your saved copy/).waitFor();
  assert.match(await saved(), /174 m/);
  page.once("dialog", (d) => d.accept());
  await click("Save summary");
  assert.match(await saved(), /244 m/);
  console.log(
    "PASS detour invalidates saved status and waits for confirmation before replacing local copy",
  );
  await tick();
  await map.getByText(/City updates incomplete/).waitFor();
  await distance(244);
  await page.getByText(/Your saved copy/).waitFor();
  assert.match(await saved(), /244 m/);
  await tick();
  await map.getByText("No detour in this map").waitFor();
  assert.equal(await map.locator("svg").count(), 0);
  await tick();
  await distance(174);
  assert.equal(checks, 5);
  assert.equal(reads, 2);
  assert.deepEqual(errors, []);
  console.log(
    "PASS browser-only five-minute refresh, automatic closure detour, failed feed retains exclusions, disconnected approach withheld, reopening, two partner reads",
  );
} finally {
  await browser.close();
}
