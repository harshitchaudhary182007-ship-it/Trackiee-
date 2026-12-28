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
  const systemNight =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-color-scheme: dark)").matches;
  const nightUI =
    state.bg === "starry" ||
    state.mode === "night" ||
    (state.mode === "auto" && systemNight);
  if (nightUI) return phaseForHour(h) === "night" ? h : 22.2;
  if (state.mode === "day") {
    // Daylight clamp: keep real dawn/sunset, never deep night.
    return h >= 5 && h < 19.5 ? h : 10.5;
  }
  return h; // Auto + light system: real local time.
}

// Hourly keyframes for the scene grade. Values interpolate linearly
// (wrapping past midnight) so colours drift minute by minute.
//   sky:  [r,g,b,a] top-of-sky tint overlay
//   dim:  navy overlay opacity (night fall)
//   warm: golden overlay opacity (dawn/sunset glow)
//   stars: star layer opacity
//   bright/sat/hue: filter applied to the artwork itself
const KEYS = [
  // h     sky                 dim   warm  stars bright sat   hue
  [0, [10, 22, 52, 0.38], 0.38, 0, 1, 0.72, 0.85, -6],
  [4.5, [12, 24, 56, 0.38], 0.38, 0, 1, 0.72, 0.85, -6],
  [5.5, [70, 60, 110, 0.3], 0.22, 0.12, 0.55, 0.8, 0.92, -4],
  [6.6, [255, 150, 120, 0.22], 0.04, 0.3, 0.12, 0.96, 1.08, 4],
  [8, [120, 190, 255, 0.14], 0, 0.1, 0, 1.02, 1.04, 0],
  [12, [90, 180, 255, 0.06], 0, 0.03, 0, 1.05, 1.05, 0],
  [15, [110, 190, 255, 0.08], 0, 0.08, 0, 1.04, 1.05, 1],
  [17, [255, 180, 110, 0.2], 0.04, 0.24, 0, 1.0, 1.08, 3],
  [18.3, [255, 105, 85, 0.32], 0.08, 0.4, 0.18, 0.94, 1.12, 6],
  [19.5, [60, 50, 110, 0.34], 0.26, 0.14, 0.7, 0.8, 0.92, -4],
  [21, [10, 22, 52, 0.38], 0.38, 0, 1, 0.72, 0.85, -6],
  [24, [10, 22, 52, 0.38], 0.38, 0, 1, 0.72, 0.85, -6],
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
  };
}

// Sun arc across daylight (05:30–19:30), moon arc across the night.
// Positions are % of the scene box; y is height from the top.
export function orbAt(h) {
  if (h >= 5.5 && h <= 19.5) {
    const p = (h - 5.5) / 14;
    return {
      orb: "sun",
      x: 7 + 86 * p,
      y: 47 - Math.sin(Math.PI * p) * 35,
      // Sun swells + reddens near the horizon.
      warmth: 1 - Math.sin(Math.PI * p),
    };
  }
  const p = (h >= 19.5 ? h - 19.5 : h + 4.5) / 9.5;
  return {
    orb: "moon",
    x: 12 + 76 * p,
    y: 40 - Math.sin(Math.PI * p) * 27,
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
  const s = computeScene(
    {
      mode: root.dataset.modeChoice || "day",
      bg: root.dataset.bg || "mountain",
      scene: root.dataset.sceneChoice || "auto",
    },
    now,
  );
  root.dataset.phase = s.phase;
  root.dataset.orb = s.orb;
  const [r, g, b, a] = s.sky.map((v, i) => (i < 3 ? Math.round(v) : v));
  const style = root.style;
  style.setProperty("--orb-x", s.x.toFixed(2) + "%");
  style.setProperty("--orb-y", s.y.toFixed(2) + "%");
  style.setProperty("--orb-warmth", s.warmth.toFixed(3));
  style.setProperty("--scene-sky", `rgba(${r},${g},${b},${a.toFixed(3)})`);
  style.setProperty("--scene-dim", s.dim.toFixed(3));
  style.setProperty("--scene-warm", s.warm.toFixed(3));
  style.setProperty("--scene-stars", s.stars.toFixed(3));
  style.setProperty(
    "--scene-filter",
    `brightness(${s.bright.toFixed(3)}) saturate(${s.sat.toFixed(3)}) hue-rotate(${s.hue.toFixed(1)}deg)`,
  );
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
  window.__trackieeScene = { computeScene, updateScene, phaseForHour };
}
