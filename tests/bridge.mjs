import { structuredOllama } from "./ollama.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { host } from "../scripts/host.mjs";
import { MockRouter } from "../vendor/mock_router.mjs";
import { PageScripts } from "../vendor/page_scripts.mjs";
const planner = process.env.PLANNER_ORIGIN || "http://127.0.0.1:4310";
const venue = process.env.VENUE_ORIGIN || "http://127.0.0.1:4311";
const transit = process.env.TRANSIT_ORIGIN || "http://127.0.0.1:4312";
const ports = [planner, venue, transit].map((origin) => {
  const u = new URL(origin);
  assert.equal(u.hostname, "127.0.0.1");
  assert.equal(u.protocol, "http:");
  assert.ok(u.port);
  return Number(u.port);
});
const real = process.env.LOCAL_MODEL === "1";
const live = real && process.env.RUNNING_SITES === "1";
const key = "local-test-value";
const router = new MockRouter(
  key,
  "Read the studio entrance and report its id and revision",
  1,
  5,
);
router.aim("venue_access", null);
router.read("website_read_venue", {});
MockRouter.resultSummary = (content) => content;
const port = real ? 11479 : await router.listen(0);
let revision = 7;
const calls = [];
const servers = live
  ? []
  : await Promise.all(
      ["planner", "venue", "transit"].map((r, i) =>
        host(r, ports[i], (req, res) => {
          calls.push([r, req.url]);
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              id: "studio-east",
              revision,
              entrance: "Broadway",
              mode: "practice",
            }),
          );
        }),
      ),
    );
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  for (const decision of real ? ["allow"] : ["decline", "allow", "allow"]) {
    const page = await browser.newPage();
    if (real) await structuredOllama(page);
    page.setDefaultTimeout(real ? 90000 : 9000);
    const visits = [];
    page.on("request", (req) => {
      if (live && req.url().startsWith(venue + "/api/evidence"))
        calls.push(["venue", req.url()]);
      if (req.url().startsWith(venue + "/")) visits.push(req.url());
    });
    page.on("pageerror", (err) => console.error(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") console.log(msg.text().slice(0, 160));
    });
    try {
      await page.goto(planner);
      await page.waitForSelector("#ns-apply", { state: "attached" });
      await page.evaluate(
        PageScripts.applySetup(
          key,
          "http://127.0.0.1:" + port + "/v1",
          real ? "mistral:latest" : "gpt-4.1-mini",
        ),
      );
      await page.waitForFunction(PageScripts.keyApplied(key).slice(0, -1));
      // Applying a custom provider reloads the page and closes the disclosure.
      await page.locator("a.chat").click();
      await page.evaluate(
        PageScripts.send(
          "Call the venue_access function with request: Read the studio entrance with website_read_venue and return its exact id and revision.",
        ),
      );
      const button = page.locator('[data-d="' + decision + '"]').first();
      await button.waitFor({ timeout: real ? 45000 : 9000 });
      assert.equal(visits.length, 0);
      const before = calls.length;
      await button.click();
      if (decision === "decline") {
        await page.waitForFunction(() =>
          document
            .querySelector("#ns-msgs")
            ?.textContent.includes("CALLER_FINAL"),
        );
        assert.equal(visits.length, 0);
        assert.equal(calls.length, before);
      } else {
        if (live)
          await page.waitForFunction(() => {
            const text = document.querySelector("#ns-msgs")?.textContent || "";
            return text.includes("2026-12-16") && text.includes("Broadway");
          });
        else
          await page.waitForFunction((rev) => {
            const text = document.querySelector("#ns-msgs")?.textContent || "";
            return text.includes("studio-east") && text.includes(String(rev));
          }, revision);
        assert.equal(calls[before][0], "venue");
        assert.ok(visits.some((v) => v.endsWith("/bridge/action-bridge.html")));
        if (live)
          console.log("Returned venue API entrance and dated source revision");
        else console.log("Returned studio-east revision", revision++);
      }
      console.log("PASS", decision, real ? "local Mistral" : "scripted router");
    } catch (error) {
      console.error(
        (await page.locator("body").innerText()).slice(-900),
        visits,
        calls,
      );
      throw error;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser?.close();
  for (const s of servers) s.close();
  if (!real) await router.close();
}
