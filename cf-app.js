import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import config from "./auth-config.json";
import { planner } from "./d1-sync.js";
import { isDemoURL, landingHTML } from "./demo.js";
import "./cloud.css";
const root = document.querySelector("#app");
const splash = root.querySelector(".splash");
function revealPlanner() {
  if (splash?.isConnected) splash.remove();
}
function screen(title, content = "") {
  if (!content) {
    if (splash && !splash.isConnected) root.replaceChildren(splash);
    return;
  }
  root.innerHTML =
    '<section class="panel gate"><img src="/192.png" alt="Trackiee" width="68" height="68"><h1>' +
    title +
    "</h1>" +
    content +
    '<p role="alert"></p>' +
    "</section>";
}
function waitFor(button, label, task) {
  const form = button.closest(".gate");
  if (form.hasAttribute("aria-busy")) return;
  const original = button.innerHTML;
  form.setAttribute("aria-busy", "true");
  button.textContent = label;
  const controls = form.querySelectorAll("button");
  controls.forEach((el) => (el.disabled = true));
  error("");
  return task().finally(() => {
    form.removeAttribute("aria-busy");
    button.innerHTML = original;
    controls.forEach((el) => (el.disabled = false));
  });
}
const error = (s) => (root.querySelector("[role=alert]").textContent = s);
screen("Opening Trackiee…");
if ("serviceWorker" in navigator) {
  const register = () =>
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
async function start() {
  const auth = getAuth(initializeApp(config));
  if (__DEMO__)
    connectAuthEmulator(auth, "http://127.0.0.1:9098", {
      disableWarnings: true,
    });
  function login(create = false) {
    screen(
      create ? "Create your account" : "Welcome to Trackiee",
      `${create ? "" : landingHTML()}<form id="signin"><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password<input name="password" type="password" required minlength="8" autocomplete="${create ? "new" : "current-password"}"></label><button class="primary">${create ? "Create account" : "Sign in"}</button></form><button class="primary" id="google">Continue with Google</button><button class="link" id="switch">${create ? "Already registered? Sign in" : "Create account"}</button>${create ? "" : '<button class="link" id="reset">Forgot password?</button>'}<small>One purchase code unlocks one account. Sign in with the same account on every device.</small>`,
    );
    if (!create) root.querySelector(".gate")?.classList.add("landingGate");
    const form = root.querySelector("form");
    root.querySelector("#switch").onclick = () => {
      const email = form.elements.email.value;
      login(!create);
      root.querySelector("[name=email]").value = email;
    };
    root.querySelector("#google").onclick = (e) =>
      waitFor(e.currentTarget, "Opening Google…", () =>
        signInWithPopup(auth, new GoogleAuthProvider()).catch(() =>
          error("Google sign-in could not finish. Allow pop-ups or use email."),
        ),
      );
    form.onsubmit = async (e) => {
      e.preventDefault();
      await waitFor(
        form.querySelector("button"),
        create ? "Creating account…" : "Signing in…",
        async () => {
          const { email, password } = Object.fromEntries(new FormData(form));
          try {
            await (
              create
                ? createUserWithEmailAndPassword
                : signInWithEmailAndPassword
            )(auth, email.trim(), password);
          } catch (e) {
            error(
              e.code === "auth/too-many-requests"
                ? "Please try again later."
                : create
                  ? "Unable to register. Check your email or try signing in."
                  : "Check your email, password and connection.",
            );
          }
        },
      );
    };
    if (!create)
      root.querySelector("#reset").onclick = async () => {
        if (!form.elements.email.reportValidity()) return;
        try {
          await sendPasswordResetEmail(auth, form.elements.email.value.trim());
          error("If registered, check your inbox.");
        } catch {
          error("Unable to send. Try later.");
        }
      };
  }
  let session;
  async function open(user, activated) {
    if (session && user?.uid !== session) {
      location.reload();
      return;
    }
    if (!user) return login();

    const key = "active:" + user.uid;
    async function api(route, body = {}) {
      if (auth.currentUser?.uid !== user.uid) throw Error("Account changed");
      const res = await fetch("/api/" + route, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + (await user.getIdToken()),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok)
        throw Object.assign(Error("Request failed"), { status: res.status });
      return res.json();
    }
    screen("Opening Trackiee…");
    const saved = JSON.parse(localStorage.getItem(key));
    const warm =
      !activated &&
      !!saved &&
      !!localStorage.getItem("trackiee-v1:" + user.uid);
    const hasPlanner = !!localStorage.getItem("trackiee-v1:" + user.uid);
    const account =
      activated ??
      (warm
        ? saved
        : navigator.onLine
          ? await api("account")
          : saved);
    if (account && account.active !== false) {
      localStorage.setItem(key, JSON.stringify(account));
      session = user.uid;
      const sync = await planner(api, user.uid, account, warm);
      let last = "";
      const ranks = {
        joined: !!account.joined,
        async sync(action, progress, visible) {
          if (sync.checking) await sync.checking;
          if (sync.stale)
            throw Error("A newer copy of the planner is available");
          const signature = [
            progress.done,
            progress.count,
            Math.floor(Date.now() / 86400000),
          ].join("-");
          if (action === "auto" && (signature === last || sync.dirty)) return;
          const result = await api("rank", { action, ...progress, visible });
          this.joined = result.joined;
          last = signature;
          if (visible) return result;
        },
      };
      window.addEventListener("planner-saved", () => {
        if (ranks.joined) document.dispatchEvent(new Event("refresh-score"));
      });
      window.trackieeCloud = {
        sync,
        ranks,
        logout: async () => {
          if (sync.dirty)
            return alert(
              "Your changes are still on this device. Reconnect and wait for sync before signing out.",
            );
          await signOut(auth);
          sync.clear();
          localStorage.removeItem(key);
          location.reload();
        },
      };
      await import("./main.js");
      revealPlanner();
      return;
    }
    screen(
      "Activate Trackiee",
      '<p>Enter the one-time code from your purchase for <strong></strong>.</p><form><label>Activation code<input required name="code" autocomplete="off" autocapitalize="characters"></label><button class="primary">Activate</button></form><button class="link">Sign out</button>',
    );
    root.querySelector("strong").textContent = user.email;
    root.querySelector(".link").onclick = () => signOut(auth);
    root.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      const code = e.target.elements.code.value
        .replace(/[\s-]/g, "")
        .toUpperCase();
      if (!/^[0-9A-F]{32}$/.test(code))
        return error("Check the 32-character purchase code.");
      if (!navigator.onLine)
        return error("Connect to the internet to activate.");
      await waitFor(
        e.target.querySelector("button"),
        "Activating…",
        async () => {
          try {
            await api("activate", { code });
          } catch {
            return error(
              "Code invalid or already used. Check your connection and try again.",
            );
          }
          await open(user, { version: 0, joined: 0 }).catch(failed);
        },
      );
    };
  }
  onAuthStateChanged(auth, (user) => open(user).catch(failed));
}
function failed(e) {
  console.error(e.code || e.message);
  screen(
    "Couldn’t open Trackiee",
    '<p>Check your connection and try again. Saved data on this device is unchanged.</p><button class="primary">Retry</button>',
  );
  root.querySelector("button").onclick = () => location.reload();
}
if (isDemoURL()) {
  // No-login demo: main.js runs with isolated demo storage only. Auth,
  // cloud sync, member state and purchase activation are never touched.
  window.trackieeDemo = true;
  import("./main.js")
    .then(revealPlanner)
    .catch(failed);
} else {
  start().catch(failed);
}

