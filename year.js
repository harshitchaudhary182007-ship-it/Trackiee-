import "./year.css";

// Browsing dates here never changes the daily tracker until Open day is pressed.
let mode = 0;
let selected, baseDay, currentDay;
const compact = () => window.matchMedia("(max-width: 940px)").matches;

function focusAfterRender(selector, scroll = false) {
  requestAnimationFrame(() => {
    const target = document.querySelector(selector);
    if (!target) return;
    target.focus({ preventScroll: true });
    if (scroll) target.scrollIntoView({ block: "start" });
  });
}

export function yearAction(a, j, s) {
  if (!a.startsWith("yr") || !selected) return false;
  const focusTab = () =>
    focusAfterRender('.yr-view [data-act="' + a + s + '"]');
  if (a === "yrmode") {
    mode = j;
    focusTab();
  } else if (a === "yrmonth") {
    const prefix = selected.slice(0, 4) + "-" + String(j).padStart(2, "0");
    selected = currentDay.startsWith(prefix) ? currentDay : prefix + "-01";
    if (compact()) focusAfterRender(".yr-detail", true);
    else focusTab();
  } else if (a === "yrmark") {
    selected = selected.slice(0, 4) + "-" + s.slice(0, 2) + "-" + s.slice(2);
    if (compact()) focusAfterRender(".yr-detail", true);
    else focusTab();
  } else if (a === "yrday") {
    selected = selected.slice(0, 8) + String(j).padStart(2, "0");
    focusTab();
    if (compact())
      requestAnimationFrame(() =>
        document
          .querySelector(".yr-preview")
          ?.scrollIntoView({ block: "nearest" }),
      );
  } else if (a === "yrback") {
    focusAfterRender(".yr-map", true);
  } else return false;
  return true;
}

const views = ["Mood", "Habits", "Focus", "Goals"];
const art = [8, 4, 6, 7];

function count(log, index) {
  if (index === 0) return Number(log?.mood != null);
  if (index === 1) return log?.done?.length || 0;
  if (index === 3) return log?.advances?.length || 0;
  return log?.focus || 0;
}

function total(records, index) {
  const n = records.reduce((sum, r) => sum + count(r, index), 0);
  if (index === 0) return n + " " + (n === 1 ? "check-in" : "check-ins");
  if (index === 1) return n + " completed";
  if (index === 3) return n + (n === 1 ? " advance" : " advances");
  return n + " min";
}

function display(r, index, moods) {
  if (index === 0) return moods[r?.mood] ?? "No mood";
  const n = count(r, index);
  if (index === 3) return n + (n === 1 ? " goal" : " goals");
  return index === 1 ? n + " " + (n === 1 ? "habit" : "habits") : n + " min";
}

function shade(r, shades) {
  if (mode === 0) return shades[r?.mood];
  const amount = count(r, mode);
  if (!amount) return;
  return shades[
    mode === 1 || mode === 3
      ? Math.min(4, amount - 1)
      : amount >= 60
        ? 4
        : amount >= 45
          ? 3
          : amount >= 25
            ? 2
            : amount >= 10
              ? 1
              : 0
  ];
}

export function yearView({
  db,
  day,
  today,
  year,
  date,
  key,
  fmt,
  btn,
  tool,
  i,
  sticker,
  moods,
  shades,
  esc,
}) {
  currentDay = today;
  if (baseDay !== day) {
    selected = baseDay = day;
  }
  const currentYear = year();
  const selectedMonth = date(selected).getMonth();
  const months = Array.from({ length: 12 }, (_, m) => {
    const size = new Date(currentYear, m + 1, 0).getDate();
    return Array.from({ length: size }, (_, n) =>
      key(new Date(currentYear, m, n + 1)),
    );
  });
  const days = months.flat();
  const passed = days.filter((k) => k <= today).length;
  // Each goal contributes at most one advance per date, using its saved daily balance.
  const logs = Object.fromEntries(
    days.map((k) => [k, { ...db.days[k], advances: [] }]),
  );
  db.goals.forEach((g, j) => {
    let previous = 0;
    for (const k of Object.keys(g.history || {}).sort()) {
      if (logs[k] && g.history[k] > previous) logs[k].advances.push(j);
      previous = g.history[k];
    }
  });
  const allLogs = Object.values(logs);
  const month = months[selectedMonth];
  const monthLogs = month.map((k) => logs[k]);
  const percent = (passed / days.length) * 100;
  const selectedLog = logs[selected];
  const labels =
    mode === 0
      ? moods
      : mode === 1 || mode === 3
        ? ["1", "2", "3", "4", "5+"]
        : ["1–9", "10–24", "25–44", "45–59", "60+"];
  const dot = (k) => {
    const color = shade(logs[k], shades);
    return (
      '<b class="yr-dot' +
      (color ? " filled" : "") +
      (k === today ? " yr-today" : "") +
      '" ' +
      (color ? 'style="--dot:' + color + '"' : "") +
      "></b>"
    );
  };
  const categories = views
    .map(
      (label, n) =>
        '<button type="button" class="yr-category" aria-pressed="' +
        (mode === n) +
        '" data-act="yrmode' +
        n +
        '">' +
        sticker(art[n]) +
        "<span><strong>" +
        label +
        "</strong><small>" +
        total(allLogs, n) +
        "</small></span><b>" +
        (mode === n ? i("Check", 15) : "") +
        "</b></button>",
    )
    .join("");
  const legend = labels
    .map(
      (label, n) =>
        '<span><b class="yr-dot" style="--dot:' +
        shades[n] +
        '"></b>' +
        label +
        "</span>",
    )
    .join("");
  const heading = [1, 6, 11, 16, 21, 26, 31]
    .map((n) => '<span style="grid-column:' + n + '">' + n + "</span>")
    .join("");
  const rows = months
    .map((dates, m) => {
      const title = fmt(dates[0], { month: "long" });
      const focus = m === selectedMonth ? " yr-picked" : "";
      const spots = dates
        .map((k) => {
          const desc =
            title +
            " " +
            date(k).getDate() +
            ", " +
            (shade(logs[k], shades)
              ? display(logs[k], mode, moods)
              : "No entry");
          return (
            '<button type="button" class="yr-spot' +
            (selected === k ? " yr-spot-on" : "") +
            '" data-act="yrmark' +
            k.slice(5).replace("-", "") +
            '" aria-label="' +
            desc +
            '" tabindex="-1" title="' +
            desc +
            '">' +
            dot(k) +
            "</button>"
          );
        })
        .join("");
      return (
        '<div class="yr-row' +
        focus +
        '">' +
        btn(
          "yrmonth" + (m + 1),
          title.slice(0, 3),
          "yr-monthname",
          "Explore " + title,
        ) +
        '<div class="yr-rail">' +
        spots +
        "</div></div>"
      );
    })
    .join("");
  const monthDays = month
    .map((k, n) => {
      const desc = fmt(k) + ", " + display(logs[k], mode, moods);
      return btn(
        "yrday" + (n + 1),
        n + 1 + dot(k),
        "yr-day" +
          (selected === k ? " yr-active" : "") +
          (k === today ? " yr-is-today" : ""),
        desc,
      );
    })
    .join("");
  const summary = views
    .map(
      (v, n) =>
        "<span>" +
        i(["Smile", "ListChecks", "RotateCcw", "Target"][n], 16) +
        display(selectedLog, n, moods) +
        "</span>",
    )
    .join("");
  return `<div class="yr-view">
  <div class="yr-choices" role="group" aria-label="Yearly totals and dot filters">${categories}</div>
  <div class="yr-layout">
  <section class="panel yr-map" tabindex="-1">
   <div class="yr-heading"><h2>${i("Grid3x3")}${views[mode]} in ${currentYear}</h2>
   <div class="line">${tool("prev", "ChevronLeft", "Previous year")}${tool("next", "ChevronRight", "Next year")}</div></div>
   <div class="yr-journey">
    <div class="yr-journey-top"><span>${passed} of ${days.length} days elapsed</span><strong>${Math.floor(percent)}%</strong></div>
    <div class="yr-track" style="--distance:${percent}%"><b></b><span>${sticker(0)}</span></div>
   </div>
   <div class="yr-key"><span><b class="yr-dot"></b>Empty</span>${legend}${mode === 2 ? "<span>min</span>" : ""}</div>
   <div class="yr-rail yr-axis" aria-hidden="true">${heading}</div>
   <div class="yr-rows">${rows}</div>
   <small class="yr-hint">${mode === 3 ? "Each dot counts goals whose saved total increased that day." : "Choose a month to explore its days."}</small>
  </section>
  <section class="panel yr-detail" tabindex="-1" aria-label="Monthly details">
   <div class="yr-heading"><h2>${fmt(month[0], { month: "long" })}</h2>
    <div class="line">${tool("yrmonth" + (selectedMonth === 0 ? 12 : selectedMonth), "ChevronLeft", "Previous month")}${tool("yrmonth" + (selectedMonth === 11 ? 1 : selectedMonth + 2), "ChevronRight", "Next month")}</div>
   </div>
   <div class="yr-insight">${sticker(art[mode])}<span><small>${["Mood", "Habits", "Focus time", "Goals"][mode]} this month</small><strong>${total(monthLogs, mode)}</strong></span></div>
   <div class="yr-calendar">${["S", "M", "T", "W", "T", "F", "S"].map((t) => "<small>" + t + "</small>").join("")}${"<span></span>".repeat(date(month[0]).getDay())}${monthDays}</div>
   <div class="yr-preview" aria-live="polite">
    <strong>${fmt(selected)}</strong>
    <div class="yr-snapshot">${summary}</div>
    ${mode === 3 ? selectedLog.advances.map((j) => btn("history" + j, i("ChartNoAxesColumn", 16) + esc(db.goals[j].name), "yr-goal", "View history for " + db.goals[j].name)).join("") : ""}
    ${btn("dot" + selected, "Open day " + i("ArrowUpRight", 17), "primary", "Open " + fmt(selected))}
   </div>
   ${btn("yrback", i("Grid3x3", 16) + "Back to year", "yr-return")}
  </section>
  </div></div>`;
}
