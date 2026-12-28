// Round 4: font + theme system (palettes, day/night/auto, backgrounds).
//
// One source of truth for appearance state: { theme, mode, bg }.
// - In the app/demo, main.js registers a db-backed getter/setter, so
//   choices persist in db.theme + db.appearance (demo writes only to the
//   isolated demo storage — real data is never touched from the demo).
// - On the landing/sign-in gate (no db yet), choices persist in a small
//   localStorage mirror that also lets index.html paint the right theme
//   before first render (no flash) and is adopted by the app on load.
// The picker sheet is appended to <body>, outside #app, so app re-renders
// never close it and live preview is instant.

import { SCENE_CHOICES, updateScene, uiModeFor } from "./scene.js";

export const APPEARANCE_KEY = "trackiee-appearance-v1";
export { SCENE_CHOICES };

export const THEMES = [
  { id: "trackiee", name: "Trackiee Blue", swatch: "linear-gradient(135deg,#4cc8ff,#076bef)" },
  { id: "sunrise", name: "Sunrise", swatch: "linear-gradient(135deg,#ffb020,#ff6b6b)" },
  { id: "forest", name: "Forest", swatch: "linear-gradient(135deg,#34d399,#047857)" },
  { id: "lavender", name: "Lavender", swatch: "linear-gradient(135deg,#c4b5fd,#7c3aed)" },
  { id: "midnight", name: "Midnight", swatch: "linear-gradient(135deg,#475569,#0b1226)" },
  { id: "peach", name: "Peach", swatch: "linear-gradient(135deg,#ffc4a3,#f43f5e)" },
  { id: "mint", name: "Mint", swatch: "linear-gradient(135deg,#5eead4,#0d9488)" },
  { id: "rose", name: "Rose", swatch: "linear-gradient(135deg,#fda4af,#db2777)" },
  { id: "mono", name: "Mono", swatch: "linear-gradient(135deg,#e2e8f0,#334155)" },
];

export const MODES = [
  { id: "day", name: "Day", icon: "☀️" },
  { id: "night", name: "Night", icon: "🌙" },
  { id: "auto", name: "Auto", icon: "◐" },
];

export const BACKGROUNDS = [
  { id: "mountain", name: "Mountain" },
  { id: "aurora", name: "Aurora" },
  { id: "sunset", name: "Sunset sky" },
  { id: "snow", name: "Snow peaks" },
  { id: "starry", name: "Starry night" },
  { id: "minimal", name: "Minimal" },
];

const pick = (list, id, fallback) =>
  list.some((x) => x.id === id) ? id : fallback;

export function normalizeAppearance(state = {}) {
  return {
    theme: pick(THEMES, state.theme, "trackiee"),
    // Round 6: Auto is the default — the clock drives scene + UI,
    // the user never has to change anything.
    mode: pick(MODES, state.mode, "auto"),
    bg: pick(BACKGROUNDS, state.bg, "mountain"),
    // Round 5: hero-scene preview override; "auto" = real clock.
    scene: pick(SCENE_CHOICES, state.scene, "auto"),
    // Round 7: hour scrubbed by dragging the sun/moon (null = clock).
    scrub:
      Number.isFinite(state.scrub) && state.scrub >= 0 && state.scrub < 24
        ? state.scrub
        : null,
  };
}

// Effective UI day/night always matches the displayed scene
// (round 6): Auto follows the clock, a scene preview brings its
// matching UI with it, Starry/Night are night, Day is day.
export const effectiveMode = (mode, bg, scene = "auto", scrub = null) =>
  uiModeFor({ mode: mode || "auto", bg, scene, scrub });

export function readMirror() {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY);
    return raw ? normalizeAppearance(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeMirror(state) {
  try {
    localStorage.setItem(
      APPEARANCE_KEY,
      JSON.stringify(normalizeAppearance(state)),
    );
  } catch {}
}

// Apply to <html> dataset; CSS variables in appearance.css do the rest.
// Returns the normalized state plus the effective day/night mode.
export function applyAppearance(state, { mirror = false } = {}) {
  const s = normalizeAppearance(state);
  const eff = effectiveMode(s.mode, s.bg, s.scene, s.scrub);
  const root = document.documentElement;
  root.dataset.theme = s.theme;
  root.dataset.mode = eff;
  root.dataset.modeChoice = s.mode;
  root.dataset.bg = s.bg;
  root.dataset.sceneChoice = s.scene;
  if (s.scrub != null) root.dataset.scrubHour = String(s.scrub);
  else delete root.dataset.scrubHour;
  updateScene(); // living hero scene follows mode/bg/override instantly
  root.style.colorScheme = eff === "night" ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = eff === "night" ? "#0a1628" : "#edf5ff";
  if (mirror) writeMirror(s);
  return { ...s, effective: eff };
}

// Back-compat with round 2/3 callers.
export function applyTheme(id) {
  const root = document.documentElement;
  return applyAppearance({
    theme: id,
    mode: root.dataset.modeChoice || "day",
    bg: root.dataset.bg || "mountain",
    scene: root.dataset.sceneChoice || "auto",
    scrub:
      root.dataset.scrubHour != null
        ? parseFloat(root.dataset.scrubHour)
        : null,
  }).theme;
}

// ---------- Theme button + picker sheet ----------

const paletteIcon = `<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><circle cx="13.5" cy="6.5" r="1" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`;

// Round 6: labelled pill — an unlabelled icon was too easy to miss.
export const themeButtonHTML = (cls = "") =>
  `<button type="button" class="appearBtn ${cls}" data-appear-open aria-label="Theme, day/night and background" title="Theme">${paletteIcon}<span>Theme</span></button>`;

// Registered by main.js (db-backed). Defaults to the landing mirror.
let handler = null;
export function registerAppearance(h) {
  handler = h;
}
const getState = () =>
  normalizeAppearance(
    handler?.get?.() ??
      readMirror() ?? {
        theme: document.documentElement.dataset.theme,
        mode: document.documentElement.dataset.modeChoice,
        bg: document.documentElement.dataset.bg,
        scene: document.documentElement.dataset.sceneChoice,
      },
  );
const setState = (s) => {
  if (handler?.set) handler.set(normalizeAppearance(s));
  else applyAppearance(s, { mirror: true });
};

let overlay = null;
function sheetHTML(s) {
  const modeBtns = MODES.map(
    (m) =>
      `<button type="button" class="appearMode${s.mode === m.id ? " chosen" : ""}" data-appear-set="mode:${m.id}" aria-pressed="${s.mode === m.id}"><span aria-hidden="true">${m.icon}</span>${m.name}</button>`,
  ).join("");
  const themeBtns = THEMES.map(
    (t) =>
      `<button type="button" class="appearTheme${s.theme === t.id ? " chosen" : ""}" data-appear-set="theme:${t.id}" aria-pressed="${s.theme === t.id}" aria-label="Use ${t.name} theme"><span class="themeSwatch" style="background:${t.swatch}"></span>${t.name}${s.theme === t.id ? " ✓" : ""}</button>`,
  ).join("");
  const sceneBtns = SCENE_CHOICES.map(
    (c) =>
      `<button type="button" class="appearMode${s.scene === c.id ? " chosen" : ""}" data-appear-set="scene:${c.id}" aria-pressed="${s.scene === c.id}"><span aria-hidden="true">${c.icon}</span>${c.name}</button>`,
  ).join("");
  const bgBtns = BACKGROUNDS.map(
    (b) =>
      `<button type="button" class="appearBg${s.bg === b.id ? " chosen" : ""}" data-appear-set="bg:${b.id}" aria-pressed="${s.bg === b.id}" aria-label="Use ${b.name} background"><span class="bgPrev bgPrev-${b.id}" aria-hidden="true"></span>${b.name}${s.bg === b.id ? " ✓" : ""}</button>`,
  ).join("");
  return `<section class="appearSheet" role="dialog" aria-modal="true" aria-label="Theme studio">
    <div class="appearHead"><div><strong>🎨 Theme studio</strong><small>Changes apply instantly — Pip stays Pip.</small></div>
    <button type="button" class="appearClose" data-appear-close aria-label="Close theme studio">✕</button></div>
    <h3>Day / Night</h3><div class="appearModes">${modeBtns}</div>
    <h3>Theme</h3><div class="appearThemes">${themeBtns}</div>
    <h3>Background</h3><div class="appearBgs">${bgBtns}</div>
    <h3>Mountain scene</h3><div class="appearModes appearScenes">${sceneBtns}</div>
    <small class="appearHint">Auto follows your clock on its own — dawn, afternoon, evening, then moon &amp; stars, with the whole app matching. Or hold the sun/moon in the hero and drag it to scrub the sky; double-tap it (or pick Auto here) to return to real time.</small>
  </section>`;
}

function openSheet() {
  closeSheet(true);
  overlay = document.createElement("div");
  overlay.className = "appearOverlay";
  overlay.innerHTML = sheetHTML(getState());
  document.body.append(overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));
  overlay.querySelector("[data-appear-close]")?.focus();
}
function closeSheet(silent = false) {
  if (!overlay) return;
  overlay.remove();
  overlay = null;
  if (!silent) handler?.onClose?.();
}

if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-appear-open]")) return openSheet();
    if (!overlay) return;
    if (e.target === overlay || e.target.closest("[data-appear-close]"))
      return closeSheet();
    const btn = e.target.closest("[data-appear-set]");
    if (!btn) return;
    const [kind, value] = btn.dataset.appearSet.split(":");
    const next = { ...getState(), [kind]: value };
    // Picking a mode/scene (incl. Auto) ends any sun-drag preview.
    if (kind === "mode" || kind === "scene") next.scrub = null;
    setState(next); // live preview: CSS variables flip immediately
    overlay.innerHTML = sheetHTML(normalizeAppearance(next));
  });
  // Round 7: sun/moon drag finished (or reset) in scene.js.
  document.addEventListener("trackiee-scrub", (e) => {
    setState({ ...getState(), scrub: e.detail?.hour ?? null });
    if (overlay) overlay.innerHTML = sheetHTML(getState());
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSheet();
  });
  // Auto follows the clock (scene.js re-checks every minute and
  // flips scene + UI together); system scheme changes just refresh.
  if (typeof matchMedia === "function") {
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.(
      "change",
      () => updateScene(),
    );
  }
  // Landing/gate: reflect the saved mirror as soon as we load.
  // (Demo/app: main.js re-applies from db right after, overriding this.)
  const mirror = readMirror();
  if (mirror) applyAppearance(mirror);
}
