import { doc, getDoc, onSnapshot, runTransaction } from "firebase/firestore";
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
export async function planner(store, uid) {
  const ref = doc(store, "profiles", uid),
    part = (i) => doc(ref, "parts", String(i));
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
    const data = snapshot.data();
    if (!data) return;
    const pieces = await Promise.all(
      Array.from({ length: data.parts }, (_, i) => getDoc(part(i))),
    );
    if (data.parts && (await getDoc(ref)).data().version !== data.version)
      throw Error("changed");
    const body = data.body + pieces.map((p) => p.data().body).join("");
    previous = [data.body, ...pieces.map((p) => p.data().body)];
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
        await restore(await getDoc(ref));
        location.reload();
      } catch {
        alert("Reconnect and try again.");
      }
    };
    here.onclick = async () => {
      try {
        accept((await getDoc(ref)).data().version);
        previous = [];
        dialog.remove();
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
      const result = await runTransaction(store, async (tx) => {
        const current = (await tx.get(ref)).data();
        if ((current?.version || 0) !== version) return false;
        tx.set(ref, {
          version: version + 1,
          body: chunks[0],
          parts: chunks.length - 1,
        });
        for (let i = 1; i < chunks.length; i++)
          if (chunks[i] !== previous[i])
            tx.set(part(i - 1), { body: chunks[i] });
        for (let i = chunks.length - 1; i < (current?.parts || 0); i++)
          tx.delete(part(i));
        return true;
      });
      if (!result) return resolve();
      previous = chunks;
      accept(version + 1);
      if (value === local()) {
        dirty = false;
        localStorage.removeItem(pending);
        status("Synced");
      } else schedule(300);
    } catch {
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
  if (navigator.onLine) {
    const snap = await getDoc(ref);
    if (
      !dirty &&
      snap.exists() &&
      (!local() || snap.data().version !== version)
    )
      await restore(snap);
    status(dirty ? "Waiting to sync" : "Synced");
  }
  if (dirty) schedule(500);
  onSnapshot(
    ref,
    (snap) => {
      if (
        !snap.exists() ||
        snap.metadata.hasPendingWrites ||
        snap.metadata.fromCache ||
        snap.data().version <= version
      )
        return;
      setTimeout(() => {
        if (snap.data().version <= version || busy) return;
        if (dirty) resolve();
        else if (
          document.querySelector(
            "dialog[open],input:focus,textarea:focus,select:focus",
          )
        )
          status("New cloud version • reopen to load");
        else location.reload();
      }, 500);
    },
    () => status("Sync paused • reopen when online"),
  );
  window.addEventListener("online", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flush();
  });
  return {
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
