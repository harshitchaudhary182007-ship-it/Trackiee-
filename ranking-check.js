import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
process.env.TRACKIEE_DB = ":memory:";
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const url = server.resolvedUrls.local[0];
  const page = async () => {
    const p = await browser.newPage({ viewport: { width: 320, height: 800 } });
    p.setDefaultTimeout(4000);
    p.on("pageerror", console.error);
    await p.goto(url);
    return p;
  };
  const a = await page(),
    b = await page();
  const click = (p, act) =>
    p
      .locator('[data-act="' + act + '"]')
      .first()
      .click();
  await click(a, "tick0");
  await click(a, "nav11");
  await click(a, "joinrank");
  await a.locator(".standing").getByText("25 points").waitFor();
  await click(b, "tick0");
  await click(b, "tick1");
  await click(b, "nav11");
  await click(b, "joinrank");
  await b.locator(".standing").getByText("#1 of 2").waitFor();
  await click(a, "refreshrank");
  await a.locator(".standing").getByText("#2 of 2").waitFor();
  assert(
    await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click(a, "nav0");
  await click(a, "tick1");
  await click(a, "nav11");
  await a.locator(".standing").getByText("#1 of 2").waitFor();
  a.on("dialog", (d) => d.accept());
  await click(a, "leaverank");
  await a.locator("#ranking li").getByText("Climber 2").waitFor();
  assert.equal(await a.locator("#ranking li").count(), 1);
  await click(a, "nav0");
  await a.fill("#journal", "Frozen");
  await click(a, "task");
  await a.fill("dialog input", "Too late");
  await a.clock.install({ time: new Date(2035, 0, 2, 0, 0, 1) });
  await a.waitForSelector(".dayLock");
  assert.equal(await a.locator("dialog[open]").count(), 0);
  assert(await a.locator("#journal").isDisabled());
  assert(await a.locator("[data-act=tick0]").isDisabled());
  await click(a, "nav1");
  assert(await a.locator("[data-act=task]").isDisabled());
  await click(a, "nav4");
  await click(a, "nav5");
  assert(await a.locator("[name=steps]").isDisabled());
  await click(a, "nav0");
  assert(await a.locator("#journal").isEnabled());
  await click(a, "edit");
  await click(a, "habit0");
  await click(a, "delete");
  const old = await a.evaluate(() =>
    Object.values(JSON.parse(localStorage.getItem("trackiee-v1")).days).find(
      (r) => r.journal === "Frozen",
    ),
  );
  assert.equal(old.habits.length, 4);
  assert.deepEqual(old.done, [0, 1]);
  assert.equal(old.tasks.length, 0);
  console.log("Leaderboard and lock checks passed");
} finally {
  await browser.close();
  await server.close();
}
