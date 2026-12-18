import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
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
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    timezoneId: "Asia/Kolkata",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  const main = page.locator("main");
  const input = page.getByLabel("Describe your trip");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const reads = [],
    requests = [],
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.pathname === "/api/evidence") reads.push(u);
    if (
      u.pathname.startsWith("/api/") ||
      (u.pathname === "/agent-manifest.json" && u.origin !== origins.planner)
    )
      requests.push(r.url() + " " + r.postData());
  });
  const plan = async (text) => {
    await input.fill(text);
    await input.press("Enter");
  };
  await page.goto(origins.planner);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  for (const name of [
    "Griffin Sidewalk Studio",
    "David Geffen Hall lobby",
    "Beacon Theatre",
    "Peter Jay Sharp Theatre",
    "Leonard Nimoy Thalia",
    "Poster House",
  ]) {
    await plan("Uptown to " + name + " in 40 minutes");
    const preview = page.locator(".consent .brief");
    assert.ok((await preview.innerText()).includes(name));
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Cancel");
  }
  assert.deepEqual(requests, []);
  console.log(
    "PASS all six English destination previews on 320px dark layout, zero API calls",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  await plan("Symphony Space tomorrow at 7 pm");
  await main.getByRole("alert").waitFor();
  assert.match(await main.innerText(), /Specify Peter Jay Sharp/);
  await plan("Need step-free access to Beacon Theatre tomorrow");
  await page.getByLabel(/Platform arrival on/).fill("19:00");
  await click("Check both");
  const review = page.locator(".consent");
  assert.match(await review.innerText(), /Uptown and downtown/);
  assert.match(await review.innerText(), /19:00/);
  assert.equal(requests.length, 0);
  await click("Check selected sources");
  await main.locator(".resultTitle").waitFor();
  assert.equal(reads.length, 3);
  assert.equal(reads.filter((u) => u.origin === origins.venue).length, 1);
  assert.deepEqual(
    reads
      .filter((u) => u.origin === origins.transit)
      .map((u) => u.searchParams.get("direction")),
    ["uptown", "downtown"],
  );
  for (const u of reads)
    assert.deepEqual(
      [...u.searchParams.keys()].sort(),
      u.origin === origins.venue
        ? ["mode", "space"]
        : ["direction", "mode", "station"],
    );
  assert.doesNotMatch(
    requests.join(" "),
    /tomorrow|step-free|19:00|intent|reason/i,
  );
  const choices = main.locator(".platforms");
  assert.match(await choices.innerText(), /EL239/);
  assert.match(await choices.innerText(), /EL240/);
  await choices.getByRole("button", { name: /Downtown/ }).click();
  assert.match(await main.innerText(), /downtown platform/);
  assert.match(await main.innerText(), /2124 Broadway/);
  assert.match(
    await main.innerText(),
    /Current curb and path conditions are unknown/,
  );
  assert.equal(reads.length, 3);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  const audit = await new AxeBuilder({ page })
    .include("#root")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  assert.deepEqual(
    audit.violations.map((v) => [
      v.id,
      v.nodes[0].failureSummary,
      v.nodes[0].target,
    ]),
    [],
  );
  await page.screenshot({ path: "/tmp/nl-platforms.png" });
  console.log(
    "PASS local clarification, mobile comparison, one venue and two lift reads, private text, switch without reads, axe",
  );
  await click("Edit trip");
  await plan("Downtown to Poster House tomorrow at noon");
  assert.match(await review.innerText(), /12:00/);
  assert.doesNotMatch(await review.innerText(), /two reads/);
  await click("Check selected sources");
  await main.locator(".resultTitle").waitFor();
  assert.match(await main.innerText(), /EL299/);
  assert.match(await main.innerText(), /119 W 23rd Street/);
  assert.equal(reads.length, 5);
  assert.equal(await choices.count(), 0);
  await click("Edit trip");
  await plan("Both directions to Beacon Theatre in 40 minutes");
  await page.getByLabel(/Transit · Platform/).uncheck();
  await click("Check selected sources");
  await main.locator(".resultTitle").waitFor();
  assert.equal(reads.length, 6);
  assert.equal(reads.at(-1).origin, origins.venue);
  assert.equal(await choices.count(), 0);
  assert.doesNotMatch(await main.innerText(), /EL239|EL240|EL299/);
  assert.deepEqual(errors, []);
  console.log(
    "PASS single-direction replacement, declined transit suppresses both checks, no stale lifts",
  );
  // Simulate one failed direction in this browser only.
  await page.route(origins.transit + "/api/evidence**", (route) =>
    new URL(route.request().url()).searchParams.get("direction") === "downtown"
      ? route.abort()
      : route.continue(),
  );
  await click("Recheck");
  await page.getByLabel(/Transit · Platform/).check();
  await click("Check selected sources");
  await main.locator(".resultTitle").waitFor();
  assert.match(await choices.innerText(), /EL239/);
  assert.match(await choices.innerText(), /No elevator data/);
  await choices.getByRole("button", { name: /Downtown/ }).click();
  assert.match(await main.innerText(), /Elevator status unavailable/);
  assert.match(await main.innerText(), /Access check incomplete/);
  assert.match(await main.innerText(), /2124 Broadway/);
  assert.equal(reads.length, 9);
  assert.deepEqual(errors, []);
  console.log(
    "PASS browser-only downtown failure keeps uptown and entrance evidence without borrowing an elevator",
  );
} finally {
  await browser.close();
}
