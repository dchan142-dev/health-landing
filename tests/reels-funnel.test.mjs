import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createReelsAdmin } from "../server/reels-admin.mjs";
import { createReelsStore } from "../server/reels-store.mjs";

const origin = "https://health-decoder.example";
const exportKey = "test-funnel-export-key";
let db, store, admin;

before(() => {
  db = new PGlite();
  store = createReelsStore({ pool: db, encryptionKey: Buffer.alloc(32, 7).toString("base64") });
  admin = createReelsAdmin({
    origin, exportKey, getStore: () => store,
    getSession: headers => ({ user: { role: headers.get("cookie") } }),
  });
});

after(async () => { await db?.close(); });

function event(overrides = {}) {
  return { session_key: randomUUID(), event_name: "page_view", day: "01", axis: "metabolic", ...overrides };
}

async function track(payload, headers = { origin }, raw = JSON.stringify(payload)) {
  const { trackReels } = await import("../api/track.js");
  return trackReels(new Request(origin + "/api/track", {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body: raw,
  }), { store, origin });
}

test("tracking requires an exact trusted origin or same-origin referrer", async () => {
  for (const headers of [
    {}, { origin: "null" }, { origin: origin + ".invalid" },
    { origin: "https://health-decoder.com" },
    { origin: "https://outside.example", referer: origin + "/reels-quiz/" },
    { origin, referer: "https://outside.example/reels-quiz/" },
  ]) {
    const response = await track(event(), headers);
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("cache-control"), "no-store, no-cache, must-revalidate, private");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  }
  assert.equal((await track(event(), { referer: origin + "/reels-quiz/?day=01" })).status, 204);
});

test("tracking rejects oversized JSON, non-JSON media, and fields outside the anonymous allowlists", async () => {
  const payload = event();
  assert.equal((await track(payload, { origin }, " ".repeat(2049))).status, 413);
  assert.equal((await track(payload, { origin, "content-type": "text/plain" })).status, 415);
  assert.equal((await track(payload, { origin }, "{")).status, 400);
  for (const override of [
    { event_name: "custom" }, { event_name: "constructor" }, { day: "31" },
    { day: "1" }, { axis: "made-up" }, { device_type: "tablet" }, { session_key: "invalid" },
    { email: "name@example.test" }, { answers: {} },
  ]) assert.equal((await track({ ...payload, ...override })).status, 400);
  const { rows } = await db.query("SELECT session_key FROM hd_reels_funnel_events WHERE session_key = $1", [payload.session_key]);
  assert.deepEqual(rows, []);
});

test("retries of an event store a single anonymous row, with an independent row for another stage", async () => {
  const payload = event({ entry_id: "reel:01", src: "instagram", device_type: "desktop" });
  const results = await Promise.all([track(payload), track(payload), track({ ...payload, event_name: "q1_submit" })]);
  assert.deepEqual(results.map(response => response.status), [204, 204, 204]);
  const { rows } = await db.query("SELECT * FROM hd_reels_funnel_events WHERE session_key = $1 ORDER BY event_name", [payload.session_key]);
  assert.deepEqual(rows.map(({ id, created_at, ...row }) => row), ["page_view", "q1_submit"].map(event_name => ({
    session_key: payload.session_key, event_name, day_code: "01", axis_code: "metabolic",
    entry_id: "reel:01", src_tag: "instagram", device_type: "desktop",
  })));
  assert.ok(rows.every(row => Number.isFinite(new Date(row.created_at).getTime())));
});

function report(query, headers = { authorization: "Bearer " + exportKey }) {
  return admin.funnelStats(new Request(origin + "/api/admin/funnel-stats?" + query, { headers }));
}

test("funnel report uses inclusive Hong Kong dates and groups counts by Day and Axis", async () => {
  const visit = event({ day: "05", axis: "dual" });
  const visits = [visit, event({ day: "05", axis: "dual" }), event({ axis: "dual" }), event({ day: "05" })];
  for (const entry of visits) assert.equal((await track(entry)).status, 204);
  for (const event_name of ["welcome_play", "q7_submit", "step10_unlocked", "step13_wa_click"]) {
    await track({ ...visit, event_name });
  }
  const outside = event({ day: "05", axis: "dual" });
  await track(outside);
  await db.query("UPDATE hd_reels_funnel_events SET created_at = $1 WHERE session_key = ANY($2::varchar[])",
    ["2026-11-27T16:00:00Z", visits.map(row => row.session_key)]);
  await db.query("UPDATE hd_reels_funnel_events SET created_at = $1 WHERE session_key = $2",
    ["2026-11-28T16:00:00Z", outside.session_key]);
  const response = await report("from=2026-11-28&to=2026-11-28&day=05&axis=dual");
  assert.equal(response.status, 200);
  const { stages, by_day_axis } = await response.json();
  assert.equal(stages.length, 16);
  assert.deepEqual(stages[1], {
    event_name: "welcome_play", label: "02. 開播 Welcome", sessions: 1,
    pct_of_landing: 50, retention_from_prev: 50, drop_from_prev: 1,
  });
  assert.deepEqual(by_day_axis, [{
    day_code: "05", axis_code: "dual", page_views: 2, q7_completed: 1, unlocked: 1, wa_clicks: 1,
  }]);
  assert.equal(JSON.stringify(stages).includes(visit.session_key), false);
});

test("the last-24-hour filter excludes older events and schema creates both indexes", async () => {
  const older = event({ day: "27", axis: "gut" });
  await track(older);
  await track(event({ day: "27", axis: "gut", entry_id: "98760001", src: "visitor@example.test" }));
  await db.query("UPDATE hd_reels_funnel_events SET created_at = NOW() - INTERVAL '25 hours' WHERE session_key = $1", [older.session_key]);
  const response = await report("days=1&day=27&axis=gut");
  assert.equal((await response.json()).stages[0].sessions, 1);
  const { rows } = await db.query("SELECT entry_id, src_tag FROM hd_reels_funnel_events WHERE day_code = '27' AND session_key <> $1", [older.session_key]);
  assert.deepEqual(rows, [{ entry_id: "", src_tag: "" }]);
  const indexes = await db.query("SELECT indexname FROM pg_indexes WHERE tablename = 'hd_reels_funnel_events' ORDER BY indexname");
  assert.deepEqual(indexes.rows.map(row => row.indexname), [
    "hd_reels_funnel_events_pkey", "idx_reels_funnel_created_at", "idx_reels_funnel_day_axis", "uq_reels_funnel_session_event",
  ]);
});

test("tracking discards arbitrary personal-looking values entered in campaign fields", async () => {
  const payload = event({ entry_id: "Chris-Chan", src: "2001:db8::1234" });
  assert.equal((await track(payload)).status, 204);
  const { rows } = await db.query("SELECT entry_id, src_tag FROM hd_reels_funnel_events WHERE session_key = $1", [payload.session_key]);
  assert.deepEqual(rows, [{ entry_id: "", src_tag: "" }]);
});

test("legacy-shaped session tokens are stored opaquely and still deduplicate", async () => {
  const payload = event({ session_key: "chris-chan-98760001", day: "26", axis: "gut" });
  assert.equal((await track(payload)).status, 204);
  assert.equal((await track(payload)).status, 204);
  const { rows } = await db.query("SELECT session_key FROM hd_reels_funnel_events WHERE day_code = '26' AND axis_code = 'gut'");
  assert.equal(rows.length, 1);
  assert.match(rows[0].session_key, /^[a-f0-9]{64}$/);
});

test("funnel reports share the existing access control and CSV uses a BOM", async () => {
  assert.equal((await report("format=json", {})).status, 401);
  assert.equal((await report("key=" + exportKey, {})).status, 401);
  assert.equal((await report("format=json", { cookie: "visitor" })).status, 403);
  assert.equal((await report("format=json&from=2026-02-30")).status, 400);
  assert.equal((await report("format=json&from=2026-11-29&to=2026-11-28")).status, 400);
  const all = await report("days=7&day=all&axis=all");
  assert.equal(all.status, 200);
  assert.deepEqual((await all.json()).filters, { days: 7, from: null, to: null, day: "all", axis: "all" });
  const csv = await report("format=csv&days=7&day=05&axis=dual", { cookie: "admin" });
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get("content-disposition"), /reels-funnel-7d-day05-dual\.csv/);
  assert.deepEqual([...new Uint8Array(await csv.clone().arrayBuffer()).slice(0, 3)], [239, 187, 191]);
  assert.match(await csv.text(), /"page_view","01\. 總入頁","[0-9]+"/);
});

test("funnel CSV escapes formula prefixes in string cells", async () => {
  const exportAdmin = createReelsAdmin({
    origin, exportKey,
    getStore: () => ({
      getFunnelStats: async () => ({
        by_day_axis: [],
        stages: ["=", "+", "-", "@"].map(prefix => ({
          event_name: "page_view", label: `${prefix}1`, sessions: 1,
          pct_of_landing: 100, retention_from_prev: 100, drop_from_prev: 0,
        })),
      }),
    }),
  });
  const response = await exportAdmin.funnelStats(new Request(origin + "/api/admin/funnel-stats?format=csv", {
    headers: { authorization: "Bearer " + exportKey },
  }));
  assert.equal(response.status, 200);
  const csv = await response.text();
  for (const prefix of ["=", "+", "-", "@"]) assert.ok(csv.includes(`"'${prefix}1"`));
});
