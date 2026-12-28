// Round 8: reel-style bento dashboard (layout inspiration only).
// Everything here reads/writes the SAME db records the rest of
// Trackiee already uses (days[].water/sleep/steps/workout/meals/
// mood/focus/journal, goals, planner reviews) — no parallel state.

const num = (v) => (Number.isFinite(+v) ? +v : 0);

// Honest XP from real history: every tick, task, glass, focus
// session, journal, review and goal step already logged counts.
export function xpStats(db) {
  let habits = 0,
    tasks = 0,
    water = 0,
    focus = 0,
    journal = 0;
  for (const r of Object.values(db.days || {})) {
    habits += r.done?.length || 0;
    tasks += (r.tasks || []).filter((t) => t.done).length;
    water += Math.min(8, num(r.water));
    focus += num(r.focus);
    if (r.journal?.trim()) journal++;
  }
  const reviews = Object.keys(db.planner?.reviews || {}).length;
  const goalPct = (db.goals || []).reduce(
    (s, g) => s + (g.target ? Math.min(1, num(g.amount) / g.target) : 0),
    0,
  );
  const parts = [
    ["Habits", habits * 10],
    ["Tasks", tasks * 8],
    ["Water", water * 2],
    ["Focus", Math.floor(focus / 5) * 2],
    ["Journal", journal * 5],
    ["Reviews", reviews * 25],
    ["Goals", Math.round(goalPct * 100)],
  ];
  const xp = parts.reduce((s, [, v]) => s + v, 0);
  // Level curve: level L starts at 100*(L-1)^2 XP.
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const floor = 100 * (level - 1) ** 2;
  const ceil = 100 * level ** 2;
  return {
    xp,
    level,
    parts: parts.filter(([, v]) => v > 0),
    into: xp - floor,
    span: ceil - floor,
    toNext: ceil - xp,
    pct: Math.min(100, Math.round(((xp - floor) / (ceil - floor)) * 100)),
  };
}

const eyebrow = (t) => `<span class="bEyebrow">${t}</span>`;

export function waterCard(ctx) {
  const { record, btn, i, vessel, locked } = ctx;
  const w = Math.min(8, Math.max(0, num(record().water)));
  return `<section class="panel bCard bWater" aria-label="Water intake">
    <div class="bHead">${eyebrow("💧 Hydration")}<small>${w >= 8 ? "Summit reached!" : 8 - w + " to go"}</small></div>
    <div class="bWaterBody">
      ${btn(w >= 8 ? "sipminus" : "sipplus", vessel(w / 8), "bGlass", w >= 8 ? "Remove one glass" : "Pour a glass")}
      <div class="bWaterSide">
        <strong class="bBig">${w}<small>/8 glasses</small></strong>
        <div class="bDots" aria-hidden="true">${Array.from({ length: 8 }, (_, j) => `<i class="${j < w ? "on" : ""}"></i>`).join("")}</div>
        ${locked() ? "" : `<div class="bStepRow">
          <button type="button" data-act="sipminus" class="bStep" aria-label="Remove a glass">${i("Minus", 16)}</button>
          ${btn("sipplus", w >= 8 ? i("Check", 16) + " Complete" : "+ Pour a glass", "primary bPour")}
          <button type="button" data-act="sipplus" class="bStep" aria-label="Add a glass">${i("Plus", 16)}</button>
        </div>`}
      </div>
    </div>
  </section>`;
}

export function sleepCard(ctx) {
  const { record, i, locked } = ctx;
  const hours = Math.min(12, Math.max(0, num(record().sleep)));
  const goal = 8;
  const pct = Math.min(1, hours / goal);
  // Arc gauge: semicircle, stroke-dashoffset driven by pct.
  const len = Math.PI * 52;
  return `<section class="panel bCard bSleep" aria-label="Sleep">
    <div class="bHead">${eyebrow("🌙 Sleep")}<small>goal ${goal}h</small></div>
    <div class="bArc">
      <svg viewBox="0 0 130 76" aria-hidden="true">
        <path d="M13 70 A52 52 0 0 1 117 70" fill="none" class="bArcTrack" stroke-width="11" stroke-linecap="round"/>
        <path d="M13 70 A52 52 0 0 1 117 70" fill="none" class="bArcFill" stroke-width="11" stroke-linecap="round"
          stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${(len * (1 - pct)).toFixed(1)}"/>
      </svg>
      <div class="bArcText"><strong class="bBig" id="sleepHours">${hours ? hours.toFixed(1).replace(/\.0$/, "") : "0"}<small> hrs</small></strong>
      <small>${hours >= goal ? "Fully rested ✨" : hours ? (goal - hours).toFixed(1).replace(/\.0$/, "") + "h short of goal" : "Log last night"}</small></div>
    </div>
    ${locked() ? "" : `<div class="bStepRow bSleepCtl">
      <button type="button" data-act="sleepminus" class="bStep" aria-label="Half hour less sleep">${i("Minus", 16)}</button>
      <input id="sleepRange" type="range" min="0" max="12" step="0.5" value="${hours}" aria-label="Sleep hours">
      <button type="button" data-act="sleepplus" class="bStep" aria-label="Half hour more sleep">${i("Plus", 16)}</button>
    </div>`}
  </section>`;
}

export function growthCard(ctx) {
  const { db, sticker, btn, i } = ctx;
  const s = xpStats(db);
  return `<section class="panel bCard bGrowth" aria-label="Pip level and XP">
    <div class="bHead">${eyebrow("🏔 Pip's climb")}<small>Level ${s.level}</small></div>
    <div class="bGrowthBody">
      <div class="bPipBadge">${sticker(0)}<b>Lv ${s.level}</b></div>
      <div class="bGrowthSide">
        <strong class="bSerif">Level ${s.level} climber</strong>
        <div class="bBar" role="progressbar" aria-valuenow="${s.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="XP progress to level ${s.level + 1}"><b style="--p:${s.pct}%"></b></div>
        <small>${s.xp.toLocaleString()} XP · ${s.toNext.toLocaleString()} XP to Level ${s.level + 1}</small>
        <div class="bChips">${s.parts.slice(0, 5).map(([n, v]) => `<span>${n} +${v.toLocaleString()}</span>`).join("") || "<span>Tick a habit to earn XP</span>"}</div>
      </div>
    </div>
    ${btn("nav11", i("ChartNoAxesColumn", 15) + " See ranks", "bLink")}
  </section>`;
}

export function rhythmCard(ctx) {
  const { db, day, today, shift, date, fmt, isFrozen } = ctx;
  // Last 12 weeks, columns = weeks, rows = Mon..Sun.
  const end = today;
  const start = shift(end, -83);
  // Align start to Monday of its week.
  const dow = (date(start).getDay() + 6) % 7;
  const first = shift(start, -dow);
  const cols = [];
  for (let w = 0; w < 13; w++) {
    const cells = [];
    for (let d = 0; d < 7; d++) {
      const k = shift(first, w * 7 + d);
      if (k > end) {
        cells.push('<i class="bRhy future"></i>');
        continue;
      }
      const r = db.days[k];
      const total = r?.habits?.length ?? db.habits.length;
      const done = r?.done?.length || 0;
      const ratio = total ? done / total : 0;
      const lvl = isFrozen(db, k) && !done ? "frozen" : ratio >= 0.99 ? "l4" : ratio >= 0.66 ? "l3" : ratio >= 0.34 ? "l2" : ratio > 0 ? "l1" : "l0";
      cells.push(
        `<i class="bRhy ${lvl}${k === day ? " sel" : ""}" title="${fmt(k, { month: "short", day: "numeric" })} · ${done}/${total} habits"></i>`,
      );
    }
    cols.push(`<div class="bRhyCol">${cells.join("")}</div>`);
  }
  const active = Object.entries(db.days).filter(
    ([k, r]) => k >= first && k <= end && r.done?.length,
  ).length;
  return `<section class="panel bCard bRhythm" aria-label="Consistency rhythm, last 12 weeks">
    <div class="bHead">${eyebrow("🎵 Your rhythm")}<small>${active} active days · 12 weeks</small></div>
    <div class="bRhyWrap">
      <div class="bRhyDays" aria-hidden="true"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
      <div class="bRhyGrid">${cols.join("")}</div>
    </div>
    <div class="bRhyLegend"><span>Less</span><i class="bRhy l0"></i><i class="bRhy l1"></i><i class="bRhy l2"></i><i class="bRhy l3"></i><i class="bRhy l4"></i><span>Summit</span><span class="bRhyFrozen">❄ frozen</span></div>
  </section>`;
}

export function roomsCard(ctx) {
  const { db, record, btn, i, esc } = ctx;
  const r = record();
  const jar = (db.money || [])[0];
  const goal = (db.goals || []).find((g) => g.amount < g.target) || (db.goals || [])[0];
  const rooms = [
    ["nav9", "NotebookPen", "Self-care", r.journal?.trim() ? "Journal written today" : "Journal & monthly reset"],
    ["nav5", "HeartPulse", "Body", `${num(r.steps).toLocaleString()} steps${r.workout ? " · " + esc(r.workout) : ""}`],
    ["nav6", "PiggyBank", "Money", jar ? `${esc(jar.name)} · ${jar.amount.toLocaleString()}/${jar.target.toLocaleString()} ${esc(jar.unit)}` : "Savings jars"],
    ["nav2", "Target", "Goals", goal ? `${esc(goal.name)} · ${goal.amount}/${goal.target} ${esc(goal.unit)}` : "Set a summit"],
  ];
  return `<section class="panel bCard bRooms" aria-label="Little rooms of your life">
    <div class="bHead">${eyebrow("🚪 Little rooms")}<small>tap to enter</small></div>
    <div class="bRoomGrid">
      ${rooms.map(([act, icon, name, sub]) => btn(act, `<span class="bRoomIcon">${i(icon, 20)}</span><strong>${name}</strong><small>${sub}</small>`, "bRoom")).join("")}
    </div>
  </section>`;
}

export function bodyRow(ctx) {
  const { record, btn, i, esc, face, moods, locked } = ctx;
  const r = record();
  const steps = num(r.steps);
  const meals = (r.meals || "").split(/[,;\n]/).map((m) => m.trim()).filter(Boolean);
  const movement = `<section class="panel bCard bMove" aria-label="Movement">
    <div class="bHead">${eyebrow("👟 Movement")}<small>${steps >= 10000 ? "10k club!" : "goal 10,000"}</small></div>
    <strong class="bBig">${steps.toLocaleString()}<small> steps</small></strong>
    <div class="bBar"><b style="--p:${Math.min(100, (steps / 10000) * 100)}%"></b></div>
    ${locked() ? "" : `<div class="bChips bWorkChips">${["Walk", "Yoga", "Gym", "Run", "Rest"].map((x) => btn("work" + x, x, x === r.workout ? "bChipOn" : "")).join("")}</div>
    <div class="bStepRow">
      <button type="button" data-act="stepsminus" class="bStep" aria-label="500 steps less">${i("Minus", 16)}</button>
      <span class="bStepLabel">±500 steps</span>
      <button type="button" data-act="stepsplus" class="bStep" aria-label="500 steps more">${i("Plus", 16)}</button>
    </div>`}
  </section>`;
  const energy = `<section class="panel bCard bEnergy" aria-label="Energy and mood">
    <div class="bHead">${eyebrow("⚡ Energy")}<small>${r.mood != null ? moods[r.mood] : "how's today?"}</small></div>
    <div class="bFaces">${moods.map((m, j) => btn("mood" + j, face(j) + `<small>${m}</small>`, r.mood === j ? "selected" : "", m)).join("")}</div>
    <small class="bHint">${r.focus ? `🎯 ${r.focus} focus min logged` : "Mood + focus feed your Day Score story"}</small>
  </section>`;
  const mealsCard = `<section class="panel bCard bMeals" aria-label="Meals">
    <div class="bHead">${eyebrow("🍽 Meals")}<small>${meals.length ? meals.length + " logged" : "nothing yet"}</small></div>
    <div class="bMealList">${meals.length ? meals.map((m) => `<span>🍴 ${esc(m)}</span>`).join("") : '<span class="bMealEmpty">Your plate is empty — add the first meal.</span>'}</div>
    ${locked() ? "" : `<form id="mealadd" class="bMealForm"><input name="meal" maxlength="80" placeholder="Add a meal…" aria-label="Add a meal" required><button class="primary" aria-label="Add meal">${i("Plus", 16)}</button></form>`}
  </section>`;
  return `<div class="bBodyRow">${movement}${energy}${mealsCard}</div>`;
}
