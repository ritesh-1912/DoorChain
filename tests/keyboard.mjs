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
  const page = await browser.newPage({
    viewport: { width: 320, height: 760 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(25000);
  let reads = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/evidence")) reads++;
  });
  await page.route("**/api/community**", (r) =>
    r.request().method() === "POST" ? r.abort() : r.continue(),
  );
  await page.goto(origins.planner);
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function tabTo(target) {
    await target.waitFor();
    for (let i = 0; i < 100; i++) {
      if (await target.evaluate((el) => el.matches(":focus"))) return;
      await page.keyboard.press("Tab");
    }
    throw Error("Unreachable by Tab: " + (await target.innerText()));
  }
  const enter = async (target) => {
    await tabTo(target);
    await page.keyboard.press("Enter");
  };
  await enter(page.locator(".example"));
  await enter(button("Cancel"));
  await button("Check my trip").waitFor();
  assert.equal(reads, 0);
  await enter(button("Check my trip"));
  await enter(button("Check selected sources"));
  const map = page.locator(".street");
  await map.waitFor();
  assert.equal(reads, 2);
  await enter(map.locator(".streetBody summary").first());
  await enter(button("Report blocked crossing"));
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await enter(button("Avoid this crossing"));
  await map.locator("h2").filter({ hasText: "223 m" }).waitFor();
  page.once("dialog", (d) => d.accept());
  await enter(button("Save summary"));
  await button("Saved on device").waitFor();
  assert.equal(reads, 2);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "PASS keyboard only at 320px with reduced motion, cancel before reads, consent, Escape, private detour, save and two evidence reads",
  );
} finally {
  await browser.close();
}
