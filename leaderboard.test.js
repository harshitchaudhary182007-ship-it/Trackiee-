import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { leaderboard } from "./leaderboard-api.js";

test("Daily points are replaced, then frozen at local midnight", async (t) => {
  let time = "2026-01-02T18:29:59Z";
  const api = leaderboard(":memory:", () => new Date(time));
  const server = http.createServer(api);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const payload = {
    token: "a".repeat(64),
    action: "sync",
    zone: "Asia/Kolkata",
    day: "2026-01-02",
    done: 2,
    count: 4,
  };
  const sync = async (overrides = {}, status = 200) => {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/leaderboard",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, ...overrides }),
      },
    );
    assert.equal(response.status, status);
    return (await response.json()).me?.score;
  };
  assert.equal(await sync(), 50);
  assert.equal(await sync({ done: 3 }), 75);
  await sync({ done: 5 }, 400);
  await sync({ day: "2026-01-03" }, 409);
  time = "2026-01-02T18:30:00Z";
  await sync({ done: 4 }, 409);
  await sync({ zone: "UTC" }, 409);
  payload.day = "2026-01-03";
  assert.equal(await sync(), 125);
  assert.equal(await sync(), 125);
  assert.equal(await sync({ done: 0 }), 75);
});
