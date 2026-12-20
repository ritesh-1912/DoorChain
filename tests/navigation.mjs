import assert from "node:assert/strict";
import { chromium } from "playwright";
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
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 850 },
    permissions: ["geolocation"],
  });
  const move = (latitude, longitude, accuracy = 3) =>
    ctx.setGeolocation({ latitude, longitude, accuracy });
  await move(40.7791612, -73.9818237);
  const p = await ctx.newPage();
  p.setDefaultTimeout(19000);
  let reads = 0;
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.url().includes("/api/evidence")) reads++;
    if (
      /40\.7791612|73\.9818237|40\.77985|73\.98142/.test(
        r.url() + (r.postData() ?? ""),
      )
    )
      errors.push("coordinate in request");
  });
  await p.addInitScript(() => {
    const g = navigator.geolocation;
    const watch = g.watchPosition.bind(g),
      clear = g.clearWatch.bind(g);
    window.watches = 0;
    g.watchPosition = (...a) => {
      window.watches++;
      return watch(...a);
    };
    g.clearWatch = (i) => {
      window.watches--;
      return clear(i);
    };
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const gps = p.locator(".gps");
  const wait = (text) => gps.filter({ hasText: text }).waitFor();
  await p.goto(origins.planner);
  await p.locator(".example").click();
  await click("Check selected sources");
  await gps.waitFor();
  assert.equal(await p.evaluate(() => window.watches), 0);
  await click("Start GPS guidance");
  await wait("174 m remaining");
  await wait("Turn right");
  await move(40.7791929, -73.9816922);
  await wait("158 m remaining");
  await wait("Turn left");
  await p.locator(".streetBody summary").first().click();
  await click("Avoid this crossing");
  await wait("208 m remaining");
  console.log("PASS opt-in, turns and mid-trip exclusion 158 → 208 m");
  await move(40.779396, -73.9812268);
  await wait("140 m remaining");
  await move(40.77985, -73.98142, 60);
  await wait("accurate to 12 m");
  await move(41, -74);
  await wait("Outside the mapped paths");
  await move(40.77985, -73.98142);
  await wait("75 m remaining");
  await wait("West 74th Street");
  await gps.locator("summary").click();
  const step = gps.locator("li").first();
  assert.ok(await step.isVisible());
  assert.equal(
    await step.evaluate((el) => getComputedStyle(el, "::before").content),
    "none",
  );
  await gps.screenshot({ path: "/tmp/gps-mobile.png" });
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme });
    await p.setViewportSize({ width: 320, height: 850 });
    const audit = await new AxeBuilder({ page: p })
      .include(".gps")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    assert.deepEqual(
      audit.violations.map((v) => [v.id, v.nodes[0].failureSummary]),
      [],
    );
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  console.log(
    "PASS alternate sidewalk, weak and out-of-area fixes, automatic recovery, crossing preview, 320px and axe in both themes",
  );
  await move(40.7805086, -73.9812385);
  await wait("Near the venue approach");
  await wait("unverified");
  await click("Stop navigation");
  await p.waitForFunction(() => window.watches === 0);
  assert.equal(await gps.locator("svg").count(), 0);
  assert.equal(reads, 2);
  assert.deepEqual(errors, []);
  await ctx.clearPermissions();
  await ctx.grantPermissions([], { origin: origins.planner });
  assert.equal(
    await p.evaluate(
      async () =>
        (await navigator.permissions.query({ name: "geolocation" })).state,
    ),
    "denied",
  );
  await click("Start GPS guidance");
  await wait("permission denied");
  await p.waitForFunction(() => window.watches === 0);
  console.log(
    "PASS endpoint warning, stop, permission denial, no sampled coordinates in page requests and only two partner reads",
  );
} finally {
  await browser.close();
}
