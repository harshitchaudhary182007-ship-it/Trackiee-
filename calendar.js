import "./calendar.css";

// Round 7: Google-Calendar-style calendar (generic layout, Trackiee
// identity): Month / Week / Day-agenda views where goals, tasks,
// habits, mood/journal, reviews and frozen days are all visible.
// Pure rendering from ctx supplied by main.js; actions flow back
// through the existing data-act handler (day<date>, taskcheck<n>,
// goals<n>, nav<n>, prev/next/now, calview<n>).

const MOOD_FACE = ["😖", "😕", "😐", "🙂", "🤩"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function calendarView(ctx) {
  const {
    db, day, today, view, esc, btn, i, fmt, date, shift, sticker,
    goalRate, isFrozen, isRough, trend,
  } = ctx;
  const sundayOf = (k) => shift(k, -date(k).getDay());
  const goalsDue = (k) => db.goals.filter((g) => g.due === k);
  const contentDue = (k) => (db.content || []).filter((c) => c.due === k);
  const reviewOn = (k) =>
    date(k).getDay() === 0 ? db.planner?.reviews?.[k] : null;
  const hasReview = (k) => {
    const r = reviewOn(k);
    return !!(r && ((r.answers || []).some(Boolean) || (r.nextTop3 || []).some(Boolean)));
  };

  // Everything known about one date, normalised for chips/agenda.
  function dayInfo(k) {
    const r = db.days[k] || {};
    const habits = r.habits || db.habits;
    const doneIds = r.done || [];
    return {
      k,
      r,
      tasks: r.tasks || [],
      goals: goalsDue(k),
      content: contentDue(k),
      habitsTotal: habits.length,
      habitsDone: habits.filter((h) => doneIds.includes(h.id)).length,
      frozen: isFrozen(db, k),
      rough: isRough(db, k),
      review: hasReview(k),
      mood: r.mood,
    };
  }

  // Colour-coded event chips for a date (goal > task > content),
  // capped with "+N more" so month cells stay clean.
  function chips(info, max) {
    const all = [
      ...info.goals.map((g) => ({
        cls: "calChipGoal",
        text: `🎯 ${g.name} · ${goalRate(g)}%`,
      })),
      ...info.tasks.map((t) => ({
        cls: "calChipTask" + (t.done ? " done" : ""),
        text: `${t.done ? "✓" : "○"} ${t.name}`,
      })),
      ...info.content.map((c) => ({
        cls: "calChipContent",
        text: `🎬 ${c.name}`,
      })),
    ];
    const shown = all.slice(0, max);
    const extra = all.length - shown.length;
    return (
      shown
        .map((c) => `<span class="calChip ${c.cls}">${esc(c.text)}</span>`)
        .join("") +
      (extra > 0 ? `<span class="calMore">+${extra} more</span>` : "")
    );
  }

  // Small markers row: habit progress, mood, frozen/rough, review.
  function markers(info) {
    const bits = [];
    if (info.habitsDone)
      bits.push(
        `<span class="calMark calMarkHabits" title="${info.habitsDone} of ${info.habitsTotal} habits done">● ${info.habitsDone}/${info.habitsTotal}</span>`,
      );
    if (info.mood != null) bits.push(`<span class="calMark">${MOOD_FACE[info.mood]}</span>`);
    if (info.frozen) bits.push(`<span class="calMark" title="Streak frozen">❄</span>`);
    if (info.rough) bits.push(`<span class="calMark" title="Rough Day">🌧</span>`);
    if (info.review) bits.push(`<span class="calMark" title="Sunday review done">🌅</span>`);
    return bits.length ? `<span class="calMarks">${bits.join("")}</span>` : "";
  }

  function monthGrid() {
    const first = day.slice(0, 7) + "-01";
    const start = sundayOf(first);
    const cells = Array.from({ length: 42 }, (_, n) => shift(start, n));
    return `<div class="calGrid calMonth" role="grid" aria-label="${esc(fmt(day, { month: "long", year: "numeric" }))}">
      ${WEEKDAYS.map((w) => `<div class="calWeekday">${w}</div>`).join("")}
      ${cells
        .map((k) => {
          const info = dayInfo(k);
          const other = k.slice(0, 7) !== day.slice(0, 7);
          const cls =
            "calCell" +
            (other ? " other" : "") +
            (k === today ? " today" : "") +
            (k === day ? " chosen" : "");
          return btn(
            "day" + k,
            `<span class="calDateNum">${date(k).getDate()}</span>${chips(info, 3)}${markers(info)}`,
            cls,
            fmt(k) +
              `, ${info.goals.length} goals due, ${info.tasks.length} tasks, ${info.habitsDone} habits done`,
          );
        })
        .join("")}
    </div>`;
  }

  function weekGrid() {
    const start = sundayOf(day);
    const days = Array.from({ length: 7 }, (_, n) => shift(start, n));
    return `<div class="calWeekWrap"><div class="calGrid calWeek">
      ${days
        .map((k) => {
          const info = dayInfo(k);
          const cls =
            "calCell calWeekCell" +
            (k === today ? " today" : "") +
            (k === day ? " chosen" : "");
          return btn(
            "day" + k,
            `<span class="calWeekHead"><small>${WEEKDAYS[date(k).getDay()]}</small><span class="calDateNum">${date(k).getDate()}</span></span>${chips(info, 6)}${markers(info)}${!info.tasks.length && !info.goals.length ? '<span class="calEmpty">—</span>' : ""}`,
            cls,
            fmt(k),
          );
        })
        .join("")}
    </div></div>`;
  }

  // ---- Day agenda (right column in month/week, main in day view) ----
  function agenda() {
    const info = dayInfo(day);
    const r = info.r;
    const past = day < today;
    const habits = r.habits || db.habits;
    const goalRows = info.goals
      .map((g) => {
        const p = goalRate(g);
        return `<div class="calAgendaGoal">
          <div class="calGoalTop"><strong>🎯 ${esc(g.name)}</strong><span>${p}%</span></div>
          <div class="calBar"><b style="width:${p}%"></b><span class="calBarPip" style="left:${p}%">🐧</span></div>
          <small>${g.amount} / ${g.target} ${esc(g.unit)} · deadline ${past && p < 100 ? "passed" : "today"}</small>
          ${btn("goals" + db.goals.indexOf(g), i("Pencil", 14) + "Edit goal", "link")}
        </div>`;
      })
      .join("");
    const taskRows = info.tasks
      .map((t, j) =>
        past
          ? `<div class="row calPastTask"><span class="circle ${t.done ? "checked" : ""}">${t.done ? i("Check", 15) : ""}</span><span class="${t.done ? "strike" : ""}">${esc(t.name)}</span></div>`
          : `<div class="row">${btn("taskcheck" + j, t.done ? i("Check", 15) : "", "circle " + (t.done ? "checked" : ""), t.done ? "Undo" : "Complete")}${btn("task" + j, esc(t.name), t.done ? "strike" : "")}${btn("taskdel" + j, i("Trash2", 16), "quiet", "Delete " + t.name)}</div>`,
      )
      .join("");
    const habitRows = habits
      .map((h) => {
        const done = (r.done || []).includes(h.id);
        return `<span class="calHabit ${done ? "done" : ""}">${done ? "✓" : "○"} ${esc(h.name)}</span>`;
      })
      .join("");
    const logBits = [
      info.mood != null ? `${MOOD_FACE[info.mood]} Mood` : "",
      r.water ? `💧 ${r.water} glasses` : "",
      r.focus ? `⏱ ${r.focus} focus min` : "",
      r.sleep ? `😴 ${r.sleep}h sleep` : "",
      r.steps ? `👣 ${r.steps} steps` : "",
      info.frozen ? "❄ Streak frozen" : "",
      info.rough ? "🌧 Rough Day" : "",
    ].filter(Boolean);
    const review = reviewOn(day);
    const reviewHtml =
      info.review && review
        ? `<div class="calAgendaSec"><h3>🌅 Sunday review</h3>${(review.answers || []).filter(Boolean).map((a) => `<p class="calJournal">“${esc(a)}”</p>`).join("")}${(review.nextTop3 || []).filter(Boolean).length ? `<small>Next Top 3: ${esc(review.nextTop3.filter(Boolean).join(" · "))}</small>` : ""}</div>`
        : "";
    return `<section class="panel calAgenda" aria-label="Agenda for ${esc(fmt(day))}">
      <div class="head"><h2>${fmt(day, { weekday: "long", month: "long", day: "numeric" })}${day === today ? ' <span class="calTodayTag">Today</span>' : ""}</h2>
      ${past ? "<small>Read only</small>" : ""}</div>
      ${goalRows ? `<div class="calAgendaSec"><h3>🎯 Goals due</h3>${goalRows}</div>` : ""}
      <div class="calAgendaSec"><h3>${i("ListChecks", 18)} Tasks</h3>
        ${taskRows || "<small>No tasks this day.</small>"}
        ${past ? "" : `<form id="calquick" class="calQuick">${i("Plus")}<input name="name" aria-label="Add a task for ${esc(fmt(day))}" maxlength="160" placeholder="Add a task for this day…" required><button aria-label="Save task">${i("Check")}</button></form>`}
      </div>
      <div class="calAgendaSec"><h3>🏔 Habits ${past || day === today ? `· ${info.habitsDone}/${info.habitsTotal} done` : "· planned"}</h3>
        <div class="calHabits">${habitRows || "<small>No habits yet.</small>"}</div></div>
      ${logBits.length || r.journal ? `<div class="calAgendaSec"><h3>📓 Day log</h3><div class="calLogBits">${logBits.map((b) => `<span>${b}</span>`).join("")}</div>${r.journal ? `<p class="calJournal">“${esc(r.journal)}”</p>` : ""}</div>` : ""}
      ${reviewHtml}
      <div class="calAgendaBtns">
        ${btn("open", "Open daily tracker " + i("ArrowUpRight", 16), "link")}
        ${past ? "" : btn("goals", i("Plus", 16) + "Goal with this deadline", "link")}
      </div>
    </section>`;
  }

  // ---- Goals strip: upcoming deadlines at a glance ----
  function goalsStrip() {
    const upcoming = db.goals
      .filter((g) => g.due)
      .sort((a, b) => (a.due < b.due ? -1 : 1));
    const noDue = db.goals.filter((g) => !g.due);
    const rows = upcoming
      .slice(0, 6)
      .map((g) => {
        const p = goalRate(g);
        const daysLeft = Math.round((date(g.due) - date(today)) / 864e5);
        const when =
          p >= 100
            ? "Summit reached 🎉"
            : daysLeft < 0
              ? `${-daysLeft}d overdue`
              : daysLeft === 0
                ? "Due today"
                : daysLeft === 1
                  ? "Due tomorrow"
                  : `In ${daysLeft} days`;
        return btn(
          "day" + g.due,
          `<span class="calStripTop"><strong>🎯 ${esc(g.name)}</strong><small>${esc(when)} · ${fmt(g.due, { month: "short", day: "numeric" })}</small></span>
           <span class="calBar"><b style="width:${p}%"></b><span class="calBarPip" style="left:${p}%">🐧</span></span>
           <small>${g.amount} / ${g.target} ${esc(g.unit)} · ${p}%</small>`,
          "calStripGoal" + (daysLeft < 0 && p < 100 ? " overdue" : ""),
          `${g.name}, due ${fmt(g.due)}, ${p}% complete. Tap to open that date.`,
        );
      })
      .join("");
    return `<section class="panel calGoalsStrip" aria-label="Goal deadlines">
      <div class="head"><h2>${i("Target")} Goal deadlines</h2>${btn("goals", i("Plus", 16) + "New goal", "edit")}</div>
      ${rows || "<p>No goal deadlines yet — add one and it will appear on the calendar.</p>"}
      ${noDue.length ? `<small>${noDue.length} goal${noDue.length > 1 ? "s" : ""} without a deadline — ${btn("nav2", "set one on the Goals page", "link")}</small>` : ""}
    </section>`;
  }

  const title =
    view === "week"
      ? `${fmt(sundayOf(day), { month: "short", day: "numeric" })} – ${fmt(shift(sundayOf(day), 6), { month: "short", day: "numeric", year: "numeric" })}`
      : view === "day"
        ? fmt(day, { month: "long", year: "numeric" })
        : fmt(day, { month: "long", year: "numeric" });
  const toolbar = `<div class="calToolbar">
    <div class="calNav">
      ${btn("prev", i("ChevronLeft", 18), "round", "Previous " + view)}
      ${btn("now", "Today", "calTodayBtn")}
      ${btn("next", i("ChevronRight", 18), "round", "Next " + view)}
      <h2 class="calTitle">${title}</h2>
    </div>
    <div class="calTools">
      <div class="segments calViews" role="tablist" aria-label="Calendar view">
        ${["month", "week", "day"].map((v, n) => btn("calview" + n, v[0].toUpperCase() + v.slice(1), view === v ? "chosen" : "")).join("")}
      </div>
      ${btn("print", i("ArrowUpRight", 16) + "Print / PDF", "edit")}
    </div>
  </div>`;
  const legend = `<div class="calLegend">
    <span><i class="calDot calDotGoal"></i>Goal deadline</span>
    <span><i class="calDot calDotTask"></i>Task</span>
    <span><i class="calDot calDotContent"></i>Content</span>
    <span>● Habits done</span><span>❄ Frozen</span><span>🌅 Sunday review</span>
  </div>`;

  const main =
    view === "week" ? weekGrid() : view === "day" ? "" : monthGrid();
  return `${toolbar}
  <div class="calLayout2 ${view === "day" ? "calDayOnly" : ""}">
    <div class="calMainCol">
      ${main ? `<section class="panel calPanel">${main}${legend}</section>` : ""}
      ${goalsStrip()}
    </div>
    <div class="calSideCol">${agenda()}${trend()}</div>
  </div>`;
}
