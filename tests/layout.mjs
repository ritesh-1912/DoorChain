// Check controls inside the page as well as document-level overflow. A panel
// can clip a button even when the document fits perfectly in the viewport.
import { chromium } from "playwright";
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
  const page = await browser.newPage({ reducedMotion: "reduce" });
  async function inspect(state) {
    for (const colorScheme of ["dark", "light"]) {
      await page.emulateMedia({ colorScheme });
      for (const width of [
        320, 375, 441, 600, 761, 820, 920, 961, 1024, 1150, 1360,
      ]) {
        await page.setViewportSize({ width, height: 850 });
        const misses = await page.evaluate(() => {
          const failures = [];
          if (document.documentElement.scrollWidth > innerWidth)
            failures.push("overflow");
          function aligned(selector, edges) {
            const boxes = [...document.querySelectorAll(selector)].map((el) =>
              el.getBoundingClientRect(),
            );
            for (const edge of edges) {
              if (boxes.some((box) => Math.abs(box[edge] - boxes[0][edge]) > 1))
                failures.push([selector, edge, boxes.map((box) => box[edge])]);
            }
          }
          aligned("nav, main, #assistant", ["left", "right"]);
          aligned(".utilities > *", ["top", "bottom"]);
          aligned(".tripForm select, .tripForm input", ["height"]);
          if (innerWidth > 440) aligned(".fields input", ["top", "bottom"]);
          if (innerWidth > 960) {
            for (const pair of [
              ".intro, .tripForm",
              ".planActions button",
              ".verdict, .decision .rail",
              ".connections > .panel",
              ".connections > .panel > h2",
            ]) {
              aligned(pair, ["top", "bottom"]);
            }
          } else {
            aligned(".request textarea, .tripForm select", ["left", "right"]);
          }
          if (innerWidth > 680) {
            aligned(".alertsGrid h3", ["top"]);
            aligned(".workSources, .reportInfo", ["top", "bottom"]);
          }
          for (const target of document.querySelectorAll(
            "button, input, select, textarea, summary, a[href]:not(.skip)",
          )) {
            if (!target.checkVisibility() || !target.getClientRects().length)
              continue;
            target.scrollIntoView({ block: "center", behavior: "instant" });
            const r = target.getClientRects()[0];
            const hit = document.elementFromPoint(
              r.x + r.width / 2,
              r.y + r.height / 2,
            );
            if (!target.contains(hit))
              failures.push([target.outerHTML.slice(0, 100), hit?.tagName]);
          }
          window.scrollTo(0, 0);
          return failures;
        });
        assert.deepEqual(misses, [], state + " " + width + " " + colorScheme);
      }
    }
    console.log(
      "PASS",
      state,
      "control targets and alignment at eleven widths in both themes",
    );
  }
  await page.goto(origins.planner);
  await page.locator(".example").waitFor();
  await inspect("planner");
  await page.locator("a.chat").click();
  await page.locator("#ns-input").waitFor();
  await inspect("expanded agent chat");
  await page.locator("#assistant > summary").click();
  await page.locator(".example").click();
  await inspect("consent");
  await page.getByRole("button", { name: "Check selected sources" }).click();
  await page.locator(".streetBody").waitFor();
  await page.locator(".streetBody summary").first().click();
  await inspect("street result");
} finally {
  await browser.close();
}
