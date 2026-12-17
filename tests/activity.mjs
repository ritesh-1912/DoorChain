import { chromium } from "playwright";
import assert from "node:assert/strict";
import { AxeBuilder } from "@axe-core/playwright";
const {
  config: { origins },
} = await import(
  process.env.DOORCHAIN_CLOUD
    ? "../dist/public/planner/config.js"
    : "../dist/planner/config.js"
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const rail = page.locator(".rail");
  let requests = 0;
  page.on("request", (req) => {
    if (req.url().includes("/api/evidence")) requests++;
  });
  await page.goto(origins.planner);
  await page.locator(".challenge").click();
  let resume;
  const pause = new Promise((r) => (resume = r));
  await page.route(origins.venue + "/api/evidence**", async (route) => {
    await pause;
    await route.continue();
  });
  await button("Check selected sources").click();
  await rail.locator(".transit.Replied").waitFor();
  await rail.locator(".venue.Reading").waitFor();
  await rail.screenshot({ path: "/tmp/dc-rail.png" });
  resume();
  await rail.locator(".planner.Finished").waitFor();
  await button("Previous event").click();
  assert.match(await rail.innerText(), /History/);
  await button("Next event").click();
  assert.equal(requests, 2);
  assert.ok(await button("Next event").isDisabled());
  const audit = await new AxeBuilder({ page })
    .include(".rail")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  assert.deepEqual(
    audit.violations.map((v) => v.id),
    [],
  );
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.setViewportSize({ width: 320, height: 780 });
  assert.ok(await rail.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await button("Recheck").click();
  await page.getByLabel(/Venue · Entrance/).uncheck();
  await button("Check selected sources").click();
  await rail.locator(".planner.Finished").waitFor();
  assert.ok(await rail.locator(".venue.Skipped").isVisible());
  assert.equal(requests, 3);
  console.log(
    "PASS live parallel states, history without extra reads, axe, 320px, skipped venue",
  );
} finally {
  await browser.close();
}
