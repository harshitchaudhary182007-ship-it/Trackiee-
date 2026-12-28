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
import {
  initializeFirestore,
  connectFirestoreEmulator,
  getDoc,
  doc,
  writeBatch,
} from "firebase/firestore";
import { planner } from "./cloud-sync.js";
import { cloudRanks } from "./cloud-rank.js";
import { isDemoURL, landingHTML } from "./demo.js";
import "./cloud.css";
const root = document.querySelector("#app");
function screen(title, content = "") {
  root.innerHTML =
    '<section class="panel gate"><img src="/192.png" alt="Trackiee" width="68" height="68"><h1>' +
    title +
    "</h1>" +
    content +
    '<p role="alert"></p></section>';
}
const error = (s) => (root.querySelector("[role=alert]").textContent = s);
screen("Opening Trackiee…");
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
async function start() {
  const config = __DEMO__
    ? {
        apiKey: "demo-key",
        projectId: "demo-trackiee",
        authDomain: "localhost",
      }
    : JSON.parse(localStorage.getItem("firebase-config")) ||
      (await fetch("/__/firebase/init.json").then((r) => r.json()));
  if (!__DEMO__)
    localStorage.setItem("firebase-config", JSON.stringify(config));
  const app = initializeApp(config),
    auth = getAuth(app),
    store = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    });
  if (__DEMO__) {
    connectAuthEmulator(auth, "http://127.0.0.1:9098", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(store, "127.0.0.1", 8087);
  }
  function login(create = false) {
    screen(
      create ? "Create your account" : "Welcome to Trackiee",
      `${create ? "" : landingHTML()}<form id="signin"><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password<input name="password" type="password" required minlength="8" autocomplete="${create ? "new" : "current-password"}"></label><button class="primary">${create ? "Create account" : "Sign in"}</button></form><button class="primary" id="google">Continue with Google</button><button class="link" id="switch">${create ? "Already registered? Sign in" : "Create account"}</button>${create ? "" : '<button class="link" id="reset">Forgot password?</button>'}<small>Use the account you’ll keep. One purchase code activates one account. Your planner, including photos, syncs privately. Joining the leaderboard shares your account ID and scores.</small>`,
    );
    if (!create) root.querySelector(".gate")?.classList.add("landingGate");
    const form = root.querySelector("form");
    root.querySelector("#switch").onclick = () => login(!create);
    root.querySelector("#google").onclick = () =>
      signInWithPopup(auth, new GoogleAuthProvider()).catch(() =>
        error("Google sign-in could not finish. Allow pop-ups or use email."),
      );
    form.onsubmit = async (e) => {
      e.preventDefault();
      const { email, password } = Object.fromEntries(new FormData(form));
      try {
        await (
          create ? createUserWithEmailAndPassword : signInWithEmailAndPassword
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
  async function open(user) {
    if (session && user?.uid !== session) {
      location.reload();
      return;
    }
    if (!user) return login();
    const member = doc(store, "members", user.uid),
      key = "active:" + user.uid;
    screen("Opening Trackiee…");
    if (
      navigator.onLine
        ? (await getDoc(member)).exists()
        : localStorage.getItem(key)
    ) {
      localStorage.setItem(key, "yes");
      session = user.uid;
      const sync = await planner(store, user.uid);
      const ranks = await cloudRanks(store, user.uid);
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
      const batch = writeBatch(store);
      batch.update(doc(store, "codes", code), { uid: user.uid });
      batch.set(member, { code });
      try {
        await batch.commit();
      } catch {
        return error(
          "Code invalid or already used. Check your connection and try again.",
        );
      }
      location.reload();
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
  // No-login demo: isolated demo storage only; auth/cloud/purchase untouched.
  window.trackieeDemo = true;
  import("./main.js").catch(failed);
} else {
  start().catch(failed);
}
