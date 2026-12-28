import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(4000);
  const err = [];
  p.on("pageerror", (e) => err.push(e.message));
  const click = (a) =>
    p
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  const nav = async (n) => {
    await click("nav4");
    await click("nav" + n);
  };
  const shot = (name) => p.screenshot({ path: "tmp/pdfs/" + name + ".png" });
  const submit = () => p.click("dialog .primary");
  await p.goto(pathToFileURL("Trackiee.html").href);
  await nav(5);
  await click("water5");
  await click("sipplus");
  await click("sleepplus");
  await click("stepsplus");
  await click("workYoga");
  await p.fill('[name="meals"]', "Fruit");
  await p.evaluate(() => window.scrollTo(0, 0));
  await shot("health");
  await click("wellness");
  await p.selectOption("#metric", "steps");
  assert.match(await p.innerText(".readout"), /500 steps/);
  await p.reload();
  await nav(5);
  assert.equal(await p.inputValue('[name="steps"]'), "500");
  assert.equal(await p.inputValue('[name="meals"]'), "Fruit");
  assert.equal(await p.locator(".full").count(), 6);
  await nav(6);
  await click("money");
  await p.fill('dialog [name="name"]', "Summer trip");
  await p.fill('dialog [name="target"]', "1000");
  await p.fill('dialog [name="amount"]', "500");
  await submit();
  await click("moneyplus0");
  await click("deposit0");
  await p.fill("[name=amount]", "50");
  await submit();
  assert.equal(await p.innerText(".big"), "65%");
  await shot("fund");
  await nav(7);
  await click("idea");
  await p.fill("[name=name]", "New post");
  await submit();
  await click("advance0");
  await click("advance0");
  assert.match(await p.locator(".lane").last().innerText(), /New post/);
  await click("backstage0");
  await nav(8);
  await click("note");
  await p.fill("[name=name]", "See the mountains");
  await submit();
  await p.setInputFiles("#photo", "public/alpine.png");
  await click("zoom0");
  await click("close");
  await shot("board");
  await nav(9);
  await p.fill("[name=q0]", "Test");
  await p.fill("[name=q1]", "Next");
  await p.fill("[name=q2]", "Read");
  assert.match(await p.innerText(".garden"), /complete/);
  await shot("garden");
  await nav(10);
  await p.locator(".avatars label").nth(4).click();
  await click("sample1");
  await p.reload();
  assert.equal(await p.locator(".avatar .art").count(), 1);
  await click("badge1");
  await click("jumpbadge1");
  assert.equal(await p.locator(".hydration").count(), 1);
  for (const width of [320, 840, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    for (let n = 5; n <= 10; n++) {
      await nav(n);
      if (width === 1280 && n === 5) await shot("healthWide");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + n + " " + width,
      );
    }
  }
  assert.deepEqual(err, []);
  console.log("More interactions passed");
} finally {
  await b.close();
}
