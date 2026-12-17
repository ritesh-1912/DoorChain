import { chromium } from "playwright";
import assert from "node:assert/strict";
import { config } from "../dist/public/planner/config.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(25000);
  const { origins } = config;
  const fields = [];
  const reads = [],
    ai = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/evidence")) {
      const url = new URL(r.url());
      reads.push(url.origin);
      fields.push([...url.searchParams.keys()].sort());
    }
    if (r.url().endsWith("/api/intent")) ai.push(r.postDataJSON());
  });
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const main = page.locator("main");
  await page.goto(origins.planner);
  await main.getByRole("heading", { name: "Your trip", exact: true }).waitFor();
  console.log("UTC", new Date().toISOString());
  for (const dir of ["uptown", "downtown"]) {
    for (const [space, door, up, down] of [
      [
        "studio",
        "Broadway at the south side of W 65th Street",
        "EL237",
        "EL238",
      ],
      ["lobby", "Josie Robertson Plaza", "EL237", "EL238"],
      ["beacon", "2124 Broadway", "EL239", "EL240"],
      ["sharp", "Broadway and W 95th Street", "EL146", "EL145"],
      ["thalia", "250 W 95th Street", "EL146", "EL145"],
      ["poster", "119 W 23rd Street", "EL298", "EL299"],
    ]) {
      const id = dir === "uptown" ? up : down;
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
      for (let i = before; i < reads.length; i++)
        assert.deepEqual(
          fields[i],
          reads[i] === origins.transit
            ? ["direction", "mode", "station"]
            : ["mode", "space"],
        );
      const path = main.locator(".street h2");
      const withheld =
        /outage listing|elevator conflict|needs refreshing/i.test(
          await main.locator(".notice").innerText(),
        );
      assert.equal(await path.count(), withheld ? 0 : 1);
      const estimate = withheld ? "withheld" : await path.innerText();
      if (!withheld) assert.match(estimate, /About [0-9]+ m/);
      console.log(
        dir,
        space,
        id,
        door,
        estimate,
        "crossing unknown",
        elapsed,
        "ms",
      );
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
