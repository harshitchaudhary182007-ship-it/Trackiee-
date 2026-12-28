import "./demo.css";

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
  const habits = [
    "Morning walk",
    "Drink 2L water",
    "Read 10 pages",
    "Meditate",
    "No sugar",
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
      back <= 13 ? 4 + Math.floor(rnd() * 3) : Math.floor(rnd() * 7);
    days[k] = {
      tasks:
        rnd() > 0.55
          ? [{ name: "Review the day", done: back <= 2 || rnd() > 0.3 }]
          : [],
      done: habits.slice(0, Math.min(6, doneCount)).map((h) => h.id),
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
    done: [0, 1, 2, 3],
    water: 5,
    mood: 3,
    journal: "Good climb so far. Workout after lunch, then plan tomorrow.",
    sleep: 7.5,
    steps: 8240,
    workout: "Walk",
    meals: "Oats, dal + rice, fruit",
    focus: 25,
    habits,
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
        amount: 7,
        target: 12,
        unit: "books",
        step: 1,
        art: 2,
        history: { [shiftKey(today, -60)]: 3, [shiftKey(today, -20)]: 5, [today]: 7 },
      },
      {
        name: "Save for a trip",
        amount: 6500,
        target: 10000,
        unit: "₹",
        step: 500,
        art: 4,
        history: { [shiftKey(today, -60)]: 2000, [shiftKey(today, -20)]: 4500, [today]: 6500 },
      },
      {
        name: "Run 100 km",
        amount: 62,
        target: 100,
        unit: "km",
        step: 5,
        art: 9,
        history: { [shiftKey(today, -60)]: 25, [shiftKey(today, -20)]: 48, [today]: 62 },
      },
    ],
    money: [
      { name: "Trip fund", amount: 6500, target: 10000, unit: "₹", step: 500, art: 4, history: { [today]: 6500 } },
    ],
    content: [],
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
      reviews: {},
    },
    theme: "trackiee",
    demoSeedDay: today,
  };
}

// Landing / showcase shown above the sign-in form (and mirrored on
// welcome.html). No price, no testimonials, no invented numbers — only
// features that actually exist in the app.
export function landingHTML() {
  const feature = (emoji, title, text) =>
    `<div class="landFeature"><span aria-hidden="true">${emoji}</span><div><strong>${title}</strong><small>${text}</small></div></div>`;
  return `<div class="landing">
  <div class="landHero">
    <img src="./192.png" alt="" width="72" height="72">
    <p class="landKicker">Your 2027 planner, with Pip 🐧</p>
    <h2>Tick a habit.<br>Pip climbs the mountain.</h2>
    <p class="landUsp">Missed a day? <strong>Pip waits, streak stays.</strong></p>
    <div class="landCtas">
      <a class="primary landDemoBtn" href="?demo=1">▶ Try the live demo</a>
      <a class="landSignin" href="#signin">Sign in</a>
    </div>
    <small class="landNote">Demo needs no account and saves nothing — look around freely.</small>
  </div>
  <div class="landScore" aria-hidden="true">
    <div class="landRing"><b>73<small>/100</small></b></div>
    <div><span class="dayScoreLabel">Day Score</span><strong>One number for your whole day</strong>
    <small>Habits + tasks. Hit 100 for the sunrise summit ☀</small></div>
  </div>
  <div class="landGrid">
    ${feature("👑", "Top 3 Today", "Pin the three things that actually matter.")}
    ${feature("🌧", "Rough Day mode", "Half the steps still counts. Streak frozen, not broken.")}
    ${feature("🌅", "Sunday review", "Five questions, next week's Top 3, done in minutes.")}
    ${feature("🧠", "Brain dump", "Dump everything; Trackiee sorts tasks, habits and goals.")}
    ${feature("🏔", "Goals that climb", "Every step moves Pip toward your summit.")}
    ${feature("🗓", "Your year in weeks", "Watch consistency light up, week by week.")}
  </div>
  <ol class="landHow">
    <li><strong>Tick</strong><small>Check off a habit or task</small></li>
    <li><strong>Climb</strong><small>Pip moves uphill, score rises</small></li>
    <li><strong>Summit</strong><small>100 = sunrise. Share your card 📸</small></li>
  </ol>
</div>`;
}

export const THEMES = [
  { id: "trackiee", name: "Trackiee Blue", swatch: "linear-gradient(135deg,#4cc8ff,#076bef)" },
  { id: "sunrise", name: "Sunrise", swatch: "linear-gradient(135deg,#ffb020,#ff6b6b)" },
  { id: "forest", name: "Forest", swatch: "linear-gradient(135deg,#34d399,#047857)" },
  { id: "lavender", name: "Lavender", swatch: "linear-gradient(135deg,#c4b5fd,#7c3aed)" },
  { id: "midnight", name: "Midnight", swatch: "linear-gradient(135deg,#334155,#0b1226)" },
];

export function applyTheme(id) {
  const theme = THEMES.some((t) => t.id === id) ? id : "trackiee";
  document.documentElement.dataset.theme = theme;
  return theme;
}
