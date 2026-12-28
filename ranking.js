export function ranking({ btn, panel, i, today, storage, initial }) {
  const cloud = window.trackieeCloud?.ranks;
  const key = "trackiee-ranking";
  const standalone = location.protocol === "file:";
  let token,
    result,
    error = "",
    pending = false,
    queued = false,
    last = "";
  try {
    token = localStorage.getItem(key) || undefined;
  } catch {}
  if (cloud) token = cloud.joined;
  const visible = () => document.querySelector("#ranking");
  const medal = (rank) =>
    `<span class="rankMedal medal${rank}" aria-label="${["", "Gold", "Silver", "Bronze"][rank]} medal"><b>${rank}</b></span>`;
  const meter = (label, value, max) =>
    `<progress aria-label="${label}" max="${Math.max(1, max)}" value="${value}"></progress>`;
  function podium(rows, me) {
    return `<div class="rankPeaks" aria-label="Top three places">${[2, 1, 3]
      .map((place) => {
        const player = rows[place - 1];
        const rank = player?.rank ?? place;
        return `<div class="rankStep place${rank} ${player ? "" : "vacant"}">
        ${medal(rank)}
        <strong>${player ? (player.id === me?.id ? "You" : "Climber " + player.id) : "Open spot"}</strong>
        <span>${player ? player.score + " pts" : "—"}</span>
        <div aria-hidden="true">${i("Mountain", 24)}</div>
      </div>`;
      })
      .join("")}</div>`;
  }
  function standing(me) {
    const gap = me.nextScore - me.score;
    const next =
      me.rank === 1
        ? result.total === 1
          ? "You’re the first climber."
          : !result.rows[1] || result.rows[1].score === me.score
            ? "Tied for first · 1 point to take the lead"
            : "You’re leading by " + (me.score - result.rows[1].score) + " pts"
        : gap +
          " " +
          (gap === 1 ? "point" : "points") +
          " to tie the next rank · " +
          (gap + 1) +
          " to pass";
    return `<section class="standing">
      <span>Your global rank · Climber ${me.id}</span>
      <div><strong>#${me.rank} of ${result.total}</strong><b>${me.score} points</b></div>
      <div class="rankGap">${i("ArrowUpRight", 18)}${next}</div>
      <div><span>Today’s habits</span><b>${me.today} / 100 pts</b></div>
      ${meter("Today's habit points", me.today, 100)}
    </section>`;
  }
  function content() {
    if (standalone)
      return '<p>Open <a href="https://trackiee.cosmicaura2048.chatgpt.site/">Trackiee online</a> to see global rankings. This offline copy keeps progress on this device.</p>';
    const me = result?.me;
    const rows = result?.rows || [];
    const row = ({
      rank,
      id,
      score,
    }) => `<li class="${id === me?.id ? "mine" : ""}">
      ${rank <= 3 ? medal(rank) : "<b>#" + rank + "</b>"}
      <div><span>Climber ${id}${id === me?.id ? " · You" : ""}</span>
      ${meter("Points compared with the leader", score, rows[0].score)}</div>
      <strong>${score} pts</strong></li>`;
    return `${error ? '<p role="alert">' + error + "</p>" : ""}
      ${result ? podium(rows, me) : ""}
      ${me ? standing(me) : ""}
      ${
        !token
          ? `<div class="joinCard"><strong>${rows.length ? "Find your place on the podium" : "Be the first climber"}</strong>
      <p>Earn up to 100 points a day. Your alias and score are public. ${cloud ? "Members see your generated alias and points. Your planner stays private." : "Only habit counts, date, time zone and a browser ID are sent for ranking."}</p>
      ${btn("joinrank", "Join leaderboard", "primary")}</div>`
          : ""
      }
      <details class="rankRules"><summary>How scoring works</summary>
      <p><b>Today’s points</b> come from the share of daily habits checked off, rounded to a whole percent. Three out of four earns 75 points. Completing the fourth raises today’s score to 100. Undoing a check lowers it again.</p>
      <p><b>All-time points</b> add up from the day you join. ${cloud ? "Scores reset daily at 00:00 UTC. Sync before then. Points use the current local habit list." : "Sync online before midnight in your original time zone."} The last synced score for that day then locks. Tasks, water logs and focus minutes don’t earn extra points.</p>
      <p><b>Ranking</b> counts everyone with more points than you. Ties share a rank and medal. At 75 points, you need 5 to tie a climber on 80 and 6 to pass. The bars in the list compare totals with the leader.</p>
      <p>${cloud ? "Your account keeps your rank across devices. Leave to delete your score." : "Your identity stays in this browser. Clearing site data loses access to your entry. Leave first if you want it deleted."}</p></details>
      ${
        result
          ? `<div class="rankTitle"><h3>All-time top 50</h3><span>${result.total} worldwide</span></div>
      <ol>${rows.map(row).join("") || "<li>No entries yet</li>"}</ol>`
          : ""
      }
      <small>${pending ? "Updating…" : cloud ? "Tap refresh for the latest standings" : "Refreshes every 30 seconds while open"}</small>
      ${token ? btn("leaverank", "Leave and delete score", "link") : ""}`;
  }
  function paint() {
    const el = visible();
    if (!el) return;
    const open = el.querySelector("details")?.open;
    const focus = el.contains(document.activeElement)
      ? document.activeElement
      : null;
    el.innerHTML = content();
    if (open) el.querySelector("details").open = true;
    if (focus)
      el.querySelector(
        focus.matches("summary")
          ? "summary"
          : '[data-act="' + focus.dataset.act + '"]',
      )?.focus({ preventScroll: true });
  }
  function progress() {
    const data = JSON.parse(localStorage.getItem(storage)) || initial;
    const day = today();
    const ids = data.days[day]?.done || [];
    return {
      day,
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      done: data.habits.filter((h) => ids.includes(h.id)).length,
      count: data.habits.length,
    };
  }
  async function sync(action = "refresh") {
    if (standalone) return;
    if (pending) {
      queued = true;
      return;
    }
    pending = true;
    try {
      if (cloud) {
        if (!navigator.onLine) throw Error();
        error = "";
        paint();
        const data = await cloud.sync(action, progress(), !!visible());
        token = cloud.joined;
        if (data) result = data;
        return;
      }
      token = localStorage.getItem(key) || undefined;
      if (action === "joinrank" && !token) {
        const id = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join("");
        localStorage.setItem(key, id);
        token = id;
      }
      const leaving = action === "leaverank";
      const payload = token && !leaving ? progress() : {};
      const signature = JSON.stringify(payload);
      if (action === "auto" && (!token || signature === last)) return;
      error = "";
      paint();
      const response = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: leaving ? "leave" : token ? "sync" : "read",
          token,
          ...payload,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 409) {
        error =
          "Date or time zone differs from your registered day. Score not updated.";
        return;
      }
      if (!response.ok) throw Error();
      const data = await response.json();
      if (!Array.isArray(data.rows)) throw Error();
      result = data;
      last = signature;
      if (leaving) {
        localStorage.removeItem(key);
        token = undefined;
      }
    } catch (e) {
      if (cloud) console.error(e.message);
      error =
        "Couldn’t reach the leaderboard. Check your connection and refresh. Scores may be out of date.";
    } finally {
      pending = false;
      paint();
      if (queued) {
        queued = false;
        sync();
      }
    }
  }
  let timeout;
  function changed() {
    if (!token) return;
    clearTimeout(timeout);
    timeout = setTimeout(() => sync("auto"), cloud ? 2000 : 250);
  }
  if (cloud) document.addEventListener("refresh-score", changed);
  window.addEventListener("online", () => {
    if (token || visible()) sync();
  });
  setInterval(() => {
    if (!cloud && !document.hidden && (visible() || (error && token))) sync();
  }, 30000);
  return {
    changed,
    view: () =>
      panel(
        i("Award") + "Global leaderboard",
        '<div id="ranking">' + content() + "</div>",
        btn("refreshrank", i("RefreshCw"), "round", "Refresh leaderboard"),
        "rankPanel",
      ),
    action(a) {
      if (!["joinrank", "leaverank", "refreshrank"].includes(a)) return false;
      if (
        !pending &&
        (a !== "leaverank" ||
          confirm(
            "Permanently delete your leaderboard score? Your local progress will stay.",
          ))
      )
        sync(a);
      return true;
    },
    sync,
  };
}
