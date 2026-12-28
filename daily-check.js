import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

// A throwaway context keeps all example entries out of the user's browser.
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    timezoneId: "UTC",
    reducedMotion: "no-preference",
  });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const action = (name) => page.locator('[data-act="' + name + '"]').first();
  const click = (name) => action(name).click();
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("trackiee-v1")));
  const addTask = async (text) => {
    await page.fill("#quick input", text);
    await page.press("#quick input", "Enter");
  };
  const level = async (expected, label) => {
    const settled = page.locator(".snowScene:not(.hiking)");
    await settled.waitFor();
    const value = await settled.getAttribute("data-level");
    assert.ok(
      value !== null && Math.abs(Number(value) - expected) < 1e-6,
      label + ": expected " + expected + ", found " + value,
    );
    assert.equal(await settled.locator(".walker").count(), 1);
    assert.equal(
      await settled.evaluate((el) => el.classList.contains("atPeak")),
      expected === 1,
      label + " summit",
    );
  };

  await page.clock.install({ time: new Date("2028-02-29T23:00:00Z") });
  await page.goto(pathToFileURL("Trackiee.html").href);
  await level(0, "Fresh home page");
  await click("pip");
  await level(0, "Waving to Pip never changes the day's progress");
  const habits = await page.locator('[data-act^="tick"]').count();
  assert.ok(habits > 1, "Need multiple starter habits for the rapid tap check");

  await click("tick0");
  await level(1 / habits, "First habit");
  await addTask("Pack a picnic");
  await level(1 / (habits + 1), "Adding a task recalculates the climb");
  await click("taskcheck0");
  await level(2 / (habits + 1), "Tasks and habits carry the same weight");
  await click("taskcheck0");
  await level(1 / (habits + 1), "Undo task");

  // Resolve the buttons afresh on every click to simulate input before the
  // previous animation finishes, even if the dashboard re-renders each time.
  await page.evaluate((n) => {
    const tap = (id) =>
      document.querySelector('[data-act="' + id + '"]').click();
    for (let i = 1; i < n; i++) tap("tick" + i);
    tap("tick0");
    tap("tick0");
  }, habits);
  await level(habits / (habits + 1), "All habits done, one task still open");
  await click("taskcheck0");
  await level(1, "Task reaches summit");
  await click("tick0");
  await level(habits / (habits + 1), "Undo a habit after reaching summit");
  await click("tick0");
  await level(1, "Habit reaches summit");
  await addTask("Save the remaining food");
  await level((habits + 1) / (habits + 2), "Reopen completed day");
  await click("taskdel0");
  await level(habits / (habits + 1), "Remove completed task");
  await click("taskdel0");
  await level(1, "Remove remaining open task");
  await page.reload();
  await level(1, "Saved daily summit");

  // The other mountain uses independent long-term goals.
  await click("nav2");
  await level(0, "Empty goals");
  await click("starter0");
  await page.click("dialog .primary");
  await click("goalsplus0");
  const [goal] = (await read()).goals;
  assert.ok(goal.amount > 0 && goal.amount < goal.target);
  await level(goal.amount / goal.target, "Goal progress");
  await click("nav0");
  await level(1, "Daily progress unchanged");
  await click("tick0");
  await level((habits - 1) / habits, "One habit undone");
  assert.deepEqual((await read()).goals, [goal]);

  for (const width of [320, 360, 390, 768, 820, 960, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Horizontal overflow at " + width + "px",
    );
  }
  const before = (await read()).days["2028-02-29"];
  await page.clock.fastForward("02:00:00");
  await click("nav0");
  await level(0, "Reset on the next local day");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await click("tick1");
  await level(1 / habits, "Progress with reduced motion");
  const after = await read();
  assert.deepEqual(after.days["2028-02-29"], before);
  assert.equal(after.days["2028-03-01"].done.length, 1);

  // An empty list must not divide by zero or earn a free summit.
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("trackiee-v1"));
    data.habits = [];
    data.days["2028-03-01"].done = [];
    localStorage.setItem("trackiee-v1", JSON.stringify(data));
  });
  await page.reload();
  await level(0, "No habits or tasks");
  await addTask("Only task");
  await click("taskcheck0");
  await level(1, "Tasks-only summit");
  await click("taskdel0");
  await level(0, "Delete final task");
  assert.deepEqual(errors, []);
  console.log("Daily climb checks passed.");
} finally {
  await browser.close();
}
