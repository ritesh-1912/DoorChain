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
    viewport: { width: 360, height: 800 },
    timezoneId: "Asia/Kolkata",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(18000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  let reads = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/evidence")) reads++;
  });
  await page.goto(origins.planner);
  await page.locator(".example").waitFor();
  assert.doesNotMatch(
    await page.locator("main").innerText(),
    /study|participant/i,
  );
  for (const path of ["/study.html", "/tasks.mjs"])
    assert.equal(
      (await page.request.get(origins.planner + path)).status(),
      404,
    );
  await page.locator(".example").click();
  const consent = page.locator(".consent");
  await consent.waitFor();
  assert.match(await consent.innerText(), /Beacon Theatre/);
  assert.match(await consent.innerText(), /72 St/);
  assert.doesNotMatch(await consent.innerText(), /space =|mode =/);
  assert.equal(reads, 0);
  const audit = await new AxeBuilder({ page })
    .include("#root")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  assert.deepEqual(
    audit.violations.map((v) => v.id),
    [],
  );
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Cancel");
  assert.equal(await page.getByLabel("Destination").inputValue(), "beacon");
  assert.equal(await page.getByLabel("Train direction").inputValue(), "uptown");
  await click("Check my trip");
  assert.equal(reads, 0);
  console.log(
    "PASS study assets absent, mobile shortcut, consent accessibility, cancel preserves fields without evidence reads",
  );
  const url = origins.venue + "/agent-manifest.json";
  await page.route(url, (r) => r.abort());
  await click("Check selected sources");
  await page
    .locator(".notice")
    .getByText(/Could not verify venue/)
    .waitFor();
  assert.equal(reads, 1);
  await page.unroute(url);
  await page.locator(".notice button").click();
  assert.equal(reads, 1);
  await click("Check selected sources");
  await page.locator(".resultTitle").waitFor();
  assert.match(await page.locator("main").innerText(), /2124 Broadway/);
  assert.equal(reads, 3);
  console.log(
    "PASS blocked venue recovery with explicit approval and fresh evidence",
  );
  await page.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    }),
  );
  await page.reload();
  await page.locator(".challenge").click();
  await click("Check selected sources");
  await page
    .getByText(/East lift · Arrive at 18:50/)
    .first()
    .waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS practice check with session storage blocked");
} finally {
  await browser.close();
}
