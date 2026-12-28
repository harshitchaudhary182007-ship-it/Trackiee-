import {
  initializeTestEnvironment,
  assertFails,
} from "@firebase/rules-unit-testing";
import {
  doc,
  writeBatch,
  getDoc,
  setDoc,
  getDocs,
  collection,
  setLogLevel,
} from "firebase/firestore";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";
setLogLevel("silent");
const env = await initializeTestEnvironment({
  projectId: "demo-trackiee",
  firestore: {
    host: "127.0.0.1",
    port: 8087,
    rules: fs.readFileSync("firestore.rules", "utf8"),
  },
});
const code = () => randomBytes(16).toString("hex").toUpperCase();
const users = Array.from({ length: 30 }, () => {
  const id = code();
  return { id, key: code(), db: env.authenticatedContext(id).firestore() };
});
function activate({ db, id, key }) {
  const batch = writeBatch(db);
  batch.update(doc(db, "codes", key), { uid: id });
  batch.set(doc(db, "members", id), { code: key });
  return batch.commit();
}
try {
  const key = code();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore(),
      batch = writeBatch(db);
    for (const k of [key, ...users.map((u) => u.key)])
      batch.set(doc(db, "codes", k), { uid: null });
    await batch.commit();
  });
  const [a, b] = users;
  await assertFails(getDocs(collection(a.db, "scores")));
  await assertFails(getDoc(doc(a.db, "codes", key)));
  await assertFails(activate({ ...a, key: code() }));
  const race = await Promise.allSettled(
    [a, b].map((u) => activate({ ...u, key })),
  );
  assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
  const day = Math.floor(Date.now() / 86400000);
  await Promise.all(
    users.map(async (u, i) => {
      const { db, id } = u;
      if (race[i]?.status !== "fulfilled") await activate(u);
      await setDoc(doc(db, "profiles", id), { version: 1, body: id, parts: 0 });
      await setDoc(doc(db, "scores", id), { day, today: i, score: i });
      assert.equal((await getDoc(doc(db, "profiles", id))).data().body, id);
    }),
  );
  await assertFails(getDoc(doc(a.db, "profiles", b.id)));
  await assertFails(
    setDoc(doc(a.db, "profiles", b.id), { version: 2, body: "x", parts: 0 }),
  );
  await assertFails(
    setDoc(doc(a.db, "scores", a.id), { day, today: 1, score: 500 }),
  );
  await assertFails(
    setDoc(doc(a.db, "scores", a.id), { day: day + 1, today: 20, score: 20 }),
  );
  await assertFails(
    setDoc(doc(a.db, "scores", b.id), { day, today: 20, score: 20 }),
  );
  await assertFails(
    getDoc(doc(env.unauthenticatedContext().firestore(), "scores", a.id)),
  );
  console.log(
    "Passed 30 concurrent accounts, exclusive redemption, private data isolation, score and date limits",
  );
} finally {
  await env.cleanup();
}
