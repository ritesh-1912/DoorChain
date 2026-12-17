import { chromium } from "playwright";
import assert from "node:assert/strict";
const { config } = await import(
  process.env.DOORCHAIN_CLOUD
    ? "../dist/public/planner/config.js"
    : "../dist/planner/config.js"
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(config.origins.planner + "/study.html");
  const count = requests.length;
  for (let i = 0; i < 2; i++) {
    await page.locator("button").click();
    const up = (await page.locator("strong").first().innerText()).includes(
      "uptown",
    );
    await page.locator("[name=q0]").selectOption(up ? "EL237" : "EL238");
    await page.locator("[name=q1]").selectOption({ index: up ? 2 : 1 });
    await page.locator("[name=q2]").selectOption("No");
    await page.locator("[name=issue]").selectOption("No");
    await page.locator("form button").click();
  }
  const results = await page.locator("pre").innerText();
  assert.match(results, /planner/);
  assert.match(results, /separate/);
  assert.equal(results.match(/correct/g).length, 6);
  assert.equal(requests.length, count);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "Study scoring and network isolation passed. Synthetic results excluded.",
  );
} finally {
  await browser.close();
}
