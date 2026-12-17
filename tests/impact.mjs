import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config } from "../dist/public/planner/config.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(25000);
  const { origins } = config;
  const reads = [],
    ai = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/evidence")) reads.push(new URL(r.url()).origin);
    if (r.url().endsWith("/api/intent")) ai.push(r.postDataJSON());
  });
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const main = page.locator("main");
  await page.goto(origins.planner);
  await main.getByText("Your trip").waitFor();
  console.log("UTC", new Date().toISOString());
  for (const [dir, id] of [
    ["uptown", "EL237"],
    ["downtown", "EL238"],
  ]) {
    for (const [space, door] of [
      ["studio", "Broadway at the south side of W 65th Street"],
      ["lobby", "Josie Robertson Plaza"],
    ]) {
      const before = reads.length;
      await page.getByLabel("Train direction").selectOption(dir);
      await page.getByLabel("Destination").selectOption(space);
      await button("Check my trip");
      assert.equal(reads.length, before);
      const start = performance.now();
      await button("Check selected sources");
      await main.locator(".resultTitle").waitFor();
      const elapsed = Math.round(performance.now() - start);
      const text = await main.innerText();
      assert.ok(text.includes(id) && text.includes(door), text.slice(0, 350));
      assert.match(text, /Current curb and path conditions are unknown/);
      assert.deepEqual(
        reads.slice(before).sort(),
        [origins.transit, origins.venue].sort(),
      );
      console.log(dir, space, id, door, "crossing unknown", elapsed, "ms");
      if (!ai.length) {
        await button("Use example");
        assert.equal(ai.length, 0);
        await button("Ask");
        await page
          .locator(".hosted .reply")
          .getByText(/Broadway at the south/)
          .waitFor();
        assert.deepEqual(ai, [{ question: "Which door should I use?" }]);
        assert.equal(reads.length, before + 2);
        console.log("PASS question-only payload and checked entrance");
      }
      await button("Edit trip");
    }
  }
  await page.locator(".challenge").click();
  await button("Check selected sources");
  await main.locator(".resultTitle").waitFor();
  const before = reads.length;
  await button("Use example");
  await button("Ask");
  await page
    .locator(".hosted .reply")
    .getByText(/East lift reaches it at 18:50/)
    .waitFor();
  assert.equal(reads.length, before);
  console.log("PASS hosted practice buffer, no further partner reads");
} finally {
  await browser.close();
}
