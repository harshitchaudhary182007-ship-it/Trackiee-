import { penguin } from "./pip.js";
import { burst, pop } from "./feedback.js";
import { sceneFxHTML } from "./scene.js";
import "./climb.css";

// Each trail follows its landscape in image coordinates. A section is one quarter.
const summit = {
  width: 1902,
  height: 827,
  flag: [1728, 278],
  stops: [
    [250, 676],
    [582, 610],
    [920, 536],
    [1250, 421],
    [1565, 338],
  ],
  curves: [
    [368, 707, 448, 610],
    [723, 618, 787, 522],
    [1054, 540, 1138, 408],
    [1371, 430, 1463, 338],
  ],
};
const lake = {
  width: 1448,
  height: 724,
  flag: [1272, 236],
  stops: [
    [354, 576],
    [536, 523],
    [743, 438],
    [945, 342],
    [1142, 274],
  ],
  curves: [
    [429, 579, 458, 524],
    [630, 526, 654, 438],
    [822, 441, 866, 342],
    [1015, 345, 1058, 274],
  ],
};
function trailPaths({ stops, curves }) {
  const route =
    "M" +
    stops[0] +
    " " +
    curves.map((control, k) => "C" + control + "," + stops[k + 1]).join(" ");
  return route;
}
function position(t, { stops, curves }) {
  const k = Math.min(3, Math.floor(t * 4)),
    v = t * 4 - k,
    u = 1 - v;
  return stops[k].map(
    (p, n) =>
      u ** 3 * p +
      3 * u * u * v * curves[k][n] +
      3 * u * v * v * curves[k][n + 2] +
      v ** 3 * stops[k + 1][n],
  );
}
const star = "M0-22 6-8 21-7 10 4 13 19 0 12 -13 19 -10 4 -21-7 -6-8Z";
const markers = (stops) =>
  stops
    .map(
      ([x, y], k) => `<g class="camp" transform="translate(${x} ${y})">
<circle r="32" cy="6" fill="#2867b4" opacity=".18"/><circle r="32" fill="white" stroke="white" stroke-width="6"/><circle class="medal" r="29"/><path d="${star}" fill="white"/>
<text y="93" text-anchor="middle" fill="#2d588e" font-weight="700" font-size="45">${k * 25}%</text></g>`,
    )
    .join("");
const snowfall = Array.from(
  { length: 26 },
  (_, j) =>
    `<circle cx="${(j * 337) % 1900}" cy="${(j * 147) % 538}" r="${3 + (j % 6)}" style="animation-delay:-${j * 0.6}s;animation-duration:${5 + (j % 5)}s"/>`,
).join("");
export function climbScene(daily = false) {
  const ridge = daily ? lake : summit,
    route = trailPaths(ridge);
  return `<div class="snowScene ${daily ? "lakeScene" : ""}">
${daily ? '<div class="lakeArt"></div>' : ""}
${sceneFxHTML}
<svg class="landscape" viewBox="0 0 ${ridge.width} ${ridge.height}" aria-hidden="true">
<g fill="white" class="flurries">${snowfall}</g>
<path d="${route}" stroke="white" stroke-width="27" fill="none" stroke-linecap="round"/>
<path d="${route}" stroke="#75ace8" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="12 26"/>
<path class="trackLine" d="${route}" stroke="#0872f7" stroke-width="14" fill="none" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
${markers(ridge.stops)}
<g transform="translate(${ridge.flag.join(" ")}) scale(${daily ? 0.79 : 1})">
<ellipse rx="55" ry="10" fill="#326fbb" opacity=".23"/>
<path d="M0 0v-187" stroke="#15498f" stroke-width="12" stroke-linecap="round"/>
<circle cy="-186" r="12" fill="#11468b"/>
<g class="flag"><path d="M4 -172Q70 -190 135 -151L96 -115L133 -68Q61 -105 4 -82Z" fill="#0467ed" stroke="#effaff" stroke-width="5"/>
<path d="${star}" fill="white" transform="translate(53 -130) scale(1.35)"/></g>
</g></svg>
<button type="button" data-act="pip" class="walker" aria-label="Say hello to Pip" title="Say hello to Pip">${penguin}</button>
${daily ? '<span role="status" class="pipMessage"></span>' : ""}
</div>`;
}
export function elevation(goals) {
  if (!goals.length) return 0;
  return (
    goals.reduce((s, g) => s + Math.min(1, g.amount / g.target), 0) /
    goals.length
  );
}
export function percent(n) {
  return n >= 1 ? 100 : Math.min(99, Math.round(n * 100));
}
function setLocation(scene, p) {
  const ridge = scene.classList.contains("lakeScene") ? lake : summit;
  const [x, y] = position(p, ridge),
    walker = scene.querySelector(".walker");
  walker.style.left = (100 * x) / ridge.width + "%";
  walker.style.top = (100 * y) / ridge.height + "%";
  // Lean into the slope (round 6): Pip tilts with the trail angle so
  // he reads as climbing the hill, not pasted over it. The scene box
  // is wider than tall, so correct the angle for aspect.
  const [nx, ny] = position(Math.min(1, p + 0.01), ridge),
    slope = Math.atan2(
      ((y - ny) / ridge.height) * scene.clientHeight,
      ((nx - x) / ridge.width) * scene.clientWidth,
    );
  walker.style.setProperty(
    "--pip-tilt",
    (-Math.max(0, Math.min(0.42, slope)) * 0.32 * (180 / Math.PI)).toFixed(2) +
      "deg",
  );
  scene.dataset.level = p;
  // Match each curve length to the section traveled.
  const trail = scene.querySelector(".trackLine");
  const distance = ridge.lengths;
  if (!distance) {
    let sum = 0,
      last = position(0, ridge);
    ridge.lengths = [0];
    for (let n = 1; n <= 100; n++) {
      const next = position(n / 100, ridge);
      sum += Math.hypot(next[0] - last[0], next[1] - last[1]);
      last = next;
      ridge.lengths.push(sum);
    }
    ridge.lengths = ridge.lengths.map((n) => n / sum);
  }
  const q = p * 100,
    k = Math.floor(q);
  trail.style.strokeDashoffset =
    1 -
    (ridge.lengths[k] +
      (q - k) * ((ridge.lengths[k + 1] ?? 1) - ridge.lengths[k]));
  scene
    .querySelectorAll(".camp")
    .forEach((camp, j) => camp.classList.toggle("reached", p * 4 >= j));
  scene.classList.toggle("atPeak", p === 1);
}
const mutedMotion = () =>
  document.body.classList.contains("still") ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
let frame, reset, restore;
export function stopClimb() {
  cancelAnimationFrame(frame);
  clearTimeout(reset);
  clearTimeout(restore);
}
export function wave(scene, sound, peak = false) {
  if (sound) pop(peak ? "summit" : "milestone");
  const el = scene.querySelector(".walker");
  el.classList.remove("waving");
  void el.offsetWidth;
  el.classList.add("waving");
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height * 0.45, peak);
}
export function placeClimber(t) {
  const scene = document.querySelector(".snowScene");
  if (scene) setLocation(scene, t);
}
export function travel({
  from,
  to,
  db,
  preview = false,
  complete = false,
  dailyStep = false,
}) {
  stopClimb();
  const scene = document.querySelector(".snowScene");
  if (!scene) return;
  const target = preview ? 1 : to;
  const dailyScene = scene.classList.contains("lakeScene");
  const backwards = target < from;
  const celebration =
    target === 1 || complete || Math.floor(target * 4) > Math.floor(from * 4);
  const control = document.querySelector('[data-act="preview"]');
  const sound = (type) => {
    if (db.sound !== false) pop(type);
  };
  if (preview) {
    control.querySelector("span").textContent = "Stop preview";
    scene.classList.add("previewing");
  }
  scene.dataset.sounded = "0";
  const r = scene.getBoundingClientRect();
  if (!preview && (r.bottom < r.height * 0.68 || r.top > innerHeight * 0.7)) {
    if (!scene.classList.contains("lakeScene")) {
      const spacer = document.createElement("div");
      spacer.style.cssText = "width:100%;aspect-ratio:1902/827";
      scene.after(spacer);
      scene.spacer = spacer;
    }
    scene.classList.add("miniClimb");
  }
  scene.classList.toggle("returning", backwards);
  const duration = mutedMotion()
    ? 0
    : preview
      ? 3400
      : Math.min(2200, 680 + Math.abs(target - from) * 1750);
  let start,
    last = 0;
  setLocation(scene, from);
  scene.classList.add("hiking");
  if (duration || !celebration)
    sound(backwards ? "slideback" : dailyStep ? "footsteps" : "climb");
  function move(now) {
    if (!scene.isConnected) return;
    start ??= now;
    const t = duration ? Math.min((now - start) / duration, 1) : 1;
    // Quintic smootherstep: gentle start, fluid middle, soft landing.
    const eased = t * t * t * (t * (t * 6 - 15) + 10);
    const p = t === 1 ? target : from + (target - from) * eased;
    setLocation(scene, p);
    if (!backwards && now - start - last > 480 && t < 0.88) {
      sound(
        preview && Math.floor(p * 4) > Math.floor(+(scene.dataset.sounded || 0))
          ? "milestone"
          : "climb",
      );
      scene.dataset.sounded = Math.floor(p * 4);
      last = now - start;
    }
    if (t < 1) {
      frame = requestAnimationFrame(move);
      return;
    }
    scene.classList.remove("hiking", "returning");
    if (celebration) wave(scene, db.sound !== false, target === 1);
    restore = setTimeout(() => {
      scene.spacer?.remove();
      scene.classList.remove("miniClimb");
    }, 1100);
    if (preview)
      reset = setTimeout(() => {
        if (!scene.isConnected) return;
        scene.classList.remove("previewing");
        setLocation(scene, to);
        control.querySelector("span").textContent = "Preview climb";
        if (dailyScene)
          control.setAttribute("aria-label", "Preview daily climb");
      }, 1300);
  }
  frame = requestAnimationFrame(move);
}
