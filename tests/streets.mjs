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
    viewport: { width: 1300, height: 950 },
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(26000);
  let calls = 0;
  page.on("request", (req) => {
    if (req.url().includes("/api/evidence")) calls++;
  });
  const route = page.locator(".street");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto(origins.planner);
  for (const [name, width] of [
    ["Beacon Theatre", 1300],
    ["David Geffen Hall lobby", 390],
    ["Poster House", 320],
  ]) {
    await page.setViewportSize({ width, height: 880 });
    await page.emulateMedia({ colorScheme: width === 390 ? "dark" : "light" });
    await page
      .getByLabel("Describe your trip")
      .fill("Uptown to " + name + " in 40 minutes");
    await click("Plan trip →");
    await click("Check selected sources");
    await page.locator(".resultTitle").waitFor();
    const before = calls;
    assert.ok(
      await route.isVisible(),
      await page.locator(".notice").innerText(),
    );
    assert.ok(await route.locator("svg").isVisible());
    await page.locator(".mapJump").click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "walk");
    for (const link of await page.locator(".jumpLinks a").all()) {
      await link.click();
      assert.equal(
        "#" + (await page.evaluate(() => document.activeElement.id)),
        await link.getAttribute("href"),
      );
    }
    await page.locator(".backTop").click();
    const filter = route.getByRole("checkbox", { name: /Require mapped/ });
    await route.locator(".streetBody summary").first().click();
    assert.match(await route.innerText(), /DOT survey/);
    await route.screenshot({ path: "/tmp/street-" + width + ".png" });
    const audit = await new AxeBuilder({ page })
      .include("#root")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    assert.deepEqual(
      audit.violations.map((v) => [v.id, v.nodes[0].failureSummary]),
      [],
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const beforeText = await route.locator("h2").innerText();
    await filter.check();
    const afterText = await route.locator("h2").innerText();
    if (width === 320) {
      assert.match(afterText, /No matching path/);
      assert.match(await route.innerText(), /6th Avenue/);
      assert.equal(await route.locator("svg").count(), 0);
    } else if (width === 390) {
      assert.match(afterText, /366 m/);
      assert.match(await route.innerText(), /incline/);
      page.once("dialog", (d) => d.accept());
      await click("Save summary");
      const saved = await page.evaluate(() => localStorage.getItem("dc-plan"));
      assert.match(saved ?? "", /366 m/);
      assert.match(saved ?? "", /Street conditions unconfirmed/i);
      console.log(
        "PASS isolated browser saved the selected 366 m detour and uncertainty",
      );
    } else {
      assert.match(beforeText, /174 m/);
      assert.match(await route.innerText(), /North exit toward 73rd/);
      assert.match(await route.innerText(), /West 74th Street/);
    }
    await filter.uncheck();
    assert.equal(await route.locator("h2").innerText(), beforeText);
    assert.equal(calls, before);
    console.log(
      "PASS",
      width,
      name,
      beforeText,
      "→",
      afterText,
      "axe, local reroute",
    );
    await click("Edit trip");
  }
} finally {
  await browser.close();
}
