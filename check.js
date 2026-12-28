import { chromium } from "playwright";
import { preview } from "vite";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync("tmp/pdfs", { recursive: true });
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(8500);
  p.on("pageerror", (err) => console.log(err));
  const click = (a) =>
    p
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector(".habit");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.screenshot({ path: "tmp/pdfs/desktop.png", fullPage: true });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "tmp/pdfs/phone.png", fullPage: true });
  await click("tick0");
  await click("water3");
  await click("mood4");
  await p.fill("#journal", "Journal entry");
  await p.fill("#quick input", "Hello");
  await p.press("#quick input", "Enter");
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector(".habit");
  assert.equal(await p.locator(".done").count(), 1);
  assert.equal(await p.locator("#journal").inputValue(), "Journal entry");
  assert.equal(await p.locator(".full").count(), 3);
  assert.equal(await p.locator(".selected").innerText(), "Great");
  await click("nav1");
  await click("task0");
  await p.fill("dialog input", "Edited");
  await p.click("dialog .primary");
  await click("open");
  assert.equal(await p.locator(".row button").nth(1).innerText(), "Edited");
  await click("nav2");
  await click("goals");
  await p.fill("dialog input[name=name]", "Run");
  await p.click("dialog .primary");
  await click("goalsplus0");
  assert.equal(await p.locator("h1").last().innerText(), "1%");
  for (let n = 0; n <= 10; n++) {
    if (n > 4 && n < 10) await click("nav4");
    await click("nav" + n);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + n,
    );
  }
  await p.context().setOffline(false);
  await p.goto(pathToFileURL("Trackiee.html").href);
  await p.waitForSelector(".habit");
  assert(
    (
      await p
        .locator(".art")
        .first()
        .evaluate((e) => getComputedStyle(e).backgroundImage.slice(0, 30))
    ).includes("data:image"),
  );
  await p.fill('#journal','Journal entry');
  await p.evaluate(() => {
    window.oscillators = 0;
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      window.oscillators++;
      return original.call(this);
    };
  });
  await click("tick1");
  assert.equal(await p.evaluate(() => window.oscillators), 2);
  await click("sound");
  await click("water8");
  assert.equal(await p.evaluate(() => window.oscillators), 2);
  assert.equal(await p.locator(".earned").count(), 2);
  await click("edit");
  await click("habit0");
  assert.equal(await p.locator(".picker label").count(), 12);
  await p.locator(".picker label").nth(8).click();
  await p.click("dialog .primary");
  await click("edit");
  await click("duration");
  await p.fill("dialog input", "1");
  await p.click("dialog .primary");
  await click("play");
  await p.reload();
  await p.waitForSelector(".running");
  await click("play");
  assert.equal(await p.locator(".running").count(), 0);
  await click("play");
  await p.evaluate(() => {
    const old = Date.now();
    Date.now = () => old + 62000;
  });
  await p.waitForSelector(".earned:nth-child(4)");
  await p.reload();
  assert.equal(await p.locator(".stats strong").last().innerText(), "1");
  assert.equal(
    await p.locator('[data-act="sound"]').getAttribute("aria-label"),
    "Enable sounds",
  );
  assert.equal(
    await p
      .locator(".habit .art")
      .first()
      .evaluate((el) => el.style.backgroundPosition),
    "0% 100%",
  );
  await p.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("trackiee-v1"));
    delete data.focus;
    delete data.sound;
    delete data.motion;
    localStorage.setItem("trackiee-v1", JSON.stringify(data));
  });
  await p.reload();
  assert.equal(await p.locator("#journal").inputValue(), "Journal entry");
  await click("nav10");
  await p.click('[data-pref="motion"]');
  await click("nav0");
  assert(await p.locator("body.still").count());
  for (const width of [320, 360, 768, 821, 1024]) {
    await p.setViewportSize({ width, height: 800 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Overflow " + width,
    );
  }

  console.log("Checks passed");
} finally {
  await browser.close();
  await server.close();
}


