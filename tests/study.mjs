import { tasks } from "../study/tasks.mjs";
import { score } from "../study/score.mjs";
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
    const text = await page.locator("#content").innerText();
    const task = tasks.find((t) => text.includes(t.place));
    assert.ok(task);
    for (const link of await page.locator("#content a").all()) {
      await link.evaluate((el) =>
        el.addEventListener("click", (e) => e.preventDefault()),
      );
      await link.click();
    }
    await page.locator("[name=q0]").selectOption(up ? task.up : task.down);
    await page.locator("[name=q1]").selectOption(task.door);
    await page.locator("[name=q2]").selectOption("No");
    await page.locator("[name=issue]").selectOption("No");
    await page.locator("form button").click();
    await page.locator("[name=ease]").selectOption("4");
    if (i) await page.locator("[name=confidence]").selectOption("5");
    await page.locator("form button").click();
  }
  const results = await page.locator("pre").innerText();
  const report = score(results);
  assert.equal(report.usable, 1);
  assert.equal(report.perfectPairs.both, 1);
  assert.equal(report.pairedEaseCount, 1);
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
