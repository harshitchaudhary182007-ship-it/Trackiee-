import "./demo.css";
import "./glass.css"; // Round 3 glass experiment — remove this line + glass.css to strip it.
import "./appearance.css"; // Round 4 font/themes — after glass so themes win; independent of it.
import "./scene.css"; // Round 5 living hero scene — independent of glass too.
import "./bento.css"; // Round 8 bento dashboard — theme vars only, glass-independent.
import { themeButtonHTML } from "./appearance.js";
import { sceneFxHTML } from "./scene.js";
export { THEMES, applyTheme } from "./appearance.js";

// Round 2: showable demo + landing showcase + themes.
//
// Safety contract for the demo:
// - It runs only when the URL carries ?demo=1 (or the gate sets
//   window.trackieeDemo before importing main.js).
// - All demo state lives under its own localStorage key (DEMO_KEY) and is
//   re-seeded fresh each day, so it can never read, overwrite, or corrupt a
//   real account's saved planner (which lives under a different key).
// - The demo never sets window.trackieeCloud, so there is no cloud sync, no
//   member session, no leaderboard identity, and no way to reach purchase
//   activation from inside it. Exiting just navigates back to the normal
//   sign-in / app URL.

export const DEMO_KEY = "trackiee-demo-v1";

export const isDemoURL = () => {
  try {
    const v = new URLSearchParams(location.search).get("demo");
    return v === "1" || v === "true";
  } catch {
    return false;
  }
};

const keyOf = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const shiftKey = (k, n) => {
  const d = new Date(k + "T12:00:00");
  d.setDate(d.getDate() + n);
  return keyOf(d);
};

// A lively, realistic planner so the first demo screen looks like the reels:
// Day Score in the 70s, Top 3 pinned, a two-week streak, water/mood logged,
// goals mid-climb and a year of history for the dots/weeks views.
export function seedDemoDb() {
  const today = keyOf(new Date());
  // Round 8: 10 habits so the bento tile grid reads 5x2 like the reel.
  const habits = [
    "Morning walk",
    "Drink 2L water",
    "Read 10 pages",
    "Meditate",
    "No sugar",
    "Stretch",
    "Journal",
    "No phone AM",
    "Tidy desk",
    "Plan tomorrow",
  ].map((name, id) => ({ name, id, art: id }));
  const days = {};
  // Deterministic pseudo-random history for the past ~5 months.
  let seed = 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let back = 150; back >= 1; back--) {
    const k = shiftKey(today, -back);
    // Keep the last two weeks solid so the streak reads well; older days vary.
    const doneCount =
      back <= 13 ? 7 + Math.floor(rnd() * 3) : Math.floor(rnd() * 11);
    days[k] = {
      tasks:
        rnd() > 0.55
          ? [{ name: "Review the day", done: back <= 2 || rnd() > 0.3 }]
          : [],
      done: habits.slice(0, Math.min(10, doneCount)).map((h) => h.id),
      water: 3 + Math.floor(rnd() * 6),
      mood: 1 + Math.floor(rnd() * 4),
      focus: rnd() > 0.5 ? 25 : 0,
      sleep: 6.5 + Math.floor(rnd() * 4) * 0.5,
      steps: 4000 + Math.floor(rnd() * 7000),
      habits,
    };
  }
  const tasks = [
    { id: "demo-t1", name: "Finish the project report", done: true },
    { id: "demo-t2", name: "Call Mom", done: true },
    { id: "demo-t3", name: "30-minute workout", done: false },
    { id: "demo-t4", name: "Buy groceries", done: true },
    { id: "demo-t5", name: "Reply to emails", done: true },
  ];
  days[today] = {
    tasks,
    done: [0, 1, 2, 3, 4, 5, 6],
    water: 6,
    mood: 3,
    journal: "Good climb so far. Workout after lunch, then plan tomorrow.",
    sleep: 7.5,
    steps: 8240,
    workout: "Walk",
    meals: "Oats, dal + rice, fruit",
    focus: 25,
    habits,
  };
  // Round 7: future plans so the calendar looks alive when shown —
  // tasks spread over the next two weeks, goal deadlines below.
  const futurePlans = {
    1: ["Plan the week", "Gym — legs day"],
    2: ["Dentist appointment"],
    3: ["Finish chapter 8", "Call the bank"],
    5: ["Team lunch"],
    6: ["Run 8 km"],
    8: ["Book trip tickets"],
    10: ["Review savings goal"],
    12: ["Meditation streak check"],
    14: ["Monthly budget review"],
  };
  for (const [ahead, names] of Object.entries(futurePlans)) {
    days[shiftKey(today, +ahead)] = {
      tasks: names.map((name) => ({ name, done: false })),
      done: [],
      water: 0,
      habits,
    };
  }
  const sundayKey = (back) => {
    const d = new Date(shiftKey(today, -back) + "T12:00:00");
    return shiftKey(shiftKey(today, -back), -d.getDay());
  };
  const year = today.slice(0, 4);
  return {
    name: "Friend",
    words: { [year]: "Climb" },
    habits,
    days,
    goals: [
      {
        name: "Read 12 books",
        due: shiftKey(today, 18),
        amount: 7,
        target: 12,
        unit: "books",
        step: 1,
        art: 2,
        history: { [shiftKey(today, -60)]: 3, [shiftKey(today, -20)]: 5, [today]: 7 },
      },
      {
        name: "Save for a trip",
        due: shiftKey(today, 45),
        amount: 6500,
        target: 10000,
        unit: "₹",
        step: 500,
        art: 4,
        history: { [shiftKey(today, -60)]: 2000, [shiftKey(today, -20)]: 4500, [today]: 6500 },
      },
      {
        name: "Run 100 km",
        due: shiftKey(today, 9),
        amount: 62,
        target: 100,
        unit: "km",
        step: 5,
        art: 9,
        history: { [shiftKey(today, -60)]: 25, [shiftKey(today, -20)]: 48, [today]: 62 },
      },
      {
        name: "Meditate 30 days",
        due: shiftKey(today, 12),
        amount: 18,
        target: 30,
        unit: "days",
        step: 1,
        art: 7,
        history: { [shiftKey(today, -12)]: 6, [today]: 18 },
      },
    ],
    money: [
      { name: "Trip fund", amount: 6500, target: 10000, unit: "₹", step: 500, art: 4, history: { [today]: 6500 } },
    ],
    content: [
      { name: "Post Trackiee reel", due: shiftKey(today, 6), done: false },
    ],
    months: {},
    photos: [],
    notes: [
      { name: "Small steps daily", art: 7 },
      { name: "Pip waits, streak stays", art: 0 },
    ],
    planner: {
      top3: { [today]: ["demo-t1", "demo-t2", "demo-t3"] },
      rough: {},
      freeze: [shiftKey(today, -21)],
      carried: {},
      reviews: {
        [sundayKey(7)]: {
          answers: ["Kept the morning walks going", "Sleep was patchy", "", "", ""],
          nextTop3: ["Finish the report", "Run 8 km", "Read daily"],
        },
        [sundayKey(14)]: {
          answers: ["Best week this month", "", "", "", ""],
          nextTop3: ["Save ₹2,000", "Meditate daily", ""],
        },
      },
    },
    theme: "trackiee",
    appearance: { mode: "auto", bg: "mountain", scene: "auto" },
    demoSeedDay: today,
  };
}

// Landing / showcase shown above the sign-in form (and mirrored on
// welcome.html). No price, no testimonials, no invented numbers — only
// features that actually exist in the app.
export function landingHTML() {
  const weekDots = Array.from({ length: 28 }, (_, n) =>
    `<i class="${n % 7 === 6 ? "off" : n % 5 === 3 ? "mid" : "on"}"></i>`,
  ).join("");
  const feature = (cls, emoji, title, text, visual) =>
    `<div class="landFeature ${cls}"><div class="landFeatHead"><span aria-hidden="true">${emoji}</span><div><strong>${title}</strong><small>${text}</small></div></div><div class="landVisual" aria-hidden="true">${visual}</div></div>`;
  return `<div class="landing">
  <div class="landHero">
    ${themeButtonHTML("landAppear")}
    <div class="landCopy">
      <div class="landBrand"><img src="./192.png" alt="" width="46" height="46"><p class="landKicker">Your 2027 planner, with Pip 🐧</p></div>
      <h2>Tick a habit.<br><span class="landGrad">Pip climbs</span><br>the mountain.</h2>
      <p class="landUsp">Missed a day? <strong>Pip waits, streak stays.</strong></p>
      <div class="landCtas">
        <a class="primary landDemoBtn" href="?demo=1">▶ Try the live demo</a>
        <a class="landSignin" href="#signin">Sign in</a>
      </div>
      <small class="landNote">Demo needs no account and saves nothing — look around freely.</small>
      <div class="landChips" aria-hidden="true"><span>🏔 Day Score /100</span><span>👑 Top 3</span><span>🌧 Rough Day mode</span></div>
    </div>
    <div class="landStage" aria-hidden="true">
      <div class="landPhone">
        <div class="landPhoneBar"><b>Trackiee</b><span>🔥 15</span></div>
        <div class="landPhoneScore">
          <div class="landRing"><b>73<small>/100</small></b></div>
          <div><span class="dayScoreLabel">Day Score</span><strong>Pip's daily climb</strong><small>7/10 habits · 4/5 tasks</small></div>
        </div>
        <div class="landPhoneTop3">
          <small>👑 TOP 3 TODAY</small>
          <p class="done"><i>✓</i>Finish the report</p>
          <p class="done"><i>✓</i>Call Mom</p>
          <p><i></i>30-minute workout</p>
        </div>
        <div class="landPhoneWeek"><i class="on">✓</i><i class="on">✓</i><i class="on">✓</i><i class="on">✓</i><i class="on">✓</i><i class="on">✓</i><i class="today">✓</i></div>
        <div class="landTrail">${sceneFxHTML}<span class="landPip">🐧</span><span class="landFlag">⚑</span></div>
      </div>
      <div class="landFloat landFloatA">🔥 <b>15 day streak</b></div>
      <div class="landFloat landFloatB">❄ Rough day?<br><b>Streak frozen, not broken</b></div>
    </div>
  </div>
  <div class="landBento">
    ${feature("landWide", "👑", "Top 3 Today", "Pin the three things that actually matter — the rest can wait.", `<div class="lvRows"><p class="done"><i>✓</i>Finish the report</p><p class="done"><i>✓</i>Call Mom</p><p><i></i>30-minute workout</p></div>`)}
    ${feature("", "🌧", "Rough Day mode", "Half the steps still counts. Streak frozen, not broken.", `<div class="lvFreeze"><span>🔥 15</span><b>❄ frozen</b><span>🔥 16</span></div>`)}
    ${feature("", "🌅", "Sunday review", "Five questions, next week's Top 3, done in minutes.", `<div class="lvDots"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="mid"></i><i class="sun">☀</i></div>`)}
    ${feature("", "🧠", "Brain dump", "Dump everything; Trackiee sorts tasks, habits and goals.", `<div class="lvDump"><span>gym daily</span><span>goal: read 12</span><span>buy milk</span></div>`)}
    ${feature("", "🏔", "Goals that climb", "Every step moves Pip toward your summit.", `<div class="lvGoal"><div><b></b><span>🐧</span></div><small>7 / 12 books</small></div>`)}
    ${feature("landWide", "🗓", "Your year in weeks", "Watch consistency light up, week by week — one glance, whole year.", `<div class="lvYear">${weekDots}</div>`)}
  </div>
  <ol class="landHow">
    <li><strong>Tick</strong><small>Check off a habit or task</small></li>
    <li><strong>Climb</strong><small>Pip moves uphill, score rises</small></li>
    <li><strong>Summit</strong><small>100 = sunrise. Share your card 📸</small></li>
  </ol>
  <div class="landFinal">
    <div><strong>See your climb before you commit.</strong><small>Open the demo, tick a few things, watch Pip move.</small></div>
    <a class="primary landDemoBtn" href="?demo=1">▶ Try the live demo</a>
  </div>
</div>`;
}

// THEMES + applyTheme now live in appearance.js (round 4) and are
// re-exported at the top of this file for existing importers.
