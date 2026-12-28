import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync("output/pdf", { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 1280, height: 930 },
    deviceScaleFactor: 1.5,
  });
  p.setDefaultTimeout(4000);
  await p.clock.setFixedTime(new Date("2027-05-22T09:30:00"));
  await p.goto(pathToFileURL("Trackiee.html").href);
  const click = (act) =>
    p
      .locator('[data-act="' + act + '"]')
      .first()
      .click();
  await p.waitForSelector(".habit");
  await click("nav1");
  await click("goals");
  await p.fill("[name=name]", "Test deadline");
  await p.fill("[name=due]", "2027-05-25");
  await p.click("dialog .primary");
  await click("day2027-05-25");
  assert.match(await p.locator(".due").innerText(), /Test deadline/);
  await click("nav2");
  await click("goalsplus0");
  await click("history0");
  assert.match(await p.locator(".readout").innerText(), /^1 /);
  await p.selectOption("#metric", "water");
  assert.match(await p.locator(".readout").innerText(), /glasses/);
  await p.evaluate(() => {
    const v = JSON.parse(localStorage.getItem("trackiee-v1"));
    v.name = "Mia";
    v.motion = false;
    v.sound = false;
    const k = (n) => "2027-05-" + String(n).padStart(2, "0");
    v.days = {};
    const progress = [
      1, 2, 2, 3, 2, 3, 4, 3, 2, 1, 2, 3, 2, 4, 3, 2, 3, 4, 4, 2, 4, 3,
    ];
    progress.forEach(
      (n, j) =>
        (v.days[k(j + 1)] = {
          tasks: j % 3 === 1 ? [{ name: "Plan the weekend" }] : [],
          done: [0, 1, 2, 3].slice(0, n),
          water: 5,
          focus: j % 2 ? 25 : 50,
          mood: 3,
        }),
    );
    v.days[k(22)].tasks = [
      { name: "Pick up library books", done: true },
      { name: "Book a pottery class" },
    ];
    v.goals = ["Read 12 books", "Run 100 km", "Finish my sketchbook"].map(
      (name, j) => ({
        name,
        target: [12, 100, 40][j],
        unit: ["books", "km", "pages"][j],
        step: 1,
        due: k([25, 30, 22][j]),
        amount: [8, 74, 21][j],
        history: Object.fromEntries(
          progress.map((n, i) => [
            k(i + 1),
            Math.floor(((i + 1) / 22) * [8, 74, 21][j]),
          ]),
        ),
      }),
    );
    localStorage.setItem("trackiee-v1", JSON.stringify(v));
  });
  await p.reload();
  const shot = async (name) =>
    p.screenshot({ path: "tmp/pdfs/" + name + ".png" });
  await shot("home");
  await click("nav1");
  await shot("calendar");
  await p.pdf({
    path: "tmp/pdfs/report.pdf",
    preferCSSPageSize: true,
    printBackground: true,
  });
  await p.selectOption("#metric", "g1");
  await shot("goals");
  await click("nav4");
  await shot("more");
  await p.setViewportSize({ width: 390, height: 844 });
  await click("nav0");
  await shot("phoneDemo");
  await click("nav1");
  await p.locator(".trend").scrollIntoViewIfNeeded();
  await shot("phoneGraph");
  for (const w of [320, 390, 768, 821, 1024]) {
    await p.setViewportSize({ width: w, height: 820 });
    for (const id of [1, 4, 2]) {
      await click("nav" + id);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Overflow " + id + " " + w,
      );
    }
  }
  console.log("Calendar, graph and responsive tests passed");
} finally {
  await b.close();
}
