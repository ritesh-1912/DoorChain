const { config } = await import(
  process.env.DOORCHAIN_CLOUD
    ? "../dist/public/planner/config.js"
    : "../dist/planner/config.js"
);
const { origins } = config;
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  context.setDefaultTimeout(18000);
  const page = await context.newPage();
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  const check = () => click(page, "Check selected sources");
  const wait = (text) => page.locator("main").getByText(text).first().waitFor();
  const requests = [];
  const bridges = [];
  page.on("request", (req) => {
    if (new URL(req.url()).pathname === "/bridge/action-bridge.html")
      bridges.push(new URL(req.url()).origin);
    if (req.url().includes("/api/evidence")) requests.push(new URL(req.url()));
  });
  await page.goto(origins.planner);
  await page.locator(".challenge").click();
  await wait(/5 min buffer/);
  assert.equal(requests.length, 0);
  assert.equal(bridges.length, 0);
  await check();
  await wait(/Arrive at 18:50/);
  assert.equal(requests.length, 2);
  const popup = context.waitForEvent("page");
  await page.getByText(/Edit venue policy/).click();
  const peer = await popup;
  peer.once("dialog", (d) => d.accept());
  await click(peer, "Review change");
  await click(peer, "Return to planner tab");
  await click(page, "Recheck updated policy");
  await check();
  await wait(/East entry changed from 19:00 to 18:45/);
  await wait(/Arrive 10 minutes earlier/);
  assert.equal(requests.length, 6);
  assert.ok(
    requests
      .filter((r) => r.origin === origins.transit)
      .every(
        (r) => !r.searchParams.has("session") && !r.searchParams.has("buffer"),
      ),
  );
  await page.screenshot({ path: "/tmp/dc-offer.png" });
  const slider = page.getByRole("slider");
  await slider.press("ArrowLeft");
  await wait(/West lift works at 18:40/);
  await slider.press("ArrowRight");
  await wait(/Reach the platform by 18:39/);
  assert.equal(requests.length, 6);
  const prompt = "Would four minutes to spare work on this practice trip?";
  const modelRequests = [];
  page.on("request", (r) => {
    if (r.url().includes("chat/completions")) modelRequests.push(r.url());
  });
  await click(page, prompt);
  assert.equal(await page.locator("#ns-input").inputValue(), prompt);
  assert.equal(modelRequests.length, 0);
  const answer = await page.evaluate(async () => {
    const { registerActions } = await import("/site-actions.js");
    const catalog = {};
    registerActions({ register: (action) => (catalog[action.name] = action) });
    return catalog.compare_buffer.execute({ minutes: 4 });
  });
  assert.equal(answer.route, "West lift");
  assert.equal(answer.roomArrival, "18:56");
  assert.equal(requests.length, 6);
  await click(page, "Keep original time");
  await wait(/Original time kept · No matching path/);
  await click(page, "Review alternative");
  await click(page, "Use earlier arrival");
  await check();
  await wait("Plan updated");
  await wait(/20 minutes to spare/);
  assert.equal(requests.length, 8);
  // Three approvals, each with a fresh bridge per peer. Recovery reuses
  // those connections but still performs all four evidence requests.
  assert.equal(bridges.length, 6);
  assert.equal(
    await page.locator('iframe[src*="action-bridge.html"]').count(),
    0,
  );
  for (const origin of [origins.transit, origins.venue]) {
    assert.equal(requests.filter((r) => r.origin === origin).length, 4);
    assert.equal(bridges.filter((peer) => peer === origin).length, 3);
    console.log("4 reads, 3 bridge connections", origin);
  }
  console.log(
    "PASS mobile guided challenge · 2 initial + 4 recovery + 2 confirmation requests",
  );
} finally {
  await browser.close();
}
