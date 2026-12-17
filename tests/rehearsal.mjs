// Keyboard-driven rehearsal only. Never persist timing or count this as a participant.
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { score } from "../study/score.mjs";
import { config } from "../dist/public/planner/config.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    viewport: { width: 375, height: 844 },
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(24000);
  const page = await context.newPage();
  await page.goto(config.origins.planner);
  async function enter(el) {
    await el.focus();
    await el.press("Enter");
  }
  await enter(page.getByRole("link", { name: /Optional study/ }));
  await page.waitForURL("**/study.html");
  await page.waitForLoadState("load");
  const traffic = [];
  page.on("request", (req) => traffic.push(req.url()));
  const audit = async () => {
    const { violations } = await new AxeBuilder({ page })
      .include("#root")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    assert.deepEqual(
      violations.map((v) => [v.id, v.nodes[0].target]),
      [],
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  };
  await audit();
  for (let n = 0; n < 2; n++) {
    await enter(page.getByRole("button", { name: /Start/ }));
    await audit();
    assert.equal(
      await page.evaluate(() => document.activeElement.tagName),
      "H1",
    );
    const [dir, station, room] = await page
      .locator("#content strong")
      .allTextContents();
    const direction = dir.split(" ")[0];
    const open = async (name) => {
      const popup = page.waitForEvent("popup");
      await enter(page.getByRole("link", { name: new RegExp(name) }));
      const tab = await popup;
      await tab.locator("main").waitFor();
      return tab;
    };
    let evidence = "";
    if (await page.getByText(/Open Doorchain/).count()) {
      const planner = await open("Open Doorchain");
      await planner.getByLabel("Train direction").selectOption(direction);
      await planner.getByLabel("Destination").selectOption({ label: room });
      await enter(planner.getByRole("button", { name: /Check my trip/ }));
      await enter(
        planner.getByRole("button", { name: "Check selected sources" }),
      );
      await planner.locator(".resultTitle").waitFor();
      evidence = await planner.locator("main ol").innerText();
      assert.match(evidence, /unknown/);
      await planner.close();
    } else {
      const transit = await open("Open transit");
      await transit.getByLabel("Station").selectOption({ label: station });
      const label = direction === "uptown" ? "Uptown" : "Downtown";
      const row = transit
        .getByRole("heading", { name: label, exact: true })
        .locator("..");
      evidence = await row.innerText();
      assert.doesNotMatch(evidence, /No current feed/);
      await transit.close();
      const venue = await open("Open venue");
      assert.equal(
        await venue.getByRole("button", { name: "Review change" }).count(),
        0,
      );
      const card = venue
        .getByRole("heading", { name: room, exact: true })
        .locator("..");
      evidence += " " + (await card.innerText());
      await venue.close();
    }
    const normalize = (s) =>
      s.toLowerCase().replace(/at the south side of/g, "at");
    for (const field of ["q0", "q1"]) {
      const select = page.locator('[name="' + field + '"]');
      const choices = (await select.locator("option").allTextContents()).slice(
        1,
        -1,
      );
      const hits = choices.filter((choice) =>
        normalize(evidence).includes(normalize(choice)),
      );
      assert.equal(
        hits.length,
        1,
        field + " must have exactly one match in the source",
      );
      await select.selectOption({ label: hits[0] });
    }
    await page.locator("[name=q2]").selectOption("No");
    await page.locator("[name=issue]").selectOption("No");
    await enter(page.locator("form button"));
    await audit();
    await enter(page.locator("form button"));
  }
  const result = score(await page.locator("pre").innerText());
  assert.equal(result.usable, 1);
  assert.equal(result.perfectPairs.both, 1);
  assert.equal(result.pairedEaseCount, 0);
  await audit();
  assert.deepEqual(traffic, []);
  console.log(
    "PASS keyboard activation, public study and partner tabs, unique entrance and lift matches, optional ratings omitted, axe, zero study response requests. Automated rehearsal excluded.",
  );
} finally {
  await browser.close();
}
