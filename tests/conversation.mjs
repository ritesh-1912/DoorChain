import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config } from "../dist/public/planner/config.js";
const { origins } = config;
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
});
const page = await context.newPage();
page.setDefaultTimeout(27000);
const calls = [],
  reads = [],
  partners = [],
  results = [];
page.on("request", (req) => {
  const u = new URL(req.url());
  if (u.pathname === "/api/reason") calls.push(req.postDataJSON());
  if ([origins.venue, origins.transit].includes(u.origin))
    partners.push(u.origin);
  if (u.pathname === "/api/evidence") reads.push(u);
});
page.on("response", async (res) => {
  if (res.url().endsWith("/api/reason"))
    results.push(await res.json().catch(() => null));
});
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const ask = async (text) => {
  await click(text);
  await click("Ask");
};
const card = page.locator(".approval");
const log = page.getByRole("log", { name: "Comparison history" });
try {
  await page.goto(origins.planner);
  await page.getByLabel("Train direction").selectOption("uptown");
  await page.getByLabel("Destination").selectOption("studio");
  await click("Check my trip");
  await click("Check selected sources");
  await click("Compare trips");
  const start = partners.length;
  await ask("Compare Beacon Theatre");
  await card.waitFor();
  assert.match(await card.innerText(), /72 St.*uptown/);
  await click("Decline");
  assert.equal(partners.length, start);
  console.log("PASS decline, no partner traffic");
  await ask("Compare Beacon Theatre");
  await click("Check both sites");
  await log.getByText(/EL239/).first().waitFor();
  assert.match(await log.innerText(), /2124 Broadway/);
  assert.equal(reads.length, 4);
  assert.equal(calls.at(-1).phase, "review");
  assert.match(
    await log.locator(".reply").last().innerText(),
    /AI suggested check/,
  );
  assert.match(await log.innerText(), /174 m/);
  console.log("PASS Beacon, EL239, verified entrance and hosted review");
  await ask("What about the other direction?");
  await card.waitFor();
  assert.match(await card.innerText(), /Beacon Theatre.*downtown/);
  assert.equal(reads.length, 4);
  await click("Check both sites");
  await log.getByText(/EL240/).first().waitFor();
  assert.equal(reads.length, 6);
  assert.equal(calls.at(-1).facts.sameDoor, true);
  assert.equal(calls.at(-1).facts.sameLift, false);
  assert.match(
    await log.locator(".reply").last().innerText(),
    /AI suggested check/,
  );
  await ask("Which door there?");
  await log.locator(".reply").nth(2).waitFor();
  assert.match(await log.locator(".reply").last().innerText(), /2124 Broadway/);
  assert.equal(reads.length, 6);
  for (const u of reads.slice(2)) {
    assert.deepEqual(
      [...u.searchParams.keys()].sort(),
      u.origin === origins.venue
        ? ["mode", "space"]
        : ["direction", "mode", "station"],
    );
  }
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "PASS reversed direction EL240 and retained door without extra reads, mobile layout",
  );
  await page.route(origins.venue + "/agent-manifest.json", (r) => r.abort());
  await ask("Compare Poster House");
  await click("Check both sites");
  await log
    .getByText(/No verified entrance/)
    .first()
    .waitFor();
  assert.equal(calls.at(-1).facts.door, false);
  assert.doesNotMatch(
    await log.locator(".reply").last().innerText(),
    /2124 Broadway/,
  );
  await click("End comparison");
  assert.match(await page.locator(".resultTitle").innerText(), /Studio/);
  console.log(
    "PASS partner failure, no reused entrance, original trip unchanged",
  );
} catch (e) {
  console.log(
    (
      await page
        .locator(".hosted")
        .innerText()
        .catch(() => "")
    ).slice(-650),
    results,
  );
  throw e;
} finally {
  await browser.close();
}
