import { webkit, chromium, devices } from "playwright";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const code = randomBytes(16).toString("hex").toUpperCase(),
  email = code + "@example.com",
  password = "test-" + code;
const base =
  "http://127.0.0.1:8087/v1/projects/demo-trackiee/databases/(default)/documents";
assert(
  (
    await fetch(base + "/codes?documentId=" + code, {
      method: "POST",
      headers: {
        Authorization: "Bearer owner",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fields: { uid: { nullValue: null } } }),
    })
  ).ok,
);
const browser = await (
  process.argv.includes("chrome") ? chromium : webkit
).launch(process.argv.includes("chrome") ? { channel: "chrome" } : {});
let p;
try {
  async function open(create) {
    const page = await browser.newPage({
      ...devices["iPhone 13"],
      deviceScaleFactor: 1,
    });
    p = page;
    page.setDefaultTimeout(12000);
    page.on("pageerror", (e) => console.error(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 180));
    });
    await page.goto("http://127.0.0.1:5187");
    if (create) await page.click("#switch");
    await page.fill("[name=email]", email);
    await page.fill("[name=password]", password);
    await page.click("form button");
    if (create) {
      await page.fill("[name=code]", code);
      await page.click("form button");
    }
    await page.waitForSelector(".habit");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    return page;
  }
  const a = await open(true);
  console.log("Activated");
  await a.click("[data-act=tick0]");
  await a.waitForFunction(() => window.trackieeCloud.sync.status === "Synced");
  await a.click("[data-act=nav11]");
  await a.waitForFunction(
    () => !document.querySelector("#ranking").innerText.includes("Updating"),
  );
  await a.click("[data-act=joinrank]");
  await a
    .locator(".standing")
    .getByText("25 points", { exact: true })
    .waitFor();
  console.log("Ranked");
  const b = await open(false);
  assert.equal(
    await b.evaluate(
      () =>
        Object.values(
          JSON.parse(localStorage[window.trackieeCloud.sync.storage]).days,
        )[0].done.length,
    ),
    1,
  );
  console.log("Restored");
  await b.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await b.context().setOffline(true);
  await b.reload();
  await b.waitForSelector(".habit");
  await b.click("[data-act=tick1]");
  await b.context().setOffline(false);
  await b.waitForFunction(() => window.trackieeCloud.sync.status === "Synced");
  console.log("Offline and reconnect OK");
} catch (e) {
  console.error((await p?.locator("body").innerText())?.slice(0, 450));
  throw e;
} finally {
  await browser.close();
}
