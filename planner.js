import "./planner.css";

// 2027-planner layer for Trackiee: Day Score framing, Top 3, Rough Day
// streak freeze, brain dump, late-task carry-over, Sunday review,
// year-in-weeks and a shareable progress card. All state lives in
// db.planner so the existing cloud sync carries it with the rest of db.

export function ensurePlanner(db) {
  db.planner ??= {};
  const p = db.planner;
  p.top3 ??= {}; // { "2027-01-05": [taskId, ...] } max 3
  p.rough ??= {}; // { "2027-01-05": true }
  p.freeze ??= []; // ["2027-01-04"] dates that bridge a streak
  p.carried ??= {}; // { fromDate: [taskName, ...] } already carried over
  p.reviews ??= {}; // { weekSunday: { answers: [5], nextTop3: [3] } }
  return p;
}

export const isRough = (db, day) => !!ensurePlanner(db).rough[day];
export const isFrozen = (db, day) => ensurePlanner(db).freeze.includes(day);

// On a Rough Day half the usual steps (rounded up, at least 1) is a full
// climb. Pip waits, the streak stays.
export const roughTarget = (total) => Math.max(1, Math.ceil(total / 2));

function taskId(t, j) {
  t.id ??= "t" + Date.now().toString(36) + "-" + j + "-" + Math.random().toString(36).slice(2, 7);
  return t.id;
}

export function top3Tasks(db, day, record) {
  const p = ensurePlanner(db);
  const ids = p.top3[day] || [];
  return ids
    .map((id) => record.tasks.find((t) => t.id === id))
    .filter(Boolean)
    .slice(0, 3);
}

const HABIT_WORDS = /\b(daily|every ?day|each day|roz|har din)\b/i;

export function parseBrainDump(text) {
  const out = { tasks: [], habits: [], goals: [] };
  for (const raw of String(text || "").split(/\n|;/)) {
    let line = raw.replace(/^[\s\-•*\d.)]+/, "").trim();
    if (!line) continue;
    const lower = line.toLowerCase();
    if (lower.startsWith("habit:")) out.habits.push(line.slice(6).trim());
    else if (lower.startsWith("goal:")) out.goals.push(line.slice(5).trim());
    else if (HABIT_WORDS.test(line))
      out.habits.push(
        line.replace(HABIT_WORDS, "").replace(/\s{2,}/g, " ").trim() || line,
      );
    else out.tasks.push(line);
  }
  for (const k of Object.keys(out))
    out[k] = [...new Set(out[k].filter(Boolean).map((s) => s.slice(0, 160)))];
  return out;
}

function sundayOf(day, date, shift) {
  return shift(day, -date(day).getDay());
}

export function plannerSections(ctx) {
  const { db, day, today, record, esc, btn, i, sticker, shift, locked, streak } = ctx;
  const p = ensurePlanner(db);
  const r = record();
  r.tasks.forEach((t, j) => taskId(t, j));
  const top = top3Tasks(db, day, r);
  const topIds = new Set(top.map((t) => t.id));
  const unpinned = r.tasks.filter((t) => !topIds.has(t.id));
  const rough = isRough(db, day);
  const yesterday = shift(day, -1);
  const carriedNames = new Set(p.carried[yesterday] || []);
  const todayNames = new Set(r.tasks.map((t) => t.name.toLowerCase()));
  const late =
    day === today
      ? (db.days[yesterday]?.tasks || []).filter(
          (t) =>
            !t.done &&
            !carriedNames.has(t.name) &&
            !todayNames.has(t.name.toLowerCase()),
        )
      : [];
  const yesterdayMissed =
    day === today &&
    !(db.days[yesterday]?.done?.length) &&
    !isFrozen(db, yesterday);
  const recentFreeze = p.freeze.some((k) => k > shift(day, -8) && k < day);

  const slots = [0, 1, 2]
    .map((n) => {
      const t = top[n];
      if (!t)
        return `<div class="plSlot plEmpty"><span class="plNum">${n + 1}</span><span>Pick one thing that matters today</span></div>`;
      const idx = r.tasks.indexOf(t);
      return `<div class="plSlot ${t.done ? "plDone" : ""}"><span class="plNum">${n + 1}</span>
        ${btn("pltopcheck" + idx, t.done ? i("Check", 16) : "", "circle " + (t.done ? "checked" : ""), (t.done ? "Undo " : "Complete ") + t.name)}
        <strong>${esc(t.name)}</strong>
        ${btn("plunpin" + idx, "Unpin", "plMini", "Remove from Top 3")}</div>`;
    })
    .join("");
  const pinChips =
    top.length < 3 && unpinned.length
      ? `<div class="plPins"><small>Pin from your list:</small>${unpinned
          .slice(0, 6)
          .map((t) =>
            btn("plpin" + r.tasks.indexOf(t), "+ " + esc(t.name), "plChip"),
          )
          .join("")}</div>`
      : "";
  const lateBox = late.length
    ? `<div class="plLate"><strong>${late.length} unfinished from yesterday</strong>
       <div>${late.map((t, n) => btn("plcarry" + n, "↪ " + esc(t.name), "plChip", "Move to today")).join("")}
       ${late.length > 1 ? btn("plcarryall", "Move all to today", "plChip plChipBlue") : ""}</div></div>`
    : "";

  const topPanel = `<section class="panel plPanel plTop">
    <div class="head"><h2>👑 Top 3 Today</h2><small>${top.filter((t) => t.done).length} of ${top.length || 3} done</small></div>
    ${lateBox}<div class="plSlots">${slots}</div>${pinChips}
    ${locked() ? "" : `<form id="top3add"><input name="name" maxlength="160" placeholder="Add a Top 3 task…" aria-label="Add a Top 3 task" required><button class="primary">${i("Plus", 16)} Add</button></form>`}
  </section>`;

  const roughPanel = `<section class="panel plPanel plRough ${rough ? "plRoughOn" : ""}">
    <div class="plRoughHead">${sticker(0)}<div><strong>Missed a day?</strong>
    <p>Pip waits, streak stays. ${streak()} day streak${isFrozen(db, day) ? " · today is frozen ❄" : ""}</p></div></div>
    <div class="plRoughBtns">
    ${locked() ? "" : btn("plrough", rough ? "☀ Rough Day mode: ON" : "🌧 Rough Day mode", "primary plRoughBtn", "Toggle Rough Day mode")}
    ${yesterdayMissed && !recentFreeze ? btn("plforgive", "Forgive yesterday", "edit", "Freeze yesterday so your streak survives") : ""}
    ${btn("plshare", "📸 Share progress card", "edit", "Download or share today's progress card")}
    </div>
    <small>${rough ? "Half the usual steps is a full climb today. 2-minute versions count." : "Turn it on for a minimum-version day — half the steps still reaches the summit."}</small>
  </section>`;

  const dumpPanel = `<section class="panel plPanel plDump">
    <div class="head"><h2>🧠 Brain dump</h2></div>
    <p class="plHint">One thing per line. Start with <b>habit:</b> or add “daily” to make a habit, <b>goal:</b> for a goal — everything else becomes a task.</p>
    <form id="braindump"><textarea name="dump" rows="4" maxlength="2000" placeholder="Dump everything on your mind, one per line…" aria-label="Brain dump">${esc(p.brainDraft || "")}</textarea>
    <button class="primary">Sort it for me</button></form>
  </section>`;

  return {
    topRow: `<div class="plGrid">${topPanel}${roughPanel}</div>`,
    dump: dumpPanel,
  };
}

const REVIEW_QS = [
  "What went well this week?",
  "What drained your energy?",
  "What did Pip teach you about your habits?",
  "What will you let go of next week?",
  "One word for next week?",
];

export function reviewSection(ctx) {
  const { db, day, today, esc, btn, i, date, shift, fmt } = ctx;
  const p = ensurePlanner(db);
  const weekKey = sundayOf(day, date, shift);
  const review = p.reviews[weekKey] || { answers: [], nextTop3: [] };
  const isSunday = date(today).getDay() === 0;
  const next = (review.nextTop3 || []).filter(Boolean);
  return `<section class="panel plPanel plReview" id="sundayReview">
    <details ${isSunday ? "open" : ""}>
    <summary><h2>🌅 Sunday review</h2><small>Week of ${fmt(weekKey, { month: "short", day: "numeric" })} · 5 questions, plan next week</small></summary>
    <form id="review">
    ${REVIEW_QS.map((q, n) => `<label>${q}<textarea name="q${n}" rows="2" maxlength="500">${esc(review.answers?.[n] || "")}</textarea></label>`).join("")}
    <strong>Next week's Top 3</strong>
    ${[0, 1, 2].map((n) => `<input name="next${n}" maxlength="160" placeholder="Next week #${n + 1}" value="${esc(review.nextTop3?.[n] || "")}" aria-label="Next week Top 3 number ${n + 1}">`).join("")}
    <div class="plRoughBtns"><button class="primary">Save review</button>
    ${next.length ? btn("plnextadd", i("Plus", 16) + "Add next Top 3 to today", "edit") : ""}</div>
    </form></details></section>`;
}

export function yearWeeks(ctx) {
  const { db, day, today, date, key, shift, fmt, esc } = ctx;
  const year = +day.slice(0, 4);
  const jan1 = key(new Date(year, 0, 1));
  const dec31 = key(new Date(year, 11, 31));
  const weeks = [];
  for (let start = jan1; start <= dec31; start = shift(start, 7)) {
    let active = 0;
    for (let d = 0; d < 7; d++) {
      const k = shift(start, d);
      const r = db.days[k];
      if (r?.done?.length || r?.tasks?.some((t) => t.done)) active++;
    }
    weeks.push({ start, active });
  }
  const current = weeks.findIndex(
    (w) => today >= w.start && today <= shift(w.start, 6),
  );
  const behind = current >= 0 ? current : weeks.length;
  const ahead = Math.max(0, weeks.length - behind - 1);
  const cells = weeks
    .map((w, n) => {
      const level = Math.min(4, w.active);
      const cls =
        "plWeek" +
        (level ? " plWeekOn" + level : "") +
        (n === current ? " plWeekNow" : "") +
        (w.start > today ? " plWeekFuture" : "");
      return `<button type="button" class="${cls}" data-act="plweek${n}" title="Week ${n + 1} · ${fmt(w.start, { month: "short", day: "numeric" })} · ${w.active} active days" aria-label="Week ${n + 1}, ${w.active} active days"></button>`;
    })
    .join("");
  return `<section class="panel plPanel plYearWeeks">
    <div class="plYearHead"><div><small>Year in weeks</small>
    <div class="plBigYear" aria-label="${year}">${year}</div></div>
    <div class="plYearStats"><strong>${current >= 0 ? "Week " + (current + 1) + " of " + weeks.length : weeks.length + " weeks"}</strong>
    <span>${behind} weeks behind you · ${ahead} still to climb</span>
    <span>Each bar is one week. Brighter = more active days.</span></div></div>
    <div class="plWeeks" role="group" aria-label="${year} in weeks">${cells}</div>
  </section>`;
}

async function shareCard(ctx) {
  const { db, day, fmt, streak, dailyProgress, toast } = ctx;
  const { done, total, level } = dailyProgress();
  const score = total ? Math.round(level * 100) : 0;
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1350;
  const x = c.getContext("2d");
  const grad = x.createLinearGradient(0, 0, 0, 1350);
  grad.addColorStop(0, "#7cc4ff");
  grad.addColorStop(0.55, "#cfeaff");
  grad.addColorStop(1, "#eef7ff");
  x.fillStyle = grad;
  x.fillRect(0, 0, 1080, 1350);
  // sun + mountains + snow slope, in Trackiee blues
  x.fillStyle = "#ffd66b";
  x.beginPath(); x.arc(880, 230, 90, 0, 7); x.fill();
  const peak = (pts, fill) => {
    x.fillStyle = fill; x.beginPath();
    pts.forEach(([a, b], n) => (n ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.closePath(); x.fill();
  };
  peak([[0, 760], [300, 380], [560, 760]], "#5ea9ec");
  peak([[330, 760], [640, 300], [940, 760]], "#2f83dd");
  peak([[640, 300], [560, 430], [720, 430]], "#ffffff");
  peak([[300, 380], [245, 480], [360, 480]], "#ffffff");
  x.fillStyle = "#ffffff";
  x.beginPath(); x.moveTo(0, 1350); x.lineTo(0, 980);
  x.quadraticCurveTo(540, 820, 1080, 1020); x.lineTo(1080, 1350); x.fill();
  // Pip (app icon) if it loads
  try {
    const img = new Image();
    img.src = "./192.png";
    await img.decode();
    x.drawImage(img, 430, 700, 220, 220);
  } catch {}
  x.textAlign = "center";
  x.fillStyle = "#0b2c57";
  x.font = "800 84px system-ui, sans-serif";
  x.fillText("Trackiee", 540, 150);
  x.font = "600 40px system-ui, sans-serif";
  x.fillStyle = "#2b5f9e";
  x.fillText(fmt(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" }), 540, 215);
  // score ring
  x.lineWidth = 34;
  x.strokeStyle = "#dceafb";
  x.beginPath(); x.arc(540, 470, 150, 0, 7); x.stroke();
  x.strokeStyle = score === 100 ? "#ffb020" : "#076bef";
  x.lineCap = "round";
  x.beginPath();
  x.arc(540, 470, 150, -Math.PI / 2, -Math.PI / 2 + (score / 100) * Math.PI * 2);
  x.stroke();
  x.fillStyle = "#0b2c57";
  x.font = "800 130px system-ui, sans-serif";
  x.fillText(String(score), 540, 515);
  x.font = "700 38px system-ui, sans-serif";
  x.fillStyle = "#2b5f9e";
  x.fillText("Day Score / 100", 540, 575);
  x.fillStyle = "#0b2c57";
  x.font = "700 52px system-ui, sans-serif";
  x.fillText(
    score === 100 ? "☀ Summit reached!" : "Pip is climbing…",
    540, 1030,
  );
  x.font = "600 44px system-ui, sans-serif";
  x.fillStyle = "#2b5f9e";
  x.fillText(`🔥 ${streak()} day streak · ${done}/${total} steps today`, 540, 1110);
  x.font = "600 38px system-ui, sans-serif";
  x.fillText("Missed a day? Pip waits, streak stays.", 540, 1210);
  const blob = await new Promise((res) => c.toBlob(res, "image/png"));
  if (!blob) return toast("Could not make the card.");
  const file = new File([blob], "trackiee-" + day + ".png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "My Trackiee Day Score" });
      return;
    } catch (e) {
      if (e?.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Progress card downloaded 📸");
}

export function plannerAction(a, j, s, ctx) {
  const { db, day, today, record, save, render, toast, shift, locked } = ctx;
  const p = ensurePlanner(db);
  const r = record();
  r.tasks.forEach((t, n) => taskId(t, n));
  const done = (step = false) => { save(); render(step); return true; };

  if (a === "plshare") { shareCard(ctx); return true; }
  if (a === "plweek") {
    const jan1 = day.slice(0, 4) + "-01-01";
    ctx.openDay(shift(jan1, j * 7) > today ? today : shift(jan1, j * 7));
    return true;
  }
  if (a === "plreview") { ctx.goReview(); return true; }
  if (locked() && day !== today) return false;

  if (a === "plpin") {
    const t = r.tasks[j];
    if (!t) return true;
    const ids = (p.top3[day] ??= []);
    if (ids.length >= 3) { toast("Top 3 is full — unpin one first."); return true; }
    if (!ids.includes(t.id)) ids.push(t.id);
    return done();
  }
  if (a === "plunpin") {
    const t = r.tasks[j];
    p.top3[day] = (p.top3[day] || []).filter((id) => id !== t?.id);
    return done();
  }
  if (a === "pltopcheck") {
    const t = r.tasks[j];
    if (t) t.done = !t.done;
    return done(true);
  }
  if (a === "plrough") {
    if (p.rough[day]) delete p.rough[day];
    else {
      p.rough[day] = true;
      if (!p.freeze.includes(day)) p.freeze.push(day);
      toast("Rough Day mode on 🌧 Pip waits, streak stays.");
    }
    return done();
  }
  if (a === "plforgive") {
    const yesterday = shift(day, -1);
    if (!p.freeze.includes(yesterday)) p.freeze.push(yesterday);
    toast("Yesterday forgiven ❄ Your streak survives.");
    return done();
  }
  if (a === "plcarry" || a === "plcarryall") {
    const yesterday = shift(day, -1);
    const carried = new Set(p.carried[yesterday] || []);
    const todayNames = new Set(r.tasks.map((t) => t.name.toLowerCase()));
    const late = (db.days[yesterday]?.tasks || []).filter(
      (t) => !t.done && !carried.has(t.name) && !todayNames.has(t.name.toLowerCase()),
    );
    const moving = a === "plcarryall" ? late : [late[j]].filter(Boolean);
    for (const t of moving) {
      r.tasks.push({ name: t.name });
      carried.add(t.name);
    }
    p.carried[yesterday] = [...carried];
    if (moving.length) toast(moving.length + " task(s) moved to today ↪");
    return done();
  }
  if (a === "plnextadd") {
    const weekKey = sundayOf(day, ctx.date, shift);
    const next = (p.reviews[weekKey]?.nextTop3 || []).filter(Boolean);
    const ids = (p.top3[day] ??= []);
    for (const name of next) {
      let t = r.tasks.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!t) { t = { name }; r.tasks.push(t); }
      taskId(t, r.tasks.indexOf(t));
      if (ids.length < 3 && !ids.includes(t.id)) ids.push(t.id);
    }
    toast("Next week's Top 3 added to today 👑");
    return done();
  }
  return false;
}

export function plannerSubmit(form, ctx) {
  const { db, day, record, save, render, toast, date, shift } = ctx;
  const p = ensurePlanner(db);
  const r = record();
  const v = Object.fromEntries(new FormData(form));

  if (form.id === "top3add") {
    const name = String(v.name || "").trim().slice(0, 160);
    if (!name) return true;
    const t = { name };
    r.tasks.push(t);
    taskId(t, r.tasks.length - 1);
    const ids = (p.top3[day] ??= []);
    if (ids.length < 3) ids.push(t.id);
    else toast("Added to your list — Top 3 is full.");
    save(); render();
    return true;
  }
  if (form.id === "braindump") {
    const parsed = parseBrainDump(v.dump);
    let added = 0;
    const has = (list, name) =>
      list.some((x) => x.name.toLowerCase() === name.toLowerCase());
    for (const name of parsed.tasks)
      if (!has(r.tasks, name)) { r.tasks.push({ name }); added++; }
    for (const name of parsed.habits)
      if (!has(db.habits, name)) {
        db.habits.push({ name, id: Date.now() + added, art: db.habits.length % 12 });
        added++;
      }
    for (const name of parsed.goals)
      if (!has(db.goals, name)) {
        db.goals.push({ name, amount: 0, target: 100, unit: "%", step: 5, art: 4, history: {} });
        added++;
      }
    p.brainDraft = "";
    save(); render();
    toast(
      added
        ? `Sorted 🧠 ${parsed.tasks.length} task(s), ${parsed.habits.length} habit(s), ${parsed.goals.length} goal(s)`
        : "Nothing new to add — already on your list.",
    );
    return true;
  }
  if (form.id === "review") {
    const weekKey = sundayOf(day, date, shift);
    p.reviews[weekKey] = {
      answers: REVIEW_QS.map((_, n) => String(v["q" + n] || "").slice(0, 500)),
      nextTop3: [0, 1, 2].map((n) => String(v["next" + n] || "").trim().slice(0, 160)),
    };
    save(); render();
    toast("Sunday review saved 🌅");
    document.querySelector("#sundayReview")?.scrollIntoView({ block: "center" });
    return true;
  }
  return false;
}

export function plannerInput(e, ctx) {
  const { db, day, save, date, shift } = ctx;
  const p = ensurePlanner(db);
  if (e.target.form?.id === "braindump") {
    p.brainDraft = e.target.value.slice(0, 2000);
    save();
    return true;
  }
  if (e.target.form?.id === "review") {
    const weekKey = sundayOf(day, date, shift);
    const review = (p.reviews[weekKey] ??= { answers: [], nextTop3: [] });
    const name = e.target.name;
    if (name.startsWith("q")) review.answers[+name.slice(1)] = e.target.value.slice(0, 500);
    else if (name.startsWith("next")) review.nextTop3[+name.slice(4)] = e.target.value.slice(0, 160);
    save();
    return true;
  }
  return false;
}
