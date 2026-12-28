import "./today.css";
import { ranking } from "./ranking.js";
import {
  climbScene,
  elevation,
  percent,
  placeClimber,
  stopClimb,
  travel,
  wave,
} from "./climb.js";
import { yearView, yearAction } from "./year.js";
import {
  ensurePlanner,
  isRough,
  isFrozen,
  roughTarget,
  plannerSections,
  reviewSection,
  yearWeeks,
  plannerAction,
  plannerSubmit,
  plannerInput,
} from "./planner.js";
import { DEMO_KEY, isDemoURL, seedDemoDb, landingHTML } from "./demo.js";
import { calendarView } from "./calendar.js";
import { xpStats, waterCard, sleepCard, growthCard, rhythmCard, roomsCard, bodyRow } from "./bento.js";
import {
  THEMES,
  MODES,
  BACKGROUNDS,
  normalizeAppearance,
  applyAppearance,
  readMirror,
  registerAppearance,
  themeButtonHTML,
} from "./appearance.js";
import { vessel } from "./vessel.js";
import { sticker, picker, pop, burst } from "./feedback.js";
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Award,
  Sun,
  CalendarDays,
  Target,
  Grid3x3,
  Ellipsis,
  Settings,
  Flame,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  Smile,
  NotebookPen,
  ListChecks,
  HeartPulse,
  PiggyBank,
  Images,
  Clapperboard,
  RefreshCw,
  X,
  Pencil,
  Droplet,
  Minus,
  Sparkles,
  Trash2,
  ChartNoAxesColumn,
  CalendarCheck,
  Mountain,
  ArrowUpRight,
} from "lucide";
const icons = {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Award,
  Sun,
  CalendarDays,
  Target,
  Grid3x3,
  Ellipsis,
  Settings,
  Flame,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  Smile,
  NotebookPen,
  ListChecks,
  HeartPulse,
  PiggyBank,
  Images,
  Clapperboard,
  RefreshCw,
  X,
  Pencil,
  Droplet,
  Minus,
  Sparkles,
  Trash2,
  ChartNoAxesColumn,
  CalendarCheck,
  Mountain,
  ArrowUpRight,
};
const i = (name, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${icons[
    name
  ]
    .map(
      ([tag, attrs]) =>
        "<" +
        tag +
        " " +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ") +
        "/>",
    )
    .join("")}</svg>`;
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  modal = $("dialog");
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (act, label, cls = "", title = "") =>
  `<button type="button" data-act="${act}" class="${cls}" ${title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : ""}>${label}</button>`;
const tool = (act, icon, title, cls = "round") => btn(act, i(icon), cls, title);
const key = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const date = (k) => new Date(k + "T12:00:00");
const shift = (k, n) => {
  let d = date(k);
  d.setDate(d.getDate() + n);
  return key(d);
};
const fmt = (k, opt = { weekday: "long", month: "long", day: "numeric" }) =>
  date(k).toLocaleDateString("en-US", opt);
const now = () => key(new Date());
let today = now(),
  day = today,
  page = 0,
  filter = 0,
  editing = false,
  calView = "month"; // Round 7 calendar: month | week | day
const init = {
  name: "",
  words: {},
  habits: ["Morning walk", "Drink 2L water", "Read 10 pages", "Meditate"].map(
    (name, id) => ({ name, id, art: id }),
  ),
  days: {},
  goals: [],
  money: [],
  content: [],
  months: {},
  photos: [],
  planner: { top3: {}, rough: {}, freeze: [], carried: {}, reviews: {} },
};
// Demo mode (?demo=1): fully isolated. Separate storage key, fresh seed
// each day, no cloud object (so no sync / member / purchase access), and
// a stub leaderboard so demo ticks never touch a real rank identity.
const demo = isDemoURL() || window.trackieeDemo === true;
const cloud = demo ? undefined : window.trackieeCloud;
const storage = demo ? DEMO_KEY : (cloud?.sync.storage ?? "trackiee-v1");
let db = init;
try {
  db = JSON.parse(localStorage.getItem(storage)) || init;
} catch {}
if (demo && db.demoSeedDay !== now()) {
  db = seedDemoDb();
  try {
    localStorage.setItem(storage, JSON.stringify(db));
  } catch {}
}
ensurePlanner(db);
// Round 4 appearance: db.theme (existing) + db.appearance {mode,bg}.
// Real app adopts the landing mirror once; demo never reads/writes it,
// so playing with themes in the demo cannot touch real preferences.
if (!demo && !db.appearance) {
  const mirror = readMirror();
  if (mirror) {
    db.theme = mirror.theme;
    db.appearance = {
      mode: mirror.mode,
      bg: mirror.bg,
      scene: mirror.scene,
      scrub: mirror.scrub,
    };
  }
}
const appearanceState = () =>
  normalizeAppearance({
    theme: db.theme,
    mode: db.appearance?.mode,
    bg: db.appearance?.bg,
    scene: db.appearance?.scene,
    scrub: db.appearance?.scrub,
  });
function setAppearance(next) {
  const s = normalizeAppearance(next);
  db.theme = s.theme;
  db.appearance = { mode: s.mode, bg: s.bg, scene: s.scene, scrub: s.scrub };
  applyAppearance(s, { mirror: !demo });
  save();
}
registerAppearance({
  get: appearanceState,
  set: setAppearance,
  onClose: () => {
    if (page === 10) render(); // keep Settings picker in sync
  },
});
applyAppearance(appearanceState(), { mirror: !demo });
if (db.goals.some((g) => !g.history)) {
  for (const g of db.goals) if (!g.history) logGoal(g);
  try {
    localStorage.setItem(storage, JSON.stringify(db));
  } catch {}
}
const ranks = demo
  ? {
      changed() {},
      sync() {},
      action: () => false,
      view: () =>
        panel(
          i("Award") + "Global leaderboard",
          "<p>The leaderboard is for Trackiee members. In the demo you can climb freely — nothing here is saved or shared.</p>" +
            btn("demoget", "Get Trackiee", "primary"),
          "",
          "rankPanel",
        ),
    }
  : ranking({ btn, panel, i, today: now, storage, initial: init });
let timer;
function toast(message) {
  const el = $("output");
  el.hidden = false;
  el.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 3000);
}
function save() {
  try {
    const stored = JSON.parse(localStorage.getItem(storage));
    const current = now();
    // Another tab may have saved a newer record before midnight.
    for (const [k, r] of Object.entries(stored?.days || {})) {
      if (k < current) db.days[k] = r;
    }
    for (const [k, r] of Object.entries(db.days)) {
      if (k >= current || !r.habits) r.habits = db.habits;
    }
    localStorage.setItem(storage, JSON.stringify(db));
    cloud?.sync.changed();
    ranks.changed();
    return true;
  } catch {
    toast("Storage unavailable or full. Changes could not be saved.");
    return false;
  }
}
const locked = () => day < now();
const emptyDay = () => ({ tasks: [], done: [], water: 0 });
const record = () =>
  locked() ? db.days[day] || emptyDay() : (db.days[day] ??= emptyDay());
const dailyAction =
  /^(tick|edit$|habit|task|water|sip|mood|sleep|steps|work|pl(pin|unpin|topcheck|rough|forgive|carry|nextadd))/;
const dailyFields =
  "#quick input,#quick button,#journal,#sleepRange,#mealadd input,#mealadd button,[form=health],#health input,#health textarea,#health button,#top3add input,#top3add button,#braindump textarea,#braindump button,#review textarea,#review input,#review button,#calquick,#calquick input,#calquick button";
function rollover() {
  const current = now();
  if (current === today) return false;
  if (modal.open && modal.dataset.daily === "true") modal.close();
  editing = false;
  today = current;
  render();
  ranks.changed();
  return true;
}
function guardDaily(event) {
  const target = event.target;
  const daily =
    target.matches(dailyFields + ",#quick,#health") ||
    (target.closest("dialog[data-daily=true]") &&
      !target.closest("[data-act=close]")) ||
    dailyAction.test(target.closest("[data-act]")?.dataset.act || "");
  const changed = rollover();
  if (daily && (locked() || changed)) {
    event.preventDefault();
    event.stopImmediatePropagation();
    toast("This day is closed. Open Today to log new progress.");
  }
}
for (const type of ["click", "input", "change", "submit", "beforeinput"])
  document.addEventListener(type, guardDaily, true);
modal.addEventListener("close", () => delete modal.dataset.daily);

const year = () => +day.slice(0, 4);
const menus = [
  "Today",
  "Calendar",
  "Goals",
  "Year in dots",
  "More",
  "Health",
  "Finances",
  "Content",
  "Vision board",
  "Monthly reset",
  "Settings",
  "Leaderboard",
];
const symbols = [
  "Sun",
  "CalendarDays",
  "Target",
  "Grid3x3",
  "Ellipsis",
  "HeartPulse",
  "PiggyBank",
  "Clapperboard",
  "Images",
  "RefreshCw",
  "Settings",
  "Award",
];
const moods = ["Awful", "Bad", "Okay", "Good", "Great"];
const shades = ["#d6eaff", "#abd4ff", "#70b5ff", "#2885ff", "#0745ae"];
function streak(id) {
  let n = 0,
    k = day;
  const hit = () =>
    id === undefined ? db.days[k]?.done.length : db.days[k]?.done.includes(id);
  if (!hit() && k === today) k = shift(k, -1);
  // Frozen (Rough Day / forgiven) dates bridge the streak without adding
  // to it: Pip waits, streak stays.
  while (hit() || isFrozen(db, k)) {
    if (hit()) n++;
    k = shift(k, -1);
  }
  return n;
}
// A check-in is one step, independent of the habit-only score and long-term goals.
function dailyProgress() {
  const r = record();
  const habits = locked() ? r.habits || [] : db.habits;
  const habitsDone = habits.filter((h) => r.done.includes(h.id)).length;
  const tasksDone = r.tasks.filter((t) => t.done).length;
  const tasks = r.tasks.length;
  const total = habits.length + tasks,
    done = habitsDone + tasksDone;
  const rough = isRough(db, day);
  const target = rough && total ? roughTarget(total) : total;
  return {
    habits,
    habitsDone,
    tasks,
    tasksDone,
    total,
    done,
    rough,
    target,
    level: total ? Math.min(1, done / target) : 0,
  };
}
function todayHeader(heading, word, dateLine) {
  const { habits, habitsDone, tasks, tasksDone, total, done, level, rough, target } =
      dailyProgress(),
    pct = percent(level),
    summit = total > 0 && level === 1,
    xp = xpStats(db);
  const shortcuts = [
    btn(
      "nav3",
      i("Flame", 16) + streak() + " day streak",
      "chip",
      "View year in dots",
    ),
    btn(
      "nav10",
      i("Sparkles", 16) + esc(word),
      "chip yearWord",
      "Edit word for " + year(),
    ),
    btn("badges", i("Award", 16) + "Badges", "chip"),
    btn(
      "nav11",
      i("ChartNoAxesColumn", 16) + "Ranks",
      "chip",
      "Global leaderboard",
    ),
  ].join("");
  return `<section class="homeTop">
 <div class="homeInner wrap">
 <div class="homeCopy">
 <div class="line">${dateLine}</div>
 <h1>${heading}</h1>
 <div class="homeChips">${shortcuts}</div>
 <div class="heroBento">
   <div class="heroProgressRow"><span>${habitsDone} of ${habits.length} habits</span><div class="bBar" role="progressbar" aria-valuenow="${habits.length ? Math.round((habitsDone / habits.length) * 100) : 0}" aria-valuemin="0" aria-valuemax="100" aria-label="Habits progress ${habits.length ? Math.round((habitsDone / habits.length) * 100) : 0} percent"><b style="--p:${habits.length ? (habitsDone / habits.length) * 100 : 0}%"></b></div><span>${habits.length ? Math.round((habitsDone / habits.length) * 100) : 0}%</span></div>
   <div class="heroMarkers" aria-hidden="true">${habits.map((h) => `<i class="${record().done.includes(h.id) ? "on" : ""}">★</i>`).join("")}</div>
   <div class="heroPills"><span class="heroPill">✨ +${done} small win${done === 1 ? "" : "s"} today</span><span class="heroPill level">🏔 Level ${xp.level} · ${xp.xp.toLocaleString()} XP</span></div>
 </div>
 <div class="climbReadout ${summit ? "dailySummit sunrise" : ""}" aria-label="Day Score">
 <div class="todayRing" style="--level:${level * 100}%" aria-live="polite" aria-label="Day Score ${pct} out of 100, ${done} of ${total} daily steps complete"><b><span>${pct}</span><small>/100</small></b></div>
 <div><span class="dayScoreLabel">Day Score</span><strong>${summit ? "☀ Sunrise summit!" : rough ? "Rough Day climb 🌧" : "Pip’s daily climb"}</strong><div class="countLinks">
 ${!habits.length && !locked() ? btn("habit", i("Plus", 14) + "Add habit", "instantTask") : btn("findhabits", habitsDone + "/" + habits.length + " habits", "", "Jump to habits")}<span>·</span>
 ${!tasks && !locked() ? btn("task", i("Plus", 14) + "Add task", "instantTask") : btn("findtasks", tasksDone + "/" + tasks + " tasks", "", "Jump to tasks")}
 ${rough && total ? `<span>· ${target} steps = summit today</span>` : ""}
 </div></div>
 ${btn("preview", i("Play", 16) + "<span>Preview climb</span>", "playClimb", "Preview daily climb")}
 ${btn("plshare", "📸", "playClimb plShareBtn", "Share progress card")}
 </div>
 </div></div>
 <div class="panorama">${climbScene(true)}</div>
 </section>`;
}
let speechTimer;
function dailyInteraction(a) {
  const scene = $(".lakeScene");
  if (!scene) return false;
  if (a === "pip") {
    const { total, done } = dailyProgress(),
      left = total - done;
    wave(scene, db.sound !== false, !!total && !left);
    const bubble = scene.querySelector(".pipMessage");
    bubble.textContent = !total
      ? "Add a habit or task!"
      : !left
        ? "We made it!"
        : left === 1
          ? "One last step!"
          : left + " steps to go!";
    clearTimeout(speechTimer);
    speechTimer = setTimeout(() => (bubble.textContent = ""), 2400);
    return true;
  }
  if (a === "preview") {
    if (scene.classList.contains("previewing")) render();
    else {
      travel({ from: 0, to: dailyProgress().level, db, preview: true });
      $(".playClimb").setAttribute("aria-label", "Stop preview");
    }
    return true;
  }
  if (a === "findhabits" || a === "findtasks") {
    const dest = $(a === "findhabits" ? ".habits" : ".todaysTasks");
    dest.scrollIntoView({
      block: "center",
      behavior:
        db.motion === false ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
    });
    dest.tabIndex = -1;
    dest.focus({ preventScroll: true });
    dest.classList.remove("cue");
    void dest.offsetWidth;
    dest.classList.add("cue");
    return true;
  }
  return false;
}

function render(step = false) {
  const prevScene = step === true ? $(".lakeScene") : null;
  const start =
    prevScene && !prevScene.classList.contains("previewing")
      ? Number(prevScene.dataset.level)
      : null;
  // Remember the Day Score ring position so the new ring can sweep
  // from it instead of jumping (round 3 smooth motion).
  const prevRing = step === true ? $(".todayRing") : null;
  const prevLevel = prevRing
    ? parseFloat(prevRing.style.getPropertyValue("--level"))
    : null;
  document.body.classList.toggle("onToday", page === 0);
  stopClimb();
  document.body.classList.toggle("onGoals", page === 2);
  document.body.classList.toggle("still", db.motion === false);
  // Appearance first: it resolves the displayed scene phase (clock
  // or preview), so the greeting always matches what is on screen.
  applyAppearance(appearanceState());
  const phase = document.documentElement.dataset.phase || "morning",
    sceneHour = parseFloat(document.documentElement.dataset.sceneHour || "10"),
    greetWord =
      phase === "dawn" || phase === "morning"
        ? "morning"
        : phase === "afternoon"
          ? "afternoon"
          : phase === "sunset"
            ? "evening"
            : sceneHour >= 21 || sceneHour < 5
              ? "night"
              : "evening",
    name = db.name ? ", " + esc(db.name) : "";
  const heading = page
    ? menus[page]
    : day === today
      ? "Good " + greetWord + name
      : fmt(day, { weekday: "long" }) + "'s plan";
  const word = db.words[year()] || "Growth";
  const dateLine = `${btn("nav1", i("CalendarDays", 17) + fmt(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" }), "date")}${day !== today ? btn("now", "Today", "chip") : ""}`;
  document.body.classList.toggle("demoMode", demo);
  const demoBanner = demo
    ? `<div class="demoBanner"><span class="demoTag">DEMO</span><span>You're exploring Trackiee — tap around, tick things. Nothing is saved to an account.</span>${btn("demoget", "Get Trackiee", "demoGet")}${btn("demoexit", "Exit demo")}</div>`
    : "";
  app.innerHTML = `${demoBanner}<header><div class="wrap bar">${btn("nav0", '<img src="./192.png" alt="">Trackiee', "brand")}
<nav>${menus
    .slice(0, 5)
    .map((m, n) =>
      btn(
        "nav" + n,
        i(symbols[n]) + "<span>" + m + "</span>",
        (page >= 4 ? 4 : page) === n ? "active" : "",
      ),
    )
    .join("")}</nav>
<div class="profile">${themeButtonHTML()}${soundButton()}${tool("nav10", "Settings", "Settings", "gear")}${btn("nav10", db.avatar == null ? esc(Array.from(db.name || "T")[0].toUpperCase()) : sticker(db.avatar), "avatar", "Your profile")}</div></div></header>
<main class="wrap ${page ? "inside" : "home"}">${
    page
      ? `<section class="hero"><div class="line">${dateLine}</div>
<h1>${heading}</h1>
<div class="line">${btn("nav3", i("Flame", 18) + streak() + " day streak", "chip", "View year in dots")}${btn("nav10", i("Sparkles", 17) + esc(word), "chip", "Edit word for " + year())}</div></section>`
      : todayHeader(heading, word, dateLine)
  }
<div class="body">${[dashboard, calendar, targets, dots, more, health, finances, content, board, reset, settings, ranks.view][page]()}</div></main>`;
  if (locked() && [0, 1, 5].includes(page)) {
    $(".body").insertAdjacentHTML(
      "afterbegin",
      '<div class="dayLock">Day closed at midnight · Read only ' +
        btn("now", "Go to today", "link") +
        "</div>",
    );
    for (const el of app.querySelectorAll(dailyFields + ",[data-act]")) {
      if (el.matches(dailyFields) || dailyAction.test(el.dataset.act))
        el.disabled = true;
    }
  }
  if (page === 2) placeClimber(elevation(db.goals));
  if (!page) {
    const to = dailyProgress().level;
    if (start !== null && start !== to)
      travel({ from: start, to, db, dailyStep: true });
    else placeClimber(to);
    const ring = $(".todayRing");
    if (
      ring &&
      prevLevel !== null &&
      Number.isFinite(prevLevel) &&
      Math.abs(prevLevel - to * 100) > 0.01 &&
      db.motion !== false &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      ring.style.setProperty("--level", prevLevel + "%");
      void ring.offsetWidth;
      requestAnimationFrame(() =>
        ring.style.setProperty("--level", to * 100 + "%"),
      );
    }
  }
}
function panel(title, body, action = "", cls = "") {
  return `<section class="panel ${cls}"><div class="head"><h2>${title}</h2>${action}</div>${body}</section>`;
}
function plannerCtx() {
  return {
    db,
    day,
    today,
    record,
    esc,
    btn,
    i,
    sticker,
    shift,
    date,
    key,
    fmt,
    locked,
    streak,
    dailyProgress,
    save,
    toast,
    render: (step) => render(step),
    openDay: (k) => {
      day = k;
      page = 0;
      filter = 0;
      editing = false;
      window.scrollTo(0, 0);
      render();
    },
    goReview: () => {
      page = 0;
      day = today;
      render();
      document
        .querySelector("#sundayReview")
        ?.scrollIntoView({ block: "center" });
      const details = document.querySelector("#sundayReview details");
      if (details) details.open = true;
    },
  };
}
function weekStrip() {
  const days = Array.from({ length: 7 }, (_, n) => shift(today, n - 6));
  const cells = days
    .map((k) => {
      const done = db.days[k]?.done?.length || 0;
      const frozen = isFrozen(db, k) && !done;
      const cls =
        "weekDay" +
        (done ? " on" : "") +
        (frozen ? " frozen" : "") +
        (k === today ? " today" : "");
      const mark = done ? "✓" : frozen ? "❄" : "·";
      return `<div class="${cls}"><span class="weekDot" aria-hidden="true">${mark}</span><span>${fmt(k, { weekday: "narrow" })}</span></div>`;
    })
    .join("");
  const active = days.filter((k) => db.days[k]?.done?.length).length;
  return `<section class="panel weekStrip" aria-label="Last 7 days consistency">
    <div class="weekFlame">🔥 ${streak()} day streak<small>${active} of last 7 days active</small></div>
    <div class="weekDays">${cells}</div></section>`;
}
function bentoCtx() {
  return {
    db, day, today, record, esc, btn, i, sticker, vessel, face, moods,
    shift, date, fmt, locked, isFrozen,
  };
}
function dashboard() {
  const r = record(),
    { habits: habitsForDay, habitsDone: count, tasksDone } = dailyProgress(),
    total = habitsForDay.length;
  const pct = total ? (count / total) * 100 : 0;
  const cards = habitsForDay
    .map((h, j) => {
      let done = r.done.includes(h.id);
      if ((filter === 1 && done) || (filter === 2 && !done)) return "";
      return btn(
        (editing ? "habit" : "tick") + j,
        `${sticker(h.art)}<span class="circle">${editing ? i("Pencil", 16) : done ? i("Check", 18) : ""}</span><strong>${esc(h.name)}</strong><small>${i("Flame", 15)}${streak(h.id)} day streak${isRough(db, day) && !done ? " · 2-min version counts" : ""}</small>`,
        "habit " + (done ? "done" : ""),
        (editing ? "Edit " : done ? "Undo " : "Complete ") + h.name,
      );
    })
    .join("");
  const habits = panel(
    "Daily habits",
    `<div class="habitGrid">${cards || "<p>" + (total ? "No habits in this view." : "Add your first daily habit.") + "</p>"}${editing ? btn("habit", i("Plus") + "Add habit", "habit add") : ""}</div>`,
    `<div class="tools"><div class="segments">${["All", "To do", "Done"].map((s, n) => btn("filter" + n, s, filter === n ? "chosen" : "")).join("")}</div>${btn("edit", editing ? "Done" : i("Pencil", 15) + "Edit", "edit")}${tool("habit", "Plus", "Add habit", "blue round")}</div>`,
    "habits bHabits",
  );
  const progress = `<div class="progress"><b style="--p:${pct}%"></b>${count} of ${total} done</div>`;
  const tasks = panel(
    i("ListChecks", 23) + "To-do list",
    (r.tasks.length
      ? list("task", r.tasks)
      : `<div class="taskBuddy">${sticker(4)}<strong>${locked() ? "No tasks recorded" : "What’s on your list?"}</strong></div>`) +
      `<form id="quick">${i("Plus")}<input value="${esc(r.draft)}" aria-label="New task" maxlength="160" placeholder="Add a task…" required><button aria-label="Save task">${i("Check")}</button></form>`,
    `<div class="line">${r.tasks.length ? "<small>" + tasksDone + " of " + r.tasks.length + " done</small>" : ""}${tool("task", "Plus", "Add task")}</div>`,
    "todaysTasks",
  );
  const planner = plannerSections(plannerCtx());
  const ctx = bentoCtx();
  // Round 8 bento: habits tiles + water + sleep, movement/energy/
  // meals, growth + rhythm + life rooms — Top 3 / Rough Day stay
  // right under the hero, brain dump + review below.
  return `${weekStrip()}${planner.topRow}
  <div class="bentoTop">${habits.replace("Daily habits</h2>", "Daily habits</h2>" + progress)}${waterCard(ctx)}${sleepCard(ctx)}</div>
  ${bodyRow(ctx)}
  <div class="bentoMid">${growthCard(ctx)}${rhythmCard(ctx)}${roomsCard(ctx)}</div>
  <div class="bPlanRow">${tasks}<div class="bPlanSide">${day === today ? clockCard() : ""}${panel(i("NotebookPen") + "Journal", '<textarea id="journal" aria-label="Journal" placeholder="What’s on your mind?">' + esc(r.journal) + "</textarea>")}</div></div>
  ${locked() ? "" : planner.dump}
  ${reviewSection(plannerCtx())}${summary()}${shelf()}`;
}
function face(n) {
  const eyes = [
    "M14 24l6 2-6 2m20-4-6 2 6 2",
    "M14 26v2m20-2v2",
    "M15 25v2m18-2v2",
    "M15 24v3m18-3v3",
    "M13 26q3-6 6 0m10 0q3-6 6 0",
  ][n];
  const mouth = [
    "M20 34q4-6 8 0",
    "M21 33q3-3 6 0",
    "M21 32h6",
    "M20 31q4 6 8 0",
    "M19 30q5 12 10 0Z",
  ][n];
  return `<svg width="52" height="52" viewBox="0 0 48 48" fill="none" aria-hidden="true">
<defs><linearGradient id="cloud${n}" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="${["#80b8ff", "#a2ceff", "#bddbff", "#c4e7ff", "#97dbff"][n]}"/></linearGradient></defs>
<path d="M13 39C-1 39-2 21 9 19C8 12 15 9 20 11C27 2 40 9 39 19C50 21 49 39 35 39Z" stroke="#4288e4" stroke-width="1.6" fill="url(#cloud${n})"/>
<g stroke="#193e78" stroke-linecap="round"><path stroke-width="3" d="${eyes}"/><path d="${mouth}" stroke-width="2" fill="${n === 4 ? "#2361af" : "none"}"/></g>
<path stroke="#71b3ff" stroke-width="3" stroke-linecap="round" d="M10 31h3m22 0h3"/>
${n === 0 ? '<path stroke="#409bff" stroke-linecap="round" stroke-width="2" d="M14 42l-1 3m10-3-1 3m10-3-1 3"/>' : n === 4 ? '<path fill="#147af0" d="M7 3l1.5 4L13 9l-4.5 1.5L7 15l-1.5-4.5L1 9l4.5-2zM41 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>' : ""}</svg>`;
}

function list(type, items) {
  return items
    .map(
      (t, j) =>
        `<div class="row">${btn(type + "check" + j, t.done ? i("Check", 15) : "", "circle " + (t.done ? "checked" : ""), t.done ? "Undo" : "Complete")}${btn(type + j, esc(t.name), t.done ? "strike" : "")}${tool(type + "del" + j, "Trash2", "Delete " + t.name, "quiet")}</div>`,
    )
    .join("");
}
function switcher(text) {
  return `<div class="line">${tool("prev", "ChevronLeft", "Previous")}${text}${tool("next", "ChevronRight", "Next")}</div>`;
}
let metric = "habits";
function goalRate(g) {
  return percent(g.amount / g.target);
}
function logGoal(g) {
  g.history ??= {};
  g.history[now()] = g.amount;
}
function dueOn(k) {
  return db.goals.filter((g) => g.due === k);
}
function calendar() {
  // Round 7: month/week/day calendar (calendar.js) with goals,
  // tasks, habits, mood/journal and reviews all visible; the
  // progress trend stays below the agenda for continuity.
  const month = day.slice(0, 7),
    start = month + "-01";
  const dates = Array.from(
    { length: new Date(year(), date(day).getMonth() + 1, 0).getDate() },
    (_, j) => shift(start, j),
  );
  return calendarView({
    db, day, today, view: calView, esc, btn, i, fmt, date, shift,
    sticker, goalRate, isFrozen, isRough,
    trend: () => trend(dates),
  });
}
function trend(dates) {
  const options = {
    habits: "Habits",
    water: "Water",
    sleep: "Sleep",
    steps: "Steps",
    focus: "Focus",
    tasks: "Tasks",
  };
  db.goals.forEach((g, j) => (options["g" + j] = g.name));
  if (!(metric in options)) metric = "habits";
  const g = metric.startsWith("g") ? db.goals[+metric.slice(1)] : null;
  const history = Object.keys(g?.history || {}).sort();
  const values = dates.map((k) => {
    if (k > today) return null;
    if (g) {
      const last = history.filter((d) => d <= k).at(-1);
      return last ? g.history[last] : null;
    }
    const r = db.days[k];
    return metric === "habits"
      ? r?.done.length || 0
      : metric === "tasks"
        ? r?.tasks.filter((t) => t.done).length || 0
        : r?.[metric] || 0;
  });
  const max = Math.max(
    1,
    g?.target || 0,
    metric === "habits" ? db.habits.length : metric === "water" ? 8 : 0,
    ...values,
  );
  const index = dates.indexOf(day);
  const unit = g
    ? g.unit
    : {
        habits: "habits completed",
        water: "glasses",
        sleep: "hours of sleep",
        steps: "steps",
        focus: "focus minutes",
        tasks: "tasks completed",
      }[metric];
  const points = values.flatMap((v, j) =>
    v === null
      ? []
      : [[10 + (j * 440) / (dates.length - 1), 137 - (121 * v) / max]],
  );
  const path = points
    .map(([x, y], j) => (j ? "L" : "M") + x + " " + y)
    .join(" ");
  const svg = `<svg viewBox="0 0 460 150" aria-hidden="true"><defs><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#328dff" stop-opacity=".45"/><stop offset="1" stop-color="#328dff" stop-opacity=".04"/></linearGradient></defs>${[16, 56, 96, 137].map((y) => '<path d="M10 ' + y + 'h440" stroke="#cedff5" stroke-dasharray="4 5"/>').join("")}${points.length ? `<path d="${path} V141 H${points[0][0]} Z" fill="url(#mist)"/><path d="${path}" stroke="#147aff" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>${points.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="white" stroke="#147aff" stroke-width="2"/>').join("")}` : ""}${values[index] != null ? `<circle cx="${10 + (440 * index) / (dates.length - 1)}" cy="${137 - (121 * values[index]) / max}" r="7" fill="#096bec" stroke="white" stroke-width="3"/>` : ""}</svg>`;
  return panel(
    i("ChartNoAxesColumn") + "Progress",
    `<div class="readout"><strong>${values[index] ?? "–"}</strong> ${esc(unit)} · ${fmt(day, { month: "short", day: "numeric" })}</div><div class="chartBody"><div class="yLabels"><small>${max}</small><small>0</small></div><div><div class="plot">${svg}<div class="hits">${dates.map((k, j) => btn("day" + k, "", "", fmt(k) + ", " + (values[j] ?? "No entry") + " " + unit)).join("")}</div></div><div class="axis">${[1, 8, 15, 22, dates.length].map((n) => "<small>" + n + "</small>").join("")}</div></div></div><p>${g ? "Daily balance against a target of " + g.target + " " + esc(unit) + ". History starts with the first saved update." : "Select a point or calendar date to see its total."}</p>`,
    `<select aria-label="Graph metric" id="metric">${Object.entries(options)
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (metric === k ? "selected" : "") +
          ">" +
          esc(v) +
          "</option>",
      )
      .join("")}</select>`,
    "trend",
  );
}

const ideas = [
  { name: "Read 12 books", target: 12, unit: "books", step: 1, art: 2 },
  { name: "Walk 100 km", target: 100, unit: "km", step: 5, art: 0 },
  { name: "Meditate for 30 days", target: 30, unit: "days", step: 1, art: 3 },
];
let goalFilter = 0;
function targets() {
  const goals = db.goals,
    p = elevation(goals),
    done = goals.filter((g) => g.amount >= g.target).length;
  const caption =
    p === 1
      ? "Summit reached!"
      : !goals.length
        ? "Set your first goal to start climbing."
        : done + " of " + goals.length + " goals complete";
  const cards = goals
    .map((g, j) => {
      const finished = g.amount >= g.target;
      const amount = goalRate(g);
      if ((goalFilter === 1 && finished) || (goalFilter === 2 && !finished))
        return "";
      return `<article class="goalCard ${finished ? "achieved" : ""}">
 <div class="goalTop">${sticker(g.art ?? [2, 0, 7, 4, 9, 3][j % 6])}<div><h3>${esc(g.name)}</h3>
 <small>${finished ? "Completed" : g.due ? (g.due < today ? "Overdue · " : "Due ") + fmt(g.due, { day: "numeric", month: "short", year: "numeric" }) : "No deadline"}</small></div>
 ${tool("goals" + j, "Pencil", "Edit " + g.name, "quiet")}</div>
 <div class="goalNumbers"><span><strong>${g.amount}</strong> / ${g.target} ${esc(g.unit)}</span><b>${amount}%</b></div>
 <div class="trackMeter"><b style="width:${amount}%"></b></div>
 <div class="goalControls">${tool("history" + j, "ChartNoAxesColumn", "View history for " + g.name, "round")}${tool("goalsminus" + j, "Minus", "Subtract " + g.step + " from " + g.name, "round")}${btn("goalsplus" + j, i("Plus", 16) + g.step, "primary", "Add " + g.step + " to " + g.name)}
 ${btn("finishgoal" + j, i(finished ? "RotateCcw" : "Check", 17) + (finished ? "Reopen" : "Finish"), "finish", finished ? "Reopen " + g.name : "Complete " + g.name)}</div></article>`;
    })
    .join("");
  const filters =
    '<div class="segments">' +
    ["All", "In progress", "Done"]
      .map((s, n) => btn("goalfilter" + n, s, goalFilter === n ? "chosen" : ""))
      .join("") +
    "</div>";
  return `<div class="goalsPage">
 <div class="goalsHeading"><h1>Goals</h1>${btn("goals", i("Plus", 18) + "Add goal", "primary")}</div>
 <section class="expedition"><div class="climbSummary">
 <div class="summaryLabel">${i("Mountain", 21)} Summit progress</div>
 <h1 aria-live="polite">${percent(p)}%</h1>
 <strong>${caption}</strong>
 <p>Every goal counts equally. Each step moves Pip higher.</p>
 ${btn("preview", i("Play", 16) + "<span>Preview climb</span>", "watch")}
 </div>${climbScene()}</section>
 <div class="goalsToolbar"><h2>${goals.length ? "My goals" : "Pick a starter goal"}</h2>${goals.length ? filters : ""}</div>
 <div class="goalGrid">${goals.length ? cards || '<p class="noGoals">' + (goalFilter === 1 ? "All your goals are complete." : "No completed goals yet.") + "</p>" : ideas.map((g, j) => btn("starter" + j, sticker(g.art) + "<span><strong>" + g.name + "</strong><small>Customize this goal</small></span>" + i("ChevronRight", 18), "starterGoal")).join("")}</div></div>`;
}
function selectGoalAction(a, j) {
  if (a === "starter") {
    editor("goals", -1, 0, ideas[j]);
    return true;
  }
  if (a === "goalfilter") {
    goalFilter = j;
    render();
    return true;
  }
  const scene = $(".snowScene");
  if (!scene) return false;
  if (a === "pip") {
    wave(scene, db.sound !== false);
    return true;
  }
  if (a === "preview") {
    if (scene.classList.contains("previewing")) render();
    else travel({ from: 0, to: elevation(db.goals), db, preview: true });
    return true;
  }
  if (!["goalsplus", "goalsminus", "finishgoal"].includes(a)) return false;
  const g = db.goals[j],
    before = g.amount,
    previous = elevation(db.goals);
  if (a === "finishgoal") {
    if (before >= g.target)
      g.amount = g.beforeFinish ?? Math.max(0, +(g.target - g.step).toFixed(2));
    else {
      g.beforeFinish = before;
      g.amount = g.target;
    }
  } else {
    const sign = a === "goalsplus" ? 1 : -1;
    g.amount = Math.max(0, +(before + sign * g.step).toFixed(2));
    delete g.beforeFinish;
  }
  if (g.amount === before) {
    if (db.sound !== false) pop();
    return true;
  }
  logGoal(g);
  save();
  const to = elevation(db.goals);
  const from =
    scene.classList.contains("hiking") &&
    !scene.classList.contains("previewing")
      ? Number(scene.dataset.level)
      : previous;
  render();
  if (to !== previous)
    travel({
      from,
      to,
      db,
      complete: before < g.target && g.amount >= g.target,
    });
  else if (db.sound !== false) pop("tap");
  const control = document.querySelector('[data-act="' + a + j + '"]');
  control?.focus({ preventScroll: true });
  return true;
}
function dots() {
  return (
    yearWeeks(plannerCtx()) +
    yearView({
    db,
    day,
    today,
    year,
    date,
    key,
    shift,
    fmt,
    btn,
    tool,
    i,
    sticker,
    panel,
    moods,
    shades,
    esc,
    })
  );
}

function more() {
  const details = [
    "Sleep, steps & meals",
    "Savings & funds",
    "Ideas to publish",
    "Photos & inspiration",
    "Reflect & refocus",
    "Profile, sound & motion",
    "Your global rank",
  ];
  return (
    '<div class="library">' +
    menus
      .slice(5)
      .map((m, n) =>
        btn(
          "nav" + (n + 5),
          sticker([9, 4, 2, 8, 7, 10, 0][n]) +
            "<span><strong>" +
            m +
            "</strong><small>" +
            details[n] +
            "</small></span>" +
            i("ChevronRight"),
          "tile",
        ),
      )
      .join("") +
    btn(
      "plreview",
      sticker(7) +
        "<span><strong>Sunday review</strong><small>5 questions, plan next week</small></span>" +
        i("ChevronRight"),
      "tile",
    ) +
    btn(
      "plshare",
      sticker(4) +
        "<span><strong>Share progress card</strong><small>Day Score card for Stories</small></span>" +
        i("ChevronRight"),
      "tile",
    ) +
    btn(
      demo ? "demoexit" : "demostart",
      sticker(0) +
        (demo
          ? "<span><strong>Exit demo</strong><small>Back to sign in / your planner</small></span>"
          : "<span><strong>Show the demo</strong><small>Open the no-login demo to show a friend</small></span>") +
        i("ChevronRight"),
      "tile",
    ) +
    "</div>" +
    shelf()
  );
}
function field(k, label, v, type = "text", attrs = "") {
  return `<label>${label}<input name="${k}" type="${type}" value="${esc(v)}" ${attrs.includes("maxlength") ? "" : 'maxlength="100"'} ${attrs}></label>`;
}
function water() {
  const w = record().water;
  return panel(
    i("Droplet", 22) + "Water intake",
    `<div class="pair drink">
${btn(w === 8 ? "sipminus" : "sipplus", vessel(w / 8), "object", w === 8 ? "Remove one glass" : "Add one glass")}
<div><strong class="big">${w} <small>/ 8 glasses</small></strong>
<div class="drops">${Array.from({ length: 8 }, (_, j) => btn("water" + (j + 1), i("Droplet", 24), j < w ? "full" : "", j + 1 + " glasses")).join("")}</div>
<div class="line">${tool("sipminus", "Minus", "Remove glass")}${btn("sipplus", w === 8 ? i("Check", 16) + "Complete" : i("Plus", 16) + "Add glass", "primary")}</div></div></div>`,
    sticker(1),
    "hydration",
  );
}
function health() {
  const r = record();
  const metric = (
    k,
    title,
    icon,
    unit,
    step,
    max,
  ) => `<div class="measure"><div class="line">${sticker(icon)}<strong>${title}</strong></div>
<div class="counter">${tool(k + "minus", "Minus", "Subtract " + step + " " + unit)}<input aria-label="${title}" form="health" name="${k}" type="number" value="${esc(r[k])}" placeholder="0" min="0" ${max ? 'max="' + max + '"' : ""} step="${k === "sleep" ? ".1" : "1"}">${tool(k + "plus", "Plus", "Add " + step + " " + unit)}</div><small>${unit} · ±${step}</small></div>`;
  return `<div class="columns"><div>${water()}${panel("Daily activity", `<div class="measures">${metric("sleep", "Sleep", 5, "hours", 0.5, 24)}${metric("steps", "Steps", 0, "steps", 500)}</div>`, switcher(fmt(day, { month: "short", day: "numeric" })))}</div>
<div>${panel("Movement & meals", `<form id="health"><div class="line">${sticker(9)}<strong>Workout</strong></div><div class="line presets">${["Walk", "Yoga", "Gym", "Run", "Rest"].map((x) => btn("work" + x, x, x === r.workout ? "primary" : "edit")).join("")}</div><input name="workout" aria-label="Workout" placeholder="Add your own activity" value="${esc(r.workout)}"><div class="line food">${sticker(11)}<strong>Meals</strong></div><textarea aria-label="Meals" name="meals" placeholder="What did you eat today?">${esc(r.meals)}</textarea><button class="primary">Save log</button></form>`, btn("wellness", i("ChartNoAxesColumn") + "Trends", "link"))}</div></div>`;
}
function finances() {
  const funds = db.money;
  const jars = funds
    .map((f, j) =>
      panel(
        esc(f.name),
        `<div class="pair">
${btn("moneyplus" + j, vessel(f.amount / f.target, j), "object", "Deposit " + f.step)}
<div><strong class="big">${goalRate(f)}%</strong><p>${f.amount} / ${f.target} ${esc(f.unit)}</p>
<div class="line">${tool("moneyminus" + j, "Minus", "Withdraw " + f.step)}${btn("moneyplus" + j, i("Plus", 16) + f.step, "primary")}</div>${btn("deposit" + j, "Custom amount", "link")}</div></div>`,
        tool("money" + j, "Pencil", "Edit fund"),
        "fund",
      ),
    )
    .join("");
  return (
    panel(
      "Savings jars",
      `<small>${funds.length ? funds.filter((f) => f.amount >= f.target).length + " of " + funds.length + " targets reached. Tap a jar to add your usual amount." : "Create a jar for each savings goal."}</small>`,
      btn("money", i("Plus") + "New jar", "primary"),
    ) +
    `<div class="funds">${jars || panel("Your first jar", btn("money", vessel(0, 0) + "<span>What are you saving for?<small>Choose a name and target</small></span>", "emptyGoal"))}</div>`
  );
}
function deposit(j) {
  const f = db.money[j];
  modal.innerHTML = `<form><div class="head"><h2>${esc(f.name)}</h2>${tool("close", "X", "Close")}</div>${field("amount", "Amount", f.step, "number", 'min=".01" step=".01" required')}<label>Action<select name="direction"><option value="1">Deposit</option><option value="-1">Withdraw</option></select></label><button class="primary">Update jar</button></form>`;
  modal.showModal();
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const x = e.target.elements,
      total = +(
        f.amount +
        x.amount.valueAsNumber * Number(x.direction.value)
      ).toFixed(2);
    if (total < 0) {
      x.amount.setCustomValidity("You can withdraw up to " + f.amount);
      x.amount.reportValidity();
      e.target.oninput = () => x.amount.setCustomValidity("");
      return;
    }
    f.amount = total;
    modal.close();
    save();
    render();
    if (db.sound !== false) pop("goal");
  };
}
const stages = ["Ideas", "Drafts", "Published"];
function statusOf(t) {
  return t.done ? 2 : t.draft ? 1 : 0;
}
function content() {
  const total = db.content.length,
    count = db.content.filter((t) => t.done).length;
  return (
    panel(
      "Content planner",
      `<div class="pipeline"><b style="width:${total ? (100 * count) / total : 0}%"></b></div><small>${count} of ${total} published</small>`,
      btn("idea", i("Plus") + "New idea", "primary"),
    ) +
    '<div class="lanes">' +
    stages
      .map((title, n) => {
        const items = db.content
          .map((t, j) =>
            statusOf(t) !== n
              ? ""
              : `<div class="piece">${btn("idea" + j, esc(t.name), "pieceTitle")}${t.due ? "<small>" + fmt(t.due, { month: "short", day: "numeric", year: "numeric" }) + "</small>" : ""}<div class="line">${n ? tool("backstage" + j, "ChevronLeft", "Move back") : ""}${n < 2 ? btn("advance" + j, n ? "Publish" : "Start draft", "primary") : i("Check")}${tool("idea" + j, "Pencil", "Edit idea", "quiet")}</div></div>`,
          )
          .join("");
        return panel(
          title,
          items ||
            btn(
              "create" + n,
              i("Plus", 17) + " Add " + ["idea", "draft", "post"][n],
              "blank",
            ),
          sticker([4, 2, 10][n]),
          "lane",
        );
      })
      .join("") +
    "</div>"
  );
}
function board() {
  const notes = db.notes || [];
  return panel(
    "Inspiration",
    `<div class="photos">${notes.map((t, n) => btn("note" + n, sticker(t.art) + "<strong>" + esc(t.name) + "</strong>" + i("Pencil", 15), "postit")).join("")}
${db.photos.map((src, j) => `<div class="print" draggable="true" data-photo="${j}">${btn("zoom" + j, '<img src="' + src + '" alt="Vision ' + (j + 1) + '">', "zoom")}<div class="line">${j ? tool("left" + j, "ChevronLeft", "Move earlier") : ""}${tool("remove" + j, "Trash2", "Remove photo")}${j < db.photos.length - 1 ? tool("right" + j, "ChevronRight", "Move later") : ""}</div></div>`).join("")}
${btn("note", sticker(8) + "Pin a thought", "blank newNote")}</div>`,
    `<div class="line">${btn("note", i("Pencil", 16) + "Note", "edit")}<label class="primary">${i("Plus", 16)}Photo<input hidden type="file" accept="image/*" id="photo"></label></div>`,
    "vision",
  );
}
function garden(m) {
  const done = [0, 1, 2].filter((n) => m["q" + n]?.trim()).length;
  return `<div class="garden" style="--growth:${0.58 + done * 0.14}">${sticker(7)}<strong>${done === 3 ? "Reflection complete" : done + " of 3 reflections"}</strong><small>Each answer helps your plant grow.</small></div>`;
}
function reset() {
  const month = day.slice(0, 7),
    m = db.months[month] || {};
  const logs = Object.entries(db.days)
    .filter(([k]) => k.startsWith(month))
    .map(([, r]) => r);
  const sum = (fn) => logs.reduce((s, r) => s + fn(r), 0);
  return `<div class="columns"><div>${panel(
    "Monthly highlights",
    garden(m) +
      '<div class="stats">' +
      [
        [sum((r) => r.done.length), "Habits"],
        [sum((r) => r.tasks.filter((t) => t.done).length), "Tasks"],
        [sum((r) => r.focus || 0), "Focus min"],
        [sum((r) => (r.journal?.trim() ? 1 : 0)), "Journals"],
      ]
        .map(
          ([n, title]) =>
            "<div><strong>" + n + "</strong><small>" + title + "</small></div>",
        )
        .join("") +
      "</div>",
    switcher(fmt(day, { month: "short", year: "numeric" })),
  )}</div>
${panel("Reflection", `<form id="reset">${["What went well?", "What would you change?", "Focus for next month"].map((q, j) => "<label>" + q + '<textarea name="q' + j + '">' + esc(m["q" + j]) + "</textarea></label>").join("")}<button class="primary">Save reflection</button></form>`)}</div>`;
}
function settings() {
  return `<div class="columns"><div>${panel("Your profile", `<form id="settings"><div class="identity">${sticker(db.avatar ?? 0)}<strong>${esc(db.name || "Your name")}</strong></div>${field("name", "First name", db.name, "text", 'maxlength="25"')}${field("word", "Word for " + year(), db.words[year()] || "Growth")}<button class="primary">Save profile</button></form>`)}
${cloud ? panel("Account", '<p id="syncStatus">' + cloud.sync.status + "</p>" + btn("logout", "Sign out", "link")) : ""}
${preferences()}${themePicker()}</div><div>${panel("Profile character", picker(db.avatar ?? 0).replace("Choose a buddy", "Choose an avatar for the top bar"), "", "avatars")}
${panel("Sound previews", '<div class="samples">' + ["Bubble", "Sparkle", "Chime", "Pop"].map((t, j) => btn("sample" + j, sticker([1, 4, 6, 8][j]) + t)).join("") + "</div>" + (cloud ? "<p>Sign out on shared devices. Wait for sync before clearing site data.</p>" : "<p>Entries stay in this browser on this device. Clearing site data will erase them.</p>"))}</div></div>`;
}

function editor(a, j, stage = 0, template) {
  modal.dataset.daily = String(a === "task" || a === "habit");
  const before = elevation(db.goals);
  let arr = {
      task: record().tasks,
      idea: db.content,
      note: (db.notes ??= []),
      habit: db.habits,
      goals: db.goals,
      money: db.money,
    }[a],
    t = arr[j],
    target = ["goals", "money"].includes(a);
  const label = {
    task: "task",
    idea: "idea",
    note: "note",
    habit: "habit",
    goals: "goal",
    money: "fund",
  }[a];
  const initial = t ?? template;
  modal.innerHTML = `<form><div class="head"><h2>${t ? "Edit" : "New"} ${label}</h2>${tool("close", "X", "Close")}</div>${field("name", "Name", initial?.name, "text", 'required autofocus maxlength="160"')}
${a === "goals" ? field("due", "Deadline (optional)", t?.due ?? (page === 1 ? day : ""), "date") : ""}
${a === "habit" || a === "note" ? picker(t?.art ?? 4) : ""}
${a === "idea" ? field("due", "Publish date", t?.due ?? "", "date") + '<label>Stage<select name="stage">' + stages.map((v, n) => '<option value="' + n + '" ' + ((t ? statusOf(t) : stage) === n ? "selected" : "") + ">" + v + "</option>").join("") + "</select></label>" : ""}
${target ? field("amount", "Current amount", t?.amount ?? 0, "number", 'required min="0" step="0.01"') + field("target", "Target", initial?.target ?? 100, "number", 'required min="0.01" step="0.01"') + field("step", "Change per tap", initial?.step ?? (a === "money" ? 100 : 1), "number", 'required min="0.01" step="0.01"') + field("unit", "Unit", initial?.unit ?? (a === "money" ? "" : "%")) : ""}
${a === "goals" ? '<details class="goalArt"><summary>Goal character</summary>' + picker(initial?.art ?? (j < 0 ? 4 : [2, 0, 7, 4, 9, 3][j % 6])) + "</details>" : ""}
<div class="head">${t ? btn("delete", "Delete", "link") : ""}<button class="primary">Save</button></div></form>`;
  modal.showModal();
  if (t)
    modal.querySelector("[data-act=delete]").onclick = () => {
      arr.splice(j, 1);
      if (a === "habit")
        Object.entries(db.days).forEach(([k, r]) => {
          if (k >= now()) r.done = r.done.filter((id) => id !== t.id);
        });
      finish(true);
    };
  function finish(deleted = false) {
    modal.close();
    filter = 0;
    if (a === "goals") goalFilter = 0;
    save();
    render();
    const to = elevation(db.goals);
    if (!deleted && page === 2 && a === "goals" && before !== to)
      travel({ from: before, to, db });
  }
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    let obj = Object.fromEntries(new FormData(e.target));
    obj.name = obj.name.trim();
    if (!obj.name) {
      e.target.elements.name.value = "";
      e.target.reportValidity();
      return;
    }
    if (a === "idea") {
      obj.done = obj.stage === "2";
      obj.draft = obj.stage === "1";
      delete obj.stage;
    }
    if (a === "habit" || a === "note") {
      obj.art = +obj.art;
      obj.id = t?.id ?? Date.now();
    }
    if (target) for (const k of ["amount", "step", "target"]) obj[k] = +obj[k];
    if (a === "goals") {
      obj.art = +obj.art;
      if (t && (t.amount !== obj.amount || t.target !== obj.target))
        delete t.beforeFinish;
      obj.history = { ...t?.history };
      logGoal(obj);
    }
    if (t) Object.assign(t, obj);
    else arr.push(obj);
    finish();
  };
}
function themePicker() {
  const s = appearanceState();
  const modeName = MODES.find((m) => m.id === s.mode)?.name || "Day";
  const bgName = BACKGROUNDS.find((b) => b.id === s.bg)?.name || "Mountain";
  return panel(
    "Theme",
    `<div class="themeGrid">${THEMES.map((t, n) =>
      btn(
        "theme" + n,
        `<span class="themeSwatch" style="background:${t.swatch}"></span>${t.name}${t.id === s.theme ? " ✓" : ""}`,
        "themeBtn" + (t.id === s.theme ? " chosen" : ""),
        "Use " + t.name + " theme",
      ),
    ).join("")}</div>
    <button type="button" class="primary appearStudioBtn" data-appear-open>🎨 Day/Night + backgrounds</button>
    <small class="appearSummary">Now: ${modeName} mode · ${bgName} background. Auto follows your clock — dawn, afternoon, evening and night arrive on their own. The 🎨 Theme button in the top bar opens this anywhere.</small>`,
  );
}
function preferences() {
  return panel(
    "Sounds & motion",
    ["sound", "motion"]
      .map(
        (id, j) =>
          `<label class="option">${j ? "Playful animations" : "Click sounds"}<input type="checkbox" data-pref="${id}" ${db[id] !== false ? "checked" : ""}></label>`,
      )
      .join(""),
  );
}
function soundButton() {
  return tool(
    "sound",
    db.sound === false ? "VolumeX" : "Volume2",
    db.sound === false ? "Enable sounds" : "Mute sounds",
    "gear",
  );
}
function focusState() {
  return (db.focus ??= { minutes: 25, left: 1500, end: 0 });
}
function seconds() {
  let f = focusState();
  return f.end ? Math.max(0, Math.ceil((f.end - Date.now()) / 1000)) : f.left;
}
function clockText() {
  let s = seconds();
  return (
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0")
  );
}
function clockCard() {
  let f = focusState();
  return `<div class="focus ${f.end ? "running" : ""}">${btn("duration", sticker(6) + '<span><small>Focus timer</small><strong id="digits">' + clockText() + "</strong></span>", "time", "Set focus duration")}${tool("play", f.end ? "Pause" : "Play", f.end ? "Pause timer" : "Start timer", "round blue")}${tool("rewind", "RotateCcw", "Reset timer", "round")}</div>`;
}
function chooseTime() {
  const f = focusState();
  modal.innerHTML = `<form><div class="head"><h2>Focus timer</h2>${tool("close", "X", "Close")}</div>
${field("mins", "Minutes", f.minutes, "number", 'min="1" max="180" required')}
<p>Setting a duration resets this timer. Completed minutes count toward the day you finish.</p><button class="primary">Set timer</button></form>`;
  modal.showModal();
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const minutes = +e.target.elements.mins.value;
    db.focus = { minutes, left: minutes * 60, end: 0 };
    save();
    modal.close();
    refreshClock();
  };
}
function refreshClock() {
  if ($(".focus")) $(".focus").outerHTML = clockCard();
}
function updateTime() {
  const f = focusState();
  if (f.end && !seconds()) {
    const k = key(new Date(f.end));
    const closed = k < now();
    if (!closed) {
      const r = (db.days[k] ??= emptyDay());
      r.focus = (r.focus || 0) + f.minutes;
    }
    f.end = 0;
    f.left = f.minutes * 60;
    if (save())
      toast(
        closed
          ? "Timer finished on a closed day. No minutes added."
          : f.minutes + " minutes of focus logged!",
      );
    if (db.sound !== false) pop("finish");
    refreshClock();
    if ($(".summary")) $(".summary").outerHTML = summary();
    if ($(".shelf")) $(".shelf").outerHTML = shelf();
    burst(innerWidth / 2, innerHeight * 0.4, true);
  }
  if ($("#digits")) $("#digits").textContent = clockText();
}
function week() {
  return Array.from({ length: 7 }, (_, j) => shift(day, j - 6));
}
function summary() {
  const keys = week(),
    logs = keys.map((k) => db.days[k] || {});
  const sum = (fn) => logs.reduce((s, r) => s + fn(r), 0);
  const stats = [
    [sum((r) => r.done?.length || 0), "Habits"],
    [sum((r) => r.tasks?.filter((t) => t.done).length || 0), "Tasks"],
    [sum((r) => r.water || 0), "Glasses"],
    [sum((r) => r.focus || 0), "Focus min"],
  ];
  return panel(
    i("ChartNoAxesColumn") + "Last 7 days",
    '<div class="week">' +
      keys
        .map((k, j) => {
          const n = logs[j].done?.length || 0;
          const total = logs[j].habits?.length ?? db.habits.length;
          const pct = total ? (n / total) * 100 : 0;
          return btn(
            "dot" + k,
            "<small>" +
              fmt(k, { weekday: "short" }) +
              '</small><b style="--pct:' +
              pct +
              '%"><span>' +
              date(k).getDate() +
              "</span></b>",
            k === day ? "today" : "",
            fmt(k) + ", " + n + " habits completed",
          );
        })
        .join("") +
      '</div><div class="stats">' +
      stats
        .map(
          ([value, name]) =>
            "<div><strong>" +
            value +
            "</strong><small>" +
            name +
            "</small></div>",
        )
        .join("") +
      "</div>",
    btn(
      "nav1",
      i("CalendarDays", 17) +
        fmt(keys[0], { month: "short", day: "numeric" }) +
        " – " +
        fmt(day, { month: "short", day: "numeric" }),
      "link",
    ),
    "summary",
  );
}
function rewards() {
  const logs = Object.values(db.days);
  return [
    [0, "First step", "Check off a habit", logs.some((r) => r.done.length)],
    [1, "Water fan", "Log 8 glasses in a day", logs.some((r) => r.water >= 8)],
    [
      2,
      "Storyteller",
      "Write 3 journal entries",
      logs.filter((r) => r.journal?.trim()).length >= 3,
    ],
    [6, "In the zone", "Finish a focus session", logs.some((r) => r.focus)],
    [
      4,
      "Task star",
      "Complete 5 tasks",
      logs.reduce((s, r) => s + r.tasks.filter((t) => t.done).length, 0) >= 5,
    ],
    [
      7,
      "Growing",
      "Track habits on 7 days",
      logs.filter((r) => r.done.length).length >= 7,
    ],
  ];
}
function shelf() {
  const items = rewards();
  return panel(
    i("Award") + "My badges",
    '<div class="badges">' +
      items
        .map(
          ([icon, title, tip, earned], idx) =>
            `<button type="button" data-act="badge${idx}" class="${earned ? "earned" : ""}">${sticker(icon)}<strong>${title}</strong><small>${earned ? "Unlocked" : tip}</small></button>`,
        )
        .join("") +
      "</div>",
    "<span>" +
      items.filter((r) => r[3]).length +
      " of " +
      items.length +
      " unlocked</span>",
    "shelf",
  );
}
function handleExtras(a) {
  if (a === "sound") {
    db.sound = db.sound === false;
    if (db.sound) pop();
    save();
    $('[data-act="sound"]').outerHTML = soundButton();
    const input = $('[data-pref="sound"]');
    if (input) input.checked = db.sound;
  } else if (a === "play" || a === "rewind") {
    updateTime();
    const f = focusState();
    if (a === "rewind") {
      f.end = 0;
      f.left = f.minutes * 60;
    } else if (f.end) {
      f.left = seconds();
      f.end = 0;
    } else f.end = Date.now() + f.left * 1000;
    save();
    refreshClock();
  } else if (a === "duration") chooseTime();
  else if (a === "badges")
    $(".shelf")?.scrollIntoView({
      behavior:
        db.motion === false ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      block: "center",
    });
  else return false;
  return true;
}
document.addEventListener(
  "click",
  (e) => {
    const button = e.target.closest("button");
    if (!button || button.dataset.act === "sound") return;
    const act = button.dataset.act || "";
    if (/^(goalsplus|goalsminus|finishgoal|preview|pip)/.test(act)) return;
    if (
      act.startsWith("yr") ||
      act.startsWith("dot") ||
      (page === 3 && ["prev", "next"].includes(act))
    ) {
      if (db.sound !== false)
        pop(/^yr(mark|day)|^dot/.test(act) ? "dot" : "year");
      return;
    }
    const complete =
      (act.startsWith("tick") && !button.classList.contains("done")) ||
      ((act.startsWith("taskcheck") || act.startsWith("pltopcheck")) &&
        !button.classList.contains("checked"));
    const win =
      complete &&
      !page &&
      dailyProgress().done + 1 >= dailyProgress().target &&
      dailyProgress().level < 1;
    const type = win
      ? "finish"
      : complete
        ? "win"
        : act.startsWith("water")
          ? "water"
          : act.startsWith("mood")
            ? "mood"
            : act.startsWith("day")
              ? "date"
              : act.startsWith("nav")
                ? "slide"
                : act.endsWith("plus")
                  ? "goal"
                  : act === "play"
                    ? "start"
                    : act.startsWith("chart")
                      ? "graph"
                      : act === "next" || act === "prev"
                        ? "flip"
                        : "tap";
    const reversing = !page && !complete && /^(tick|taskcheck)/.test(act);
    if (db.sound !== false && !act.startsWith("sample") && !reversing)
      pop(
        act.startsWith("sip")
          ? "water"
          : act.startsWith("advance")
            ? "win"
            : type,
      );
    if (complete || type === "water" || type === "mood") {
      const b = button.getBoundingClientRect();
      burst(
        e.detail ? e.clientX : b.x + b.width / 2,
        e.detail ? e.clientY : b.y + b.height / 2,
        win,
      );
    }
  },
  true,
);

document.addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!act) return;
  const [, a, s] = act.match(/^([a-z]+)(.*)$/),
    j = s ? +s : -1,
    r = record();

  if (a === "demoexit" || a === "demoget") {
    // Back to the normal URL: sign-in gate when deployed, the real
    // planner locally. Demo data stays under its own key, untouched.
    location.href = location.pathname;
    return;
  }
  if (a === "demostart") {
    location.href = location.pathname + "?demo=1";
    return;
  }
  if (a === "calview") {
    calView = ["month", "week", "day"][j] || "month";
    render();
    return;
  }
  if (a === "theme") {
    setAppearance({ ...appearanceState(), theme: THEMES[j]?.id });
    render();
    toast("Theme: " + (THEMES[j]?.name || "Trackiee Blue"));
    return;
  }
  if (a === "logout" && cloud) return cloud.logout();
  if (ranks.action(a)) return;
  if (page === 3 && yearAction(a, j, s)) {
    render();
    return;
  }
  if (page === 2 && selectGoalAction(a, j)) return;
  if (!page && dailyInteraction(a)) return;
  if (plannerAction(a, j, s, plannerCtx())) return;
  if (a === "sample") {
    if (db.sound === false) return toast("Enable click sounds to preview");
    pop(["water", "finish", "start", "mood"][j]);
    const art = e.target.closest("button").querySelector(".art");
    art.classList.remove("jump");
    void art.offsetWidth;
    art.classList.add("jump");
    return;
  }
  if (a === "deposit") return deposit(j);
  if (a === "create") return editor("idea", -1, j);
  if (a === "note") return editor("note", j);
  if (a === "zoom") {
    modal.innerHTML =
      '<div class="head"><h2>Vision board</h2>' +
      tool("close", "X", "Close") +
      '</div><img class="largePhoto" src="' +
      db.photos[j] +
      '" alt="Photo ' +
      (j + 1) +
      '">';
    modal.showModal();
    return;
  }
  if (a === "badge") {
    const [art, title, tip, earned] = rewards()[j];
    modal.innerHTML =
      '<div class="head"><h2>' +
      title +
      "</h2>" +
      tool("close", "X", "Close") +
      '</div><div class="reward">' +
      sticker(art) +
      "<strong>" +
      (earned ? "Unlocked" : "In progress") +
      "</strong><p>" +
      tip +
      "</p>" +
      btn("jumpbadge" + j, "Open tracker", "primary") +
      "</div>";
    modal.showModal();
    return;
  }
  if (a === "jumpbadge") {
    modal.close();
    page = j === 1 ? 5 : 0;
    day = today;
    filter = 0;
    editing = false;
    render();
    document
      .querySelector(
        [".habits", ".hydration", "#journal", ".focus", "#quick", ".habits"][j],
      )
      ?.scrollIntoView({ block: "center" });
    return;
  }
  if (a === "work") {
    r.workout = s;
    save();
    render();
    return;
  }
  if (a === "advance" || a === "backstage") {
    const item = db.content[j],
      n = statusOf(item) + (a === "advance" ? 1 : -1);
    item.done = n === 2;
    item.draft = n === 1;
    save();
    render();
    if (item.done) toast("Published!");
    return;
  }
  if (a === "wellness") {
    metric = "water";
    page = 1;
    render();
    $(".trend").scrollIntoView({ block: "center" });
    return;
  }
  if (a === "print") return window.print();
  if (a === "chart") {
    metric = "g" + j;
    render();
    $(".trend").scrollIntoView({ block: "center" });
    return;
  }
  if (a === "history") {
    metric = "g" + j;
    day =
      page === 3
        ? $(".yr-preview [data-act^=dot]").dataset.act.slice(3)
        : today;
    page = 1;
    render();
    $(".trend").scrollIntoView({ block: "center" });
    return;
  }
  if (handleExtras(a)) return;
  if (a === "close") return modal.close();
  if (a === "nav") {
    $("output").hidden = true;
    page = j;
    goalFilter = 0;
    editing = false;
    filter = 0;
    if (!j || j === 11) day = today;
    if (j === 11) ranks.sync();
    window.scrollTo(0, 0);
  } else if (a === "now") {
    day = today;
    editing = false;
  } else if (a === "open" || a === "dot") {
    if (s) day = s;
    page = 0;
    filter = 0;
    editing = false;
    window.scrollTo(0, 0);
  } else if (a === "day") day = s;
  else if (a === "prev" || a === "next") {
    let n = a === "prev" ? -1 : 1,
      d = date(day);
    day =
      page === 5
        ? shift(day, n)
        : page === 1 && calView === "week"
          ? shift(day, 7 * n)
          : page === 1 && calView === "day"
            ? shift(day, n)
            : key(
                new Date(
                  year(),
                  d.getMonth() + (page === 3 ? 12 : 1) * n,
                  page === 1 ? Math.min(d.getDate(), 28) : 1,
                ),
              );
  } else if (a === "edit") {
    filter = 0;
    editing = !editing;
  } else if (a === "filter") {
    editing = false;
    filter = j;
  } else if (a === "tick") {
    let id = db.habits[j].id;
    if (r.done.includes(id)) r.done = r.done.filter((k) => k !== id);
    else {
      r.done.push(id);
      if (r.done.length === db.habits.length && r.tasks.some((t) => !t.done))
        toast("All habits complete!");
    }
  } else if (["habit", "task", "idea", "money", "goals"].includes(a))
    return editor(a, j);
  else if (a === "taskdel" || a === "ideadel")
    (a === "taskdel" ? r.tasks : db.content).splice(j, 1);
  else if (a === "taskcheck" || a === "ideacheck") {
    let t = (a === "taskcheck" ? r.tasks : db.content)[j];
    t.done = !t.done;
  } else if (a === "sipplus" || a === "sipminus") {
    r.water = Math.min(8, Math.max(0, r.water + (a === "sipplus" ? 1 : -1)));
    if (r.water === 8) toast("8 glasses logged!");
  } else if (a.startsWith("sleep") || a.startsWith("steps")) {
    const k = a.slice(0, -(a.endsWith("plus") ? 4 : 5));
    r[k] = Math.max(
      0,
      Math.min(
        k === "sleep" ? 24 : Infinity,
        +(
          (+r[k] || 0) +
          (a.endsWith("plus") ? 1 : -1) * (k === "sleep" ? 0.5 : 500)
        ).toFixed(1),
      ),
    );
  } else if (a === "water") r.water = r.water === j ? j - 1 : j;
  else if (a === "mood") r.mood = r.mood === j ? undefined : j;
  else if (a.endsWith("plus") || a.endsWith("minus")) {
    let t = db[a.startsWith("money") ? "money" : "goals"][j];
    t.amount = Math.max(
      0,
      +(t.amount + (a.endsWith("plus") ? 1 : -1) * t.step).toFixed(2),
    );
    if (a.startsWith("goals")) logGoal(t);
  } else if (a === "remove") db.photos.splice(j, 1);
  else if (a === "left" || a === "right")
    db.photos.splice(j + (a === "left" ? -1 : 1), 0, db.photos.splice(j, 1)[0]);
  else return;
  save();
  render(!page && (a === "tick" || a === "taskcheck"));
  const target =
    a === "tick"
      ? document.querySelector('[data-act="tick' + j + '"] .art')
      : a === "mood"
        ? $(".selected svg")
        : a === "water"
          ? document.querySelector('[data-act="water' + j + '"] svg')
          : null;
  target?.classList.add("jump");
  if (a === "moneyplus")
    document.querySelectorAll(".fund .vessel")[j]?.classList.add("depositing");
});
app.oninput = (e) => {
  if (e.target.id === "sleepRange") {
    // Round 8 sleep widget: same record().sleep the Health page uses.
    record().sleep = +e.target.value;
    save();
    const label = $("#sleepHours");
    if (label)
      label.innerHTML =
        (+e.target.value ? String(+e.target.value) : "0") + "<small> hrs</small>";
    const arc = $(".bArcFill");
    if (arc) {
      const len = Math.PI * 52;
      arc.style.strokeDashoffset = String(
        len * (1 - Math.min(1, +e.target.value / 8)),
      );
    }
    return;
  }
  if (plannerInput(e, plannerCtx())) return;
  const form = e.target.form;
  if (form?.id === "health" && form.checkValidity()) {
    Object.assign(record(), Object.fromEntries(new FormData(form)));
    save();
  }
  if (form?.id === "settings" && e.target.name === "name")
    $(".identity strong").textContent = e.target.value || "Your name";
  if (form?.id === "reset") {
    const m = (db.months[day.slice(0, 7)] = Object.fromEntries(
      new FormData(form),
    ));
    const el = $(".garden");
    const next = garden(m);
    if (!next.includes(el.querySelector("strong").outerHTML))
      el.outerHTML = next;
    save();
  }
  if (form?.id === "quick") record().draft = e.target.value;
  if (e.target.id === "journal") {
    record().journal = e.target.value;
    save();
  }
};
app.onsubmit = (e) => {
  e.preventDefault();
  if (plannerSubmit(e.target, plannerCtx())) return;
  const f = e.target,
    v = Object.fromEntries(new FormData(f));
  if (f.id === "quick") {
    let name = f.querySelector("input").value.trim();
    if (!name) return;
    record().tasks.push({ name });
    delete record().draft;
  }
  if (f.id === "calquick") {
    // Round 7: add a task straight onto the selected calendar date
    // (today or future; past days are read-only and hide the form).
    let name = f.querySelector("input").value.trim();
    if (!name || day < today) return;
    (db.days[day] ??= emptyDay()).tasks.push({ name });
    toast("Task added for " + fmt(day, { month: "short", day: "numeric" }));
  }
  if (f.id === "mealadd") {
    const meal = (v.meal || "").trim();
    if (meal) {
      const r = record();
      r.meals = r.meals?.trim() ? r.meals.trim() + ", " + meal : meal;
      toast("Meal logged 🍽");
    }
  }
  if (f.id === "health") Object.assign(record(), v);
  if (f.id === "reset") db.months[day.slice(0, 7)] = v;
  if (f.id === "settings") {
    db.name = v.name.trim();
    db.words[year()] = v.word.trim();
    page = 0;
  }
  if (save() && f.id !== "quick" && f.id !== "calquick") toast("Saved");
  render();
  if (f.id === "quick") $("#quick input").focus();
};
app.onchange = async (e) => {
  if (e.target.closest(".avatars")) {
    db.avatar = +e.target.value;
    save();
    $(".avatar").innerHTML = sticker(db.avatar);
    $(".identity .art").outerHTML = sticker(db.avatar);
    if (db.sound !== false) pop("mood");
    return;
  }
  if (e.target.id === "metric") {
    metric = e.target.value;
    if (db.sound !== false) pop("graph");
    render();
    return;
  }
  if (e.target.dataset.pref) {
    db[e.target.dataset.pref] = e.target.checked;
    document.body.classList.toggle("still", db.motion === false);
    save();
    $('[data-act="sound"]').outerHTML = soundButton();
    if (db.sound !== false) pop();
    return;
  }
  if (e.target.id !== "photo" || !e.target.files[0]) return;
  try {
    const img = await createImageBitmap(e.target.files[0]),
      c = document.createElement("canvas"),
      scale = Math.min(1, 850 / Math.max(img.width, img.height));
    c.width = img.width * scale;
    c.height = img.height * scale;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    db.photos.push(c.toDataURL("image/jpeg", 0.78));
    if (!save()) db.photos.pop();
    render();
  } catch {
    toast("Choose a supported image.");
  }
};
let drag;
app.ondragstart = (e) =>
  (drag = e.target.closest("[data-photo]")?.dataset.photo);
app.ondragover = (e) => e.preventDefault();
app.ondrop = (e) => {
  e.preventDefault();
  let dest = e.target.closest("[data-photo]")?.dataset.photo;
  if (dest != null && drag != null) {
    db.photos.splice(+dest, 0, db.photos.splice(+drag, 1)[0]);
    save();
    render();
  }
  drag = null;
};
// Freeze legacy records before the first edit to the shared habit list.
if (Object.values(db.days).some((r) => !r.habits)) save();
ranks.changed();
setInterval(rollover, 500);
document.addEventListener("visibilitychange", rollover);

if (
  !demo &&
  new URLSearchParams(location.search).get("landing") === "1"
) {
  // Shareable showcase page (local / standalone builds). Deployed builds
  // show the same landing above the sign-in form via cf-app.js.
  app.innerHTML = `<main class="landingPage">${landingHTML()}</main>`;
} else {
  render();
}
updateTime();
setInterval(updateTime, 500);
if (
  !cloud &&
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  location.protocol !== "file:"
)
  navigator.serviceWorker.register("./sw.js");

