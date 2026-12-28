const names = [
  "Penguin",
  "Droplet",
  "Book",
  "Lotus",
  "Star",
  "Moon",
  "Clock",
  "Sprout",
  "Cloud",
  "Dumbbell",
  "Headphones",
  "Mug",
];
export function sticker(n) {
  return `<span aria-hidden="true" class="art" style="background-position:${((n % 4) * 100) / 3}% ${Math.floor(n / 4) * 50}%"></span>`;
}
export function picker(selected) {
  return (
    '<fieldset><legend>Choose a buddy</legend><div class="picker">' +
    names
      .map(
        (name, n) =>
          `<label title="${name}"><input type="radio" name="art" value="${n}" aria-label="${name}" ${selected === n ? "checked" : ""}>${sticker(n)}</label>`,
      )
      .join("") +
    "</div></fieldset>"
  );
}
let context, snow;
// Shape a short burst of filtered noise into a soft footstep or a longer skid.
function powder(delay, length, pitch, volume) {
  if (!snow) {
    snow = context.createBuffer(
      1,
      Math.ceil(context.sampleRate * 0.4),
      context.sampleRate,
    );
    const data = snow.getChannelData(0);
    for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1;
  }
  const t = context.currentTime + delay;
  const source = context.createBufferSource();
  source.buffer = snow;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(pitch, t);
  filter.frequency.exponentialRampToValueAtTime(pitch * 0.38, t + length);
  const env = context.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(volume, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(filter).connect(env).connect(context.destination);
  source.start(t, 0, length);
}
// A short, pitch-bending bubble with a smooth attack and decay.
export function pop(type = "tap") {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    context ??= new C();
    if (context.state !== "running") context.resume().catch(() => {});
    const bubble = (start, end, length, delay, volume) => {
      const t = context.currentTime + delay;
      const osc = context.createOscillator(),
        env = context.createGain();
      osc.frequency.setValueAtTime(start, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + length * 0.55);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(volume, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(env).connect(context.destination);
      osc.start(t);
      osc.stop(t + length + 0.01);
    };
    if (type === "footsteps") {
      powder(0.075, 0.14, 1750, 0.082);
      powder(0.31, 0.15, 2350, 0.07);
    } else if (type === "climb") {
      bubble(420, 830, 0.125, 0, 0.065);
      powder(0, 0.095, 1500, 0.065);
      powder(0.1, 0.11, 1900, 0.055);
    } else if (type === "slideback") {
      bubble(780, 265, 0.26, 0, 0.055);
      powder(0, 0.3, 2600, 0.06);
    } else if (type === "milestone" || type === "summit") {
      // Short penguin chirp with an extra flutter of snow at the summit.
      bubble(490, 1320, 0.215, 0, 0.075);
      bubble(1190, 850, 0.18, 0.095, 0.058);
      if (type === "summit") {
        bubble(690, 1630, 0.31, 0.24, 0.062);
        bubble(1590, 1420, 0.26, 0.37, 0.035);
        powder(0.23, 0.37, 3300, 0.055);
      }
    } else if (type === "dot") bubble(925, 635, 0.083, 0, 0.052);
    else if (type === "year") {
      bubble(390, 680, 0.15, 0, 0.05);
      powder(0, 0.19, 1700, 0.047);
    } else if (type === "date") bubble(530, 760, 0.115, 0, 0.085);
    else if (type === "slide") bubble(320, 540, 0.145, 0, 0.06);
    else if (type === "goal") {
      bubble(610, 1130, 0.19, 0, 0.07);
      bubble(1150, 1650, 0.23, 0.08, 0.045);
    } else if (type === "start") bubble(250, 990, 0.22, 0, 0.085);
    else if (type === "graph") bubble(1000, 650, 0.19, 0, 0.055);
    else if (type === "flip") {
      bubble(380, 200, 0.09, 0, 0.07);
      bubble(540, 300, 0.09, 0.06, 0.06);
    } else if (type === "water") bubble(380, 1480, 0.22, 0, 0.105);
    else if (type === "win" || type === "finish") {
      bubble(520, 930, 0.18, 0, 0.09);
      bubble(830, 1350, 0.19, 0.085, 0.065);
      if (type === "finish") bubble(1100, 1750, 0.32, 0.19, 0.055);
    } else if (type === "mood") bubble(470, 790, 0.21, 0, 0.085);
    else bubble(690, 350, 0.095, 0, 0.065);
  } catch {
    /* Audio availability must never block a check-in. */
  }
}
export function burst(x, y, big = false) {
  if (
    !document.body.animate ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.body.classList.contains("still")
  )
    return;
  for (let n = 0; n < (big ? 32 : 10); n++) {
    const particle = document.createElement("b");
    particle.className = "spark";
    particle.textContent = n % 3 ? "✦" : "●";
    const angle = n * 2.4,
      distance = (big ? 105 : 42) * (1 + Math.random());
    particle.style.cssText =
      "left:" +
      x +
      "px;top:" +
      y +
      "px;color:" +
      ["#0b73ff", "#65c7ff", "#ffffff"][n % 3];
    document.body.append(particle);
    const dx = Math.cos(angle) * distance,
      dy = Math.sin(angle) * distance;
    const animation = particle.animate(
      [
        { transform: "scale(.3)" },
        {
          transform: "translate(" + dx + "px," + dy + "px) rotate(80deg)",
          opacity: 1,
          offset: 0.55,
        },
        {
          transform:
            "translate(" +
            dx * 1.2 +
            "px," +
            (dy + 46) +
            "px) rotate(160deg) scale(.2)",
          opacity: 0,
        },
      ],
      { duration: big ? 990 : 620, easing: "ease-out" },
    );
    animation.onfinish = () => particle.remove();
  }
}
