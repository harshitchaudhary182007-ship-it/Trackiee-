import {
  doc,
  collection,
  getDoc,
  getDocs,
  deleteDoc,
  runTransaction,
  query,
  orderBy,
  limit,
  where,
  getCountFromServer,
} from "firebase/firestore";
export async function cloudRanks(store, uid) {
  const scores = collection(store, "scores"),
    ref = doc(scores, uid);
  let joined = localStorage.getItem("joined:" + uid) === "yes";
  const remember = (v) => {
    joined = v;
    localStorage.setItem("joined:" + uid, v ? "yes" : "no");
  };
  if (navigator.onLine) remember((await getDoc(ref)).exists());
  const alias = (s) =>
    Array.from(s.slice(0, 9))
      .map((c) => c.charCodeAt(0).toString(36))
      .join("")
      .slice(0, 8)
      .toUpperCase();
  const count = async (q) => (await getCountFromServer(q)).data().count;
  let previous = "";
  return {
    get joined() {
      return joined;
    },
    async sync(action, payload, visible) {
      const leave = action === "leaverank",
        join = action === "joinrank";
      if (leave) {
        await deleteDoc(ref);
        remember(false);
        previous = "";
      }
      const day = Math.floor(Date.now() / 86400000);
      const today = payload.count
        ? Math.round((100 * payload.done) / payload.count)
        : 0;
      const signature = day + ":" + today;
      if (!leave && (joined || join) && signature !== previous) {
        const accepted = await runTransaction(store, async (tx) => {
          const snap = await tx.get(ref),
            old = snap.data();
          if (!old && !join) return false;
          if (old?.day !== day || old?.today !== today)
            tx.set(ref, {
              day,
              today,
              score:
                (old?.score || 0) - (old?.day === day ? old.today : 0) + today,
            });
          return true;
        });
        remember(accepted);
        previous = accepted ? signature : "";
      }
      if (!visible) return;
      const [top, total, own] = await Promise.all([
        getDocs(query(scores, orderBy("score", "desc"), limit(50))),
        count(scores),
        getDoc(ref),
      ]);
      remember(own.exists());
      let rank = 0;
      const rows = top.docs.map((d, i, all) => {
        if (!i || all[i - 1].data().score !== d.data().score) rank = i + 1;
        return { id: alias(d.id), rank, score: d.data().score };
      });
      let me;
      if (own.exists()) {
        const s = own.data(),
          higher = query(scores, where("score", ">", s.score));
        const [ahead, next] = await Promise.all([
          count(higher),
          getDocs(query(higher, orderBy("score"), limit(1))),
        ]);
        me = {
          ...s,
          id: alias(uid),
          rank: ahead + 1,
          nextScore: next.docs[0]?.data().score ?? s.score,
        };
      }
      return { rows, total, me };
    },
  };
}
