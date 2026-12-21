import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
const { config } = await import(
  process.env.DOORCHAIN_CLOUD
    ? "../dist/public/planner/config.js"
    : "../dist/planner/config.js"
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({ colorScheme: "dark" });
  const page = await context.newPage();
  const toggle = page.getByRole("button", { name: "Dark mode" });
  for (const [role, origin] of Object.entries(config.origins)) {
    await page.goto(origin);
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    for (const width of [320, 390, 768, 1024, 1360]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        role + " " + width,
      );
    }
    if (role === "planner")
      await page.screenshot({ path: "/tmp/dc-night.png" });
    for (const scheme of ["dark", "light"]) {
      assert.equal(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).colorScheme,
        ),
        scheme,
      );
      const chat = page.locator("#assistant");
      assert.equal(await chat.getAttribute("open"), null);
      await page.locator("a.chat").click();
      await page.locator("#ns-input").waitFor();
      for (const width of [320, 390, 768, 1024, 1360]) {
        await page.setViewportSize({ width, height: 900 });
        assert.ok(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth &&
              [
                ...document.querySelectorAll(
                  "#agent-app, .ns-inputbar, .ns-anode, .ns-start-actions, .ns-settings-body",
                ),
              ].every((el) => el.scrollWidth <= el.clientWidth + 1),
          ),
          role + " expanded chat " + scheme + " " + width,
        );
      }
      const { violations } = await new AxeBuilder({ page })
        .include("#root")
        .include("#assistant")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      assert.deepEqual(
        violations.map((v) => [
          v.id,
          v.nodes[0].failureSummary,
          v.nodes[0].target,
        ]),
        [],
      );
      if (scheme === "dark") {
        await toggle.click();
        await page.reload();
        await toggle.waitFor();
      }
    }
    console.log("PASS", role, "theme, persistence, overflow, axe");
  }
} finally {
  await browser.close();
}
