// Round 5: living hero scene — the mountain/Pip artwork now follows
// the time of day. The sun arcs across the hero, sets into a sunset,
// and hands over to a moon + stars at night; dawn brings it back.
//
// How it works:
// - appearance.js owns the choice state { theme, mode, bg, scene } and
//   mirrors it onto <html> dataset; this module reads that dataset,
//   computes the current phase from the local clock, and writes CSS
//   variables (--orb-x/--orb-y, sky tint, dim/warm overlays, art
//   filter) plus data-phase/data-orb on <html>. scene.css renders the
//   overlays inside every .snowScene (Today hero, demo, Goals climb).
// - Tint/filter values are interpolated between hourly keyframes, so
//   the scene drifts continuously instead of jumping between phases.
// - Recomputed every minute and when the tab becomes visible again;
//   the timer pauses while hidden (battery-friendly).
//
// Mode rules (documented in CHANGES.md):
// - Scene override (Theme studio "Scene" row) wins over everything —
//   it exists so Harshit can preview/demo any phase on demand.
// - Night mode (or Starry bg) -> night scene with moon, any clock.
// - Day mode -> the clock clamped into daylight: dawn/sunset still
//   show at their real hours, but deep night becomes a bright morning.
// - Auto -> real local-time phases; if the system is in dark mode the
//   UI is night, so the scene is night too (they stay consistent).

export const SCENE_CHOICES = [
  { id: "auto", name: "Auto", icon: "🕐" },
  { id: "dawn", name: "Dawn", icon: "🌅" },
  { id: "day", name: "Day", icon: "☀️" },
  { id: "sunset", name: "Sunset", icon: "🌇" },
  { id: "night", name: "Night", icon: "🌙" },
];

// Representative clock hour for each manual preview override.
const OVERRIDE_HOUR = { dawn: 6.6, day: 13, sunset: 18.3, night: 22.2 };

export function phaseForHour(h) {
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 19.5) return "sunset";
  return "night";
}

// Resolve which clock hour the scene should render for a given
// appearance state. `now` is injectable for tests.
export function sceneHour(state = {}, now = new Date()) {
  if (OVERRIDE_HOUR[state.scene] != null) return OVERRIDE_HOUR[state.scene];
  const h = now.getHours() + now.getMinutes() / 60;
  if (state.bg === "starry" || state.mode === "night")
    return phaseForHour(h) === "night" ? h : 22.2;
  if (state.mode === "day") {
    // Daylight clamp: keep real dawn/sunset, never deep night.
    return h >= 5 && h < 19.5 ? h : 10.5;
  }
  return h; // Auto (the default): real local time, nothing to set.
}

// The UI day/night that MATCHES the displayed scene. This is the
// round-6 fix: a previewed night scene brings night surfaces with
// it, and Auto flips the whole app by the clock.
export function uiModeFor(state = {}, now = new Date()) {
  return phaseForHour(sceneHour(state, now)) === "night" ? "night" : "day";
}

// Greeting word coherent with the displayed phase (preview included).
export function greetingFor(state = {}, now = new Date()) {
  const hour = sceneHour(state, now);
  const phase = phaseForHour(hour);
  if (phase === "dawn" || phase === "morning") return "morning";
  if (phase === "afternoon") return "afternoon";
  if (phase === "sunset") return "evening";
  return hour >= 21 || hour < 5 ? "night" : "evening";
}

// Hourly keyframes for the scene grade. Values interpolate linearly
// (wrapping past midnight) so colours drift minute by minute.
//   sky:  [r,g,b,a] top-of-sky tint overlay
//   dim:  navy overlay opacity (night fall)
//   warm: golden overlay opacity (dawn/sunset glow)
//   stars: star layer opacity
//   bright/sat/hue: filter applied to the artwork itself
const KEYS = [
  // h     sky                 dim   warm  stars bright sat   hue  edgeTop        edgeLow
  [0, [16, 32, 78, 0.34], 0.42, 0, 1, 0.74, 0.95, -6, [11, 24, 52], [18, 38, 70]],
  [4.5, [18, 34, 80, 0.34], 0.42, 0, 1, 0.74, 0.95, -6, [12, 26, 55], [20, 40, 72]],
  [5.5, [96, 74, 138, 0.34], 0.24, 0.18, 0.5, 0.84, 0.98, -3, [88, 72, 128], [196, 150, 160]],
  [6.6, [255, 140, 105, 0.3], 0.03, 0.42, 0.08, 0.98, 1.12, 5, [248, 176, 146], [252, 222, 198]],
  [8, [110, 185, 255, 0.16], 0, 0.12, 0, 1.03, 1.06, 0, [164, 214, 255], [226, 243, 255]],
  [12, [80, 175, 255, 0.08], 0, 0.04, 0, 1.06, 1.07, 0, [146, 204, 255], [222, 242, 255]],
  [15, [100, 185, 255, 0.1], 0, 0.1, 0, 1.05, 1.08, 1, [152, 206, 252], [228, 240, 252]],
  [17, [255, 170, 95, 0.26], 0.03, 0.34, 0, 1.01, 1.12, 4, [250, 188, 132], [252, 224, 196]],
  [18.3, [255, 95, 75, 0.4], 0.1, 0.55, 0.16, 0.96, 1.18, 7, [244, 138, 108], [250, 198, 168]],
  [19.5, [72, 58, 128, 0.38], 0.28, 0.16, 0.72, 0.82, 0.96, -4, [52, 52, 104], [92, 84, 128]],
  [21, [16, 32, 78, 0.34], 0.42, 0, 1, 0.74, 0.95, -6, [11, 24, 52], [18, 38, 70]],
  [24, [16, 32, 78, 0.34], 0.42, 0, 1, 0.74, 0.95, -6, [11, 24, 52], [18, 38, 70]],
];

function gradeAt(h) {
  let a = KEYS[KEYS.length - 2],
    b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (h >= KEYS[i][0] && h <= KEYS[i + 1][0]) {
      a = KEYS[i];
      b = KEYS[i + 1];
      break;
    }
  }
  const t = b[0] === a[0] ? 0 : (h - a[0]) / (b[0] - a[0]);
  const mix = (x, y) => x + (y - x) * t;
  return {
    sky: a[1].map((v, i) => mix(v, b[1][i])),
    dim: mix(a[2], b[2]),
    warm: mix(a[3], b[3]),
    stars: mix(a[4], b[4]),
    bright: mix(a[5], b[5]),
    sat: mix(a[6], b[6]),
    hue: mix(a[7], b[7]),
    edge: a[8].map((v, i) => mix(v, b[8][i])),
    edgeLow: a[9].map((v, i) => mix(v, b[9][i])),
  };
}

// Sun arc across daylight (05:30–19:30), moon arc across the night.
// Positions are % of the scene box; y is height from the top.
export function orbAt(h) {
  if (h >= 5.5 && h <= 19.5) {
    const p = (h - 5.5) / 14;
    return {
      orb: "sun",
      // Arc starts right of the greeting copy so the dawn sun
      // rises over the mountains, not behind the headline.
      x: 19 + 73 * p,
      y: 50 - Math.sin(Math.PI * p) * 29,
      // Sun swells + reddens near the horizon.
      warmth: 1 - Math.sin(Math.PI * p),
    };
  }
  const p = (h >= 19.5 ? h - 19.5 : h + 4.5) / 9.5;
  return {
    orb: "moon",
    x: 20 + 68 * p,
    y: 43 - Math.sin(Math.PI * p) * 25,
    warmth: 0,
  };
}

export function computeScene(state = {}, now = new Date()) {
  const hour = sceneHour(state, now);
  return { hour, phase: phaseForHour(hour), ...orbAt(hour), ...gradeAt(hour) };
}

export function updateScene(now = new Date()) {
  if (typeof document === "undefined") return null;
  const root = document.documentElement;
  const state = {
    mode: root.dataset.modeChoice || "auto",
    bg: root.dataset.bg || "mountain",
    scene: root.dataset.sceneChoice || "auto",
  };
  const s = computeScene(state, now);
  root.dataset.phase = s.phase;
  root.dataset.orb = s.orb;
  root.dataset.sceneHour = s.hour.toFixed(2);
  // Scene and UI always agree (round 6): previewing Night brings
  // night surfaces; Auto flips the whole app by the clock.
  const ui = s.phase === "night" ? "night" : "day";
  if (root.dataset.mode !== ui) root.dataset.mode = ui;
  root.style.colorScheme = ui === "night" ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = ui === "night" ? "#0a1628" : "#edf5ff";
  const greet = document.querySelector(".homeCopy h1");
  if (greet)
    greet.textContent = greet.textContent.replace(
      /^Good (morning|afternoon|evening|night)/,
      "Good " + greetingFor(state, now),
    );
  const [r, g, b, a] = s.sky.map((v, i) => (i < 3 ? Math.round(v) : v));
  const rgb = (c) => `rgb(${c.map((v) => Math.round(v)).join(",")})`;
  const style = root.style;
  style.setProperty("--orb-x", s.x.toFixed(2) + "%");
  style.setProperty("--orb-y", s.y.toFixed(2) + "%");
  style.setProperty("--orb-warmth", s.warmth.toFixed(3));
  style.setProperty("--scene-sky", `rgba(${r},${g},${b},${a.toFixed(3)})`);
  style.setProperty("--scene-dim", s.dim.toFixed(3));
  style.setProperty("--scene-warm", s.warm.toFixed(3));
  style.setProperty("--scene-stars", s.stars.toFixed(3));
  style.setProperty("--scene-edge", rgb(s.edge));
  style.setProperty("--scene-edge-low", rgb(s.edgeLow));
  style.setProperty(
    "--scene-filter",
    `brightness(${s.bright.toFixed(3)}) saturate(${s.sat.toFixed(3)}) hue-rotate(${s.hue.toFixed(1)}deg)`,
  );
  // Pip is graded with the scene (warm at sunset, moonlit at night)
  // so he belongs in the picture instead of sitting on top of it.
  style.setProperty(
    "--pip-filter",
    `brightness(${(0.58 + 0.44 * s.bright).toFixed(3)}) saturate(${s.sat.toFixed(3)}) sepia(${(s.warm * 0.5).toFixed(3)}) hue-rotate(${(s.hue * 1.1).toFixed(1)}deg)`,
  );
  style.setProperty("--pip-shadow", (0.32 + s.dim * 0.5).toFixed(3));
  return s;
}

// Overlay markup injected inside every climb scene (climb.js).
// Layers sit above the artwork, below the SVG trail + Pip, so text,
// markers and Pip stay readable in every phase. pointer-events:none.
export const sceneFxHTML = `<div class="sceneFx" aria-hidden="true"><i class="sceneSky"></i><i class="sceneDim"></i><i class="sceneWarm"></i><i class="sceneAurora"></i><i class="sceneStars"></i><i class="sceneHaze"></i><i class="sceneOrb"></i><i class="sceneGlow"></i></div>`;

if (typeof document !== "undefined") {
  updateScene();
  let timer = null;
  const start = () => {
    stop();
    timer = setInterval(() => updateScene(), 60000);
  };
  const stop = () => timer && clearInterval(timer);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else {
      updateScene();
      start();
    }
  });
  start();
  // Exposed for headless tests / debugging; harmless in production.
  window.__trackieeScene = { computeScene, updateScene, phaseForHour, uiModeFor, greetingFor };
}
