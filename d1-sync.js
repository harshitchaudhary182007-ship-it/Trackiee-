// Keep the photos at stable boundaries even when the journal changes length.
function split(value) {
  const { photos, ...rest } = JSON.parse(value);
  const main = JSON.stringify(rest).slice(0, -1) + ',"photos":';
  const board = JSON.stringify(photos) + "}";
  const pieces = [];
  for (const text of photos.length ? [main, board] : [main + board]) {
    for (let start = 0; start < text.length;) {
      let end = start + 700000;
      if (/[^\x00-\x7F]/.test(text.slice(start, end))) end = start + 240000;
      if (/[\uD800-\uDBFF]/.test(text.charAt(end - 1))) end--;
      pieces.push(text.slice(start, end));
      start = end;
    }
  }
  return pieces;
}
// Compare versions before every commit. Large vision boards use atomic chunks.
export async function planner(api, uid, account, warm = false) {
  const storage = "trackiee-v1:" + uid,
    rev = storage + ":version",
    pending = storage + ":pending";
  const local = () => localStorage.getItem(storage);
  let version = Number(localStorage.getItem(rev)),
    dirty = !!localStorage.getItem(pending),
    busy = false,
    timeout,
    conflict = false;
  let message = "Saved on this device";
  let previous = [];
  function status(s) {
    message = s;
    const el = document.querySelector("#syncStatus");
    if (el) el.textContent = s;
  }
  function accept(v) {
    localStorage.setItem(rev, String((version = v)));
  }
  async function restore(snapshot) {
    const data = snapshot;
    previous = data.chunks;
    const body = previous.join("");
    JSON.parse(body);
    localStorage.setItem(storage, body);
    accept(data.version);
    localStorage.removeItem(pending);
    dirty = false;
    status("Synced");
  }
  function resolve() {
    if (conflict) return;
    conflict = true;
    const dialog = document.createElement("dialog");
    dialog.innerHTML =
      '<h2>Two versions saved</h2><p>Another device changed your planner. Choose which complete copy to keep. Download this device’s copy first if you need both.</p><a download="Trackiee-local.json">Download local copy</a><p><button class="primary">Use cloud copy</button> <button class="link">Keep this device</button></p>';
    document.body.append(dialog);
    dialog.querySelector("a").href = URL.createObjectURL(
      new Blob([local()], { type: "application/json" }),
    );
    dialog.oncancel = (e) => e.preventDefault();
    dialog.showModal();
    const [remote, here] = dialog.querySelectorAll("button");
    remote.onclick = async () => {
      try {
        await restore(await api("load"));
        location.reload();
      } catch {
        alert("Reconnect and try again.");
      }
    };
    here.onclick = async () => {
      try {
        accept((await api("account")).version);
        previous = [];
        dialog.remove();
        stale = false;
        conflict = false;
        changed();
      } catch {
        alert("Reconnect and try again.");
      }
    };
  }
  async function flush() {
    if (!dirty || busy || conflict || !navigator.onLine) return;
    busy = true;
    const value = local();
    try {
      const chunks = split(value);
      if (chunks.length > 13) {
        status("Planner too large to sync • remove photos");
        return;
      }

      const parts = chunks
        .map((body, i) => [i, body])
        .filter(([i, body]) => i === 0 || body !== previous[i]);
      await api("save", { parts, version, size: chunks.length });
      previous = chunks;
      accept(version + 1);
      if (value === local()) {
        dirty = false;
        localStorage.removeItem(pending);
        status("Synced");
        window.dispatchEvent(new Event("planner-saved"));
      } else schedule(300);
    } catch (e) {
      if (e.status === 409) return resolve();
      status("Saved locally • waiting to sync");
      schedule(60000);
    } finally {
      busy = false;
    }
  }
  function schedule(ms) {
    clearTimeout(timeout);
    timeout = setTimeout(flush, ms);
  }
  function changed() {
    dirty = true;
    localStorage.setItem(pending, "1");
    status("Saved locally • waiting to sync");
    schedule(1600);
  }
  let stale = false;
  if (navigator.onLine && !warm) {
    if (!dirty && account.version && (!local() || account.version !== version))
      await restore(await api("load"));
    else if (!dirty && local()) previous = split(local());
    status(dirty ? "Waiting to sync" : "Synced");
  }
  if (dirty) schedule(500);
  async function refresh() {
    if (!navigator.onLine || document.hidden || busy || conflict) return;
    if (dirty) return flush();
    try {
      const latest = await api("account");
      if (latest.active === false) {
        localStorage.removeItem("active:" + uid);
        location.reload();
        return;
      }
      localStorage.setItem("active:" + uid, JSON.stringify(latest));
      if (latest.version > version && !busy) {
        stale = true;
        if (dirty) return resolve();
        if (
          document.querySelector(
            "dialog[open],input:focus,textarea:focus,select:focus",
          )
        )
          status("Reopen to load new cloud version");
        else {
          const snapshot = await api("load");
          if (dirty || busy) return resolve();
          if (
            document.querySelector(
              "dialog[open],input:focus,textarea:focus,select:focus",
            )
          )
            return status("Reopen to load new cloud version");
          await restore(snapshot);
          location.reload();
        }
      } else if (!dirty && !busy && latest.version === version) {
        stale = false;
        status("Synced");
      }
    } catch {
      status("Sync paused • check connection");
    }
  }
  const checking = warm && navigator.onLine ? refresh() : null;
  window.addEventListener("online", refresh);
  document.addEventListener("visibilitychange", () =>
    document.hidden ? flush() : refresh(),
  );
  return {
    checking,
    get stale() {
      return stale;
    },
    storage,
    changed,
    get status() {
      return message;
    },
    get dirty() {
      return dirty;
    },
    clear() {
      for (const k of [storage, rev, pending]) localStorage.removeItem(k);
    },
  };
}
