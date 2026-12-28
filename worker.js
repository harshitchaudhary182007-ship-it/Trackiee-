import { createRemoteJWKSet, jwtVerify } from "jose";
const project = "trackiee-climb-27";
const keys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const fail = (n) => json({ error: n }, n);
export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    // Let phone users tap normal browser links even if their PDF reader ignores annotations.
    if (pathname === "/Trackiee-Welcome.pdf" && req.method === "GET" &&
        /Android|iPhone|iPad|iPod|Mobile/i.test(req.headers.get("user-agent") || "") &&
        !req.headers.get("accept")?.startsWith("application/pdf")) {
      return new Response(null, { status: 302, headers: {
        Location: "/welcome", "Cache-Control": "private, no-store", Vary: "User-Agent, Accept"
      }});
    }
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (
      req.method !== "POST" ||
      req.headers.get("content-type") !== "application/json"
    )
      return fail(405);
    let uid;
    try {
      const token = req.headers
        .get("Authorization")
        ?.match(/^Bearer (.+)$/)?.[1];
      if (!token) return fail(401);
      const { payload } = await jwtVerify(token, keys, {
        issuer: "https://securetoken.google.com/" + project,
        audience: project,
        algorithms: ["RS256"],
        requiredClaims: ["exp", "iat", "auth_time", "sub"],
      });
      uid = payload.sub;
      if (
        !uid ||
        uid.length > 128 ||
        payload.iat > Date.now() / 1000 + 30 ||
        payload.auth_time > Date.now() / 1000 + 30
      )
        return fail(401);
    } catch {
      return fail(401);
    }
    if (
      Number(req.headers.get("content-length")) >
      (pathname === "/api/save" ? 9000000 : 2048)
    )
      return fail(413);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return fail(400);
    try {
      return await handle(env.DB, uid, pathname, body);
    } catch {
      return fail(503);
    }
  },
};
export async function handle(db, uid, path, b) {
  const sql = (s, ...args) =>
    args.length ? db.prepare(s).bind(...args) : db.prepare(s);
  if (path === "/api/activate") {
    if (typeof b.code !== "string" || !/^[A-F0-9]{32}$/.test(b.code))
      return fail(400);
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(b.code),
    );
    const hash = Array.from(new Uint8Array(digest), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    const done = await sql(
      "UPDATE OR IGNORE members SET uid=? WHERE code_hash=? AND uid IS NULL",
      uid,
      hash,
    ).run();
    return done.meta.changes === 1 ? json({ active: true }) : fail(409);
  }
  const user = await sql(
    "SELECT version,EXISTS(SELECT 1 FROM scores WHERE uid=?) joined FROM members WHERE uid=?",
    uid,
    uid,
  ).first();
  if (path === "/api/account") return json(user || { active: false });
  if (!user) return fail(403);
  if (path === "/api/load") {
    const [version, parts] = await db.batch([
      sql("SELECT version FROM members WHERE uid=?", uid),
      sql("SELECT body FROM pieces WHERE uid=? ORDER BY part", uid),
    ]);
    return json({
      version: version.results[0].version,
      chunks: parts.results.map((p) => p.body),
    });
  }
  if (path === "/api/save") {
    if (b.version !== user.version) return fail(409);
    if (
      !Number.isInteger(b.size) ||
      b.size < 1 ||
      b.size > 13 ||
      !Array.isArray(b.parts) ||
      b.parts.length > b.size
    )
      return fail(400);
    const stamp = crypto.randomUUID();
    const batch = [
      sql(
        "UPDATE members SET stamp=?,version=version+1 WHERE uid=? AND version=?",
        stamp,
        uid,
        b.version,
      ),
    ];
    const seen = new Set();
    for (const [i, body] of b.parts) {
      if (
        !Number.isInteger(i) ||
        i < 0 ||
        i >= b.size ||
        seen.has(i) ||
        typeof body !== "string" ||
        body.length > 700000
      )
        return fail(400);
      seen.add(i);
      batch.push(
        sql(
          "INSERT OR REPLACE INTO pieces(uid,part,body) SELECT uid,?,? FROM members WHERE uid=? AND stamp=?",
          i,
          body,
          uid,
          stamp,
        ),
      );
    }
    if (!seen.has(0)) return fail(400);
    batch.push(
      sql(
        "DELETE FROM pieces WHERE uid=? AND part>=? AND EXISTS(SELECT 1 FROM members WHERE uid=? AND stamp=?)",
        uid,
        b.size,
        uid,
        stamp,
      ),
    );
    const [write] = await db.batch(batch);
    return write.meta.changes ? json({ version: b.version + 1 }) : fail(409);
  }
  if (path !== "/api/rank") return fail(404);
  const queries = [];
  if (b.action === "leaverank")
    queries.push(sql("DELETE FROM scores WHERE uid=?", uid));
  else if (b.action === "joinrank" || user.joined) {
    const { count, done } = b;
    if (
      !Number.isSafeInteger(count) ||
      !Number.isSafeInteger(done) ||
      done < 0 ||
      done > count
    )
      return fail(400);
    const day = Math.floor(Date.now() / 86400000),
      points = Math.round((100 * done) / (count || 1));
    if (b.action === "joinrank")
      queries.push(
        sql(
          "INSERT OR IGNORE INTO scores(uid,day,today,score) VALUES(?,?,?,?)",
          uid,
          day,
          points,
          points,
        ),
      );
    queries.push(
      sql(
        "UPDATE scores SET score=score+?-CASE WHEN day=? THEN today ELSE 0 END, day=?, today=? WHERE uid=? AND (day<? OR (day=? AND today<>?))",
        points,
        day,
        day,
        points,
        uid,
        day,
        day,
        points,
      ),
    );
  }
  if (!b.visible) {
    if (queries.length) await db.batch(queries);
    return json({ joined: !!user.joined });
  }
  queries.push(
    sql("SELECT id,score FROM scores ORDER BY score DESC,id LIMIT 50"),
    sql("SELECT COUNT(*) total FROM scores"),
    sql(
      "SELECT id,score,today,(SELECT count(*)+1 FROM scores WHERE score>s.score) rank,(SELECT min(score) FROM scores WHERE score>s.score) nextScore FROM scores s WHERE uid=?",
      uid,
    ),
  );
  const results = await db.batch(queries);
  const me = results.pop().results[0],
    total = results.pop().results[0].total,
    rows = results.pop().results;
  let rank = 1;
  rows.forEach((r, i) => {
    if (i && r.score !== rows[i - 1].score) rank = i + 1;
    r.rank = rank;
  });
  return json({ rows, total, me, joined: !!me });
}
