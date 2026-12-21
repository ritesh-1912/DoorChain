import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config } from "../dist/public/planner/config.js";
import { chatBase, chatModel } from "../cloud/chat-model.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const site of process.argv.length > 2
    ? process.argv.slice(2)
    : ["venue", "transit", "decline", "planner"]) {
    const role = site === "decline" ? "planner" : site;
    const origin = config.origins[role];
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(45000);
    const calls = [],
      peers = [],
      evidence = [],
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (u.origin !== origin && u.protocol === "https:") peers.push(u.origin);
      if (u.pathname === "/api/evidence") evidence.push(u.origin);
      if (u.pathname.endsWith("/chat/completions")) {
        const data = r.postDataJSON();
        calls.push({
          origin: u.origin,
          path: u.pathname,
          key: !!r.headers().authorization,
          model: data.model,
        });
      }
    });
    const statuses = [];
    page.on("response", (r) => {
      if (r.url().endsWith("/chat/completions")) {
        statuses.push(r.status());
      }
    });
    try {
      await page.goto(origin);
      await page.locator("a.chat").click();
      const sample = page.locator(".chat-example");
      await sample.click();
      assert.equal(await page.locator("#ns-key").isVisible(), false);
      assert.equal(calls.length, 0);
      await page.locator("#ns-send").click();
      if (role === "planner") {
        const choice = page
          .locator(
            site === "decline" ? '[data-d="decline"]' : '[data-d="allow"]',
          )
          .first();
        await choice.waitFor({ timeout: 20000 });
        assert.deepEqual(peers, []);
        await choice.click();
      }
      await page.waitForFunction(
        () =>
          document.querySelector("#ns-send")?.innerText === "Send" &&
          document.querySelectorAll("#ns-msgs .bot:not(.ns-turn-status)")
            .length >= 2,
      );
      const result = await page.locator("#ns-msgs").innerText();
      assert.deepEqual(
        statuses,
        calls.map(() => 200),
      );
      assert.doesNotMatch(result, /[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}/i);
      assert.ok(calls.length >= (site === "planner" ? 4 : 2));
      for (const call of calls)
        assert.deepEqual(call, {
          origin,
          path: chatBase + "/chat/completions",
          key: false,
          model: chatModel,
        });
      assert.deepEqual(errors, []);
      if (site === "decline") {
        assert.deepEqual(peers, []);
        assert.deepEqual(evidence, []);
        assert.doesNotMatch(result, /Broadway/);
        assert.match(result, /declined/i);
      } else {
        const expected = role === "transit" ? "transit" : "venue";
        assert.ok(evidence.includes(config.origins[expected]));
        assert.match(result, role === "transit" ? /EL237/ : /Broadway/i);
      }
      console.log("PASS", site, calls.length, "key-free model calls");
    } catch (e) {
      console.error(
        (
          await page
            .locator("#ns-msgs")
            .innerText({ timeout: 1000 })
            .catch(() => "")
        ).slice(-500),
        errors,
      );
      throw e;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
