import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";

export function leaderboard(
  file = process.env.TRACKIEE_DB || join(homedir(), ".trackiee.sqlite"),
  clock = () => new Date(),
) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS players(
      id INTEGER PRIMARY KEY AUTOINCREMENT, secret TEXT UNIQUE NOT NULL,
      zone TEXT NOT NULL, day TEXT NOT NULL, previous INTEGER DEFAULT 0, points INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS scores ON players(previous + points DESC, id);`);
  const lookup = db.prepare("SELECT * FROM players WHERE secret=?");
  const submit =
    db.prepare(`INSERT INTO players(secret,zone,day,points) VALUES(?,?,?,?)
    ON CONFLICT(secret) DO UPDATE SET
    previous=previous + CASE WHEN day < excluded.day THEN points ELSE 0 END,
    day=excluded.day, points=excluded.points WHERE excluded.day>=day AND excluded.zone=zone`);
  const top = db.prepare(
    "SELECT id,previous+points score FROM players ORDER BY previous+points DESC,id LIMIT 50",
  );
  const above = db.prepare(
    "SELECT count(*)+1 rank,min(previous+points) nextScore FROM players WHERE previous+points>?",
  );
  const total = db.prepare("SELECT count(*) n FROM players");
  const remove = db.prepare("DELETE FROM players WHERE secret=?");
  return async function api(req, res, next) {
    if (req.url !== "/api/leaderboard") return next();
    const send = (status, body = {}) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(body));
    };
    try {
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        return send(400);
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 1024) return send(413);
      }
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return send(400);
      }
      if (!data || typeof data !== "object") return send(400);
      const { token, action, zone, day, done, count } = data;
      let secret;
      if (token !== undefined) {
        if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
          return send(400);
        secret = createHash("sha256").update(token).digest("hex");
      }
      if (action === "leave" && secret) remove.run(secret);
      else if (action === "sync" && secret) {
        if (
          typeof zone !== "string" ||
          !Number.isSafeInteger(count) ||
          !Number.isSafeInteger(done) ||
          done < 0 ||
          done > count
        )
          return send(400);
        const player = lookup.get(secret);
        let current;
        try {
          current = new Intl.DateTimeFormat("sv-SE", {
            timeZone: player?.zone ?? zone,
          }).format(clock());
        } catch {
          return send(400);
        }
        if (current !== day || (player && player.zone !== zone))
          return send(409);
        if (
          !player ||
          player.day !== day ||
          player.points !== Math.round((100 * done) / (count || 1))
        ) {
          if (
            !submit.run(
              secret,
              zone,
              day,
              Math.round((100 * done) / (count || 1)),
            ).changes
          )
            return send(409);
        }
      } else if (action !== "read") return send(400);
      const me = secret && lookup.get(secret);
      const rows = top.all();
      let rank = 1;
      rows.forEach((row, index) => {
        if (index && rows[index - 1].score !== row.score) rank = index + 1;
        row.rank = rank;
      });
      const score = me && me.previous + me.points;
      send(200, {
        rows,
        total: total.get().n,
        me: me && { id: me.id, score, today: me.points, ...above.get(score) },
      });
    } catch (error) {
      console.error(error.message);
      if (!res.headersSent) send(500);
    }
  };
}
