const { config } = await import(
  process.env.DOORCHAIN_CLOUD
    ? "../dist/public/planner/config.js"
    : "../dist/planner/config.js"
);
const { origins } = config;
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { AxeBuilder } from "@axe-core/playwright";
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({
  viewport: { width: 1360, height: 910 },
});
ctx.setDefaultTimeout(18000);
const page = await ctx.newPage();
const errors = [],
  requests = [];
page.on("request", (r) => requests.push(r.url()));
page.on("pageerror", (err) => errors.push(err.message));
const button = (label, p = page) =>
  p.getByRole("button", { name: label, exact: true }).click();
const main = () => page.locator("main").innerText();
const wait = (t) => page.locator("main").getByText(t).first().waitFor();
async function audit(name) {
  const result = await new AxeBuilder({ page })
    .include("#root")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  assert.equal(result.violations.length, 0, name + " accessibility audit");
  console.log(
    name,
    result.violations.map((v) => [v.id, v.nodes[0].target]),
  );
}
try {
  await page.goto(origins.planner);
  await wait("Your trip");
  await page.waitForSelector("#ns-apply", { state: "attached" });
  await page.screenshot({ path: "/tmp/dc-ui.png" });
  await audit("start");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "trip");
  await button("Check my trip");
  assert.ok((await page.locator("select:invalid").count()) === 2);
  await page.getByLabel("Train direction").selectOption("uptown");
  await page.getByLabel("Destination").selectOption("studio");
  await button("Check my trip");
  await page.getByLabel(/Venue · Entrance/).uncheck();
  await button("Check selected sources");
  await wait("Skipped venue by request.");
  assert.equal(requests.filter((x) => x.startsWith(origins.venue)).length, 0);
  assert.match(await main(), /Current curb and path conditions are unknown/);
  await button("Recheck");
  await page.getByLabel(/Venue · Entrance/).check();
  await button("Check selected sources");
  await wait(/Broadway at the south/);
  if (process.env.DOORCHAIN_CLOUD) {
    assert.match(await main(), /EL237/);
    console.log("PASS live uptown elevator and studio entrance");
  }
  await page.screenshot({ path: "/tmp/dc-nyc.png" });
  await audit("NYC");
  await button("Edit trip");
  await page.getByLabel("Destination").selectOption("lobby");
  await button("Check my trip");
  await button("Check selected sources");
  await wait(/Josie Robertson/);
  await button("Practice");
  await button("Check practice trip");
  await button("Check selected sources");
  await wait(/East lift · Arrive at 18:50/);
  const next = ctx.waitForEvent("page");
  await page.getByText(/Edit venue policy/).click();
  const peer = await next;
  peer.once("dialog", (d) => d.accept());
  await button("Review change", peer);
  await peer.getByText(/Revision 2 confirmed/).waitFor();
  await button("Recheck");
  await button("Check selected sources");
  await wait(/West lift · Arrive at 18:56/);
  await button("Edit trip");
  await page.getByLabel("Minutes to spare").fill("5");
  await button("Check practice trip");
  await button("Check selected sources");
  await wait(/Arrive 10 minutes earlier/);
  await wait(/Requested a platform arrival by 18:39/);
  await wait(/Reconfirmed revision 2/);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "/tmp/dc-mobile.png" });
  await audit("practice");
  for (const width of [320, 390, 768, 1100]) {
    await page.setViewportSize({ width, height: 850 });
    const size = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    assert.ok(size <= width, "overflow " + size + " at " + width);
  }
  await button("Use earlier arrival");
  await button("Check selected sources");
  await wait(/East lift · Arrive at 18:40/);
  page.once("dialog", (d) => d.dismiss());
  await button("Save summary");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("dc-plan")),
    null,
  );
  page.once("dialog", (d) => d.accept());
  await button("Save summary");
  await page.reload();
  await button("Saved");
  await wait(/Practice scenario · Juniper/);
  page.once("dialog", (d) => d.accept());
  await button("Delete summary");
  await wait("No summary saved yet.");
  await button("Practice");
  await page.getByLabel("Minutes to spare").fill("0");
  await page.getByLabel("Platform arrival").selectOption("1120");
  await peer.getByLabel("West ramp confirmed").uncheck();
  peer.once("dialog", (d) => d.accept());
  await button("Review change", peer);
  await peer.getByText(/Revision 3 confirmed/).waitFor();
  await button("Check practice trip");
  await button("Check selected sources");
  await wait(/West ramp unconfirmed/);
  await page.route(origins.venue + "/agent-manifest.json", (r) => r.abort());
  await button("Recheck");
  await button("Check selected sources");
  await wait(/Could not verify venue/);
  await page.unrouteAll();
  await page.route(
    origins.venue + "/agent-manifest.json",
    (r) =>
      new Promise((resolve) =>
        setTimeout(() => resolve(r.continue().catch(() => {})), 1200),
      ),
  );
  await button("Recheck");
  await button("Check selected sources");
  await button("Stop checking");
  await wait("Check these sources?");
  await page.unrouteAll({ behavior: "wait" });
  await page.locator("#assistant").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/dc-chat.png" });
  assert.deepEqual(errors, []);
  console.log("PASS real browser flow");
} catch (e) {
  console.log((await main()).slice(-600), errors, requests.slice(-6));
  throw e;
} finally {
  await browser.close();
}
