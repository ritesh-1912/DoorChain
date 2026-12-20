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
  const ctx = await browser.newContext();
  ctx.setDefaultTimeout(24000);
  const page = await ctx.newPage();
  const click = (name, p = page) =>
    p.getByRole("button", { name, exact: true }).click();
  const check = () => click("Check selected sources");
  await page.goto(origins.planner);
  await page.locator(".challenge").click();
  await check();
  const popup = ctx.waitForEvent("page");
  await page.getByText(/Edit venue policy/).click();
  const editor = await popup;
  async function save(rev) {
    editor.once("dialog", (d) => d.accept());
    await click("Review change", editor);
    await editor
      .getByText("Revision " + rev + " confirmed.", { exact: false })
      .waitFor();
  }
  let writes = 0;
  await editor.route(origins.venue + "/api/policy", async (r) => {
    writes++;
    const response = await r.fetch({ maxRetries: 0 });
    assert.ok(response.ok());
    await r.abort("failed");
  });
  await save(2);
  assert.equal(writes, 1);
  await editor.unrouteAll();
  console.log(
    "PASS lost practice write response recovered by read-back, exactly one write",
  );
  let count = 0;
  await page.route(origins.venue + "/api/evidence**", async (route) => {
    if (++count === 2) {
      await editor.getByLabel("West ramp confirmed").uncheck();
      await save(3);
    }
    await route.continue();
  });
  await click("Recheck updated policy");
  await check();
  await page
    .getByText(/Reconfirmed revision 3/)
    .first()
    .waitFor();
  assert.equal(count, 3);
  assert.match(
    await page.locator("main").innerText(),
    /Discarded the first offer/,
  );
  assert.match(await page.locator(".rail").innerText(), /6 reads/);
  assert.ok(
    await page.getByRole("button", { name: "Use earlier arrival" }).isVisible(),
  );
  console.log(
    "PASS two real venue edits during one practice session, six reads and fresh offer on revision 3",
  );
  await page.unrouteAll();
  await click("Check access");
  await page.getByLabel("Train direction").selectOption("uptown");
  await page.getByLabel("Destination").selectOption("studio");
  await page.getByLabel("Arrival date").fill("2027-01-06");
  let reads = 0;
  await page.route(origins.transit + "/api/evidence**", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    assert.equal(body.id, "EL237");
    reads++;
    await route.fulfill({
      response,
      json: {
        ...body,
        revision: Date.now(),
        reports: [
          {
            equipment: "EL237",
            outagedate: "01/06/2027 10:00:00 PM",
            estimatedreturntoservice:
              reads === 3 ? "invalid" : "01/07/2027 06:00:00 AM",
            reason: "Test maintenance",
            isupcomingoutage: "Y",
          },
        ],
      },
    });
  });
  await click("Check my trip");
  await check();
  assert.equal(await page.locator(".street").count(), 0);
  await page.getByRole("button", { name: /Review Jan 8, 2027/ }).click();
  assert.equal(reads, 1);
  await click("Cancel");
  assert.match(await page.locator(".verdict > p").innerText(), /Jan 6, 2027/);
  await page.getByRole("button", { name: /Review Jan 8, 2027/ }).click();
  await check();
  await page.locator(".resultTitle").waitFor();
  assert.match(await page.locator(".verdict > p").innerText(), /Jan 8, 2027/);
  assert.equal(reads, 2);
  await click("Recheck");
  await check();
  await page.getByText(/An outage date is missing or inconsistent/).waitFor();
  assert.equal(await page.locator(".street").count(), 0);
  assert.equal(reads, 3);
  console.log(
    "PASS malformed date withholds the street map and requests verification",
  );
  console.log(
    "PASS browser-only outage fixture, inclusive dates, cancellation and approved recheck",
  );
} finally {
  await browser.close();
}
