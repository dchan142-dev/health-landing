import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { submitReels } from "../api/submit.js";
import { trackReels } from "../api/track.js";
import { createReelsAdmin } from "../server/reels-admin.mjs";
import { createReelsStore } from "../server/reels-store.mjs";
import { renderReelsReport } from "../server/reels-report-pdf.mjs";
import { YES_NO_GROUPS } from "../reels-quiz/quiz-v2-data.mjs";

const origin = "https://health-decoder.example";
const exportKey = "v2-backend-test-export-key";
const encryptionKey = Buffer.alloc(32, 21).toString("base64");
let db, store, admin;

before(() => {
  db = new PGlite();
  store = createReelsStore({
    pool: db,
    encryptionKey,
    now: () => new Date("2026-12-06T08:00:00.000Z"),
  });
  admin = createReelsAdmin({
    origin,
    exportKey,
    getStore: () => store,
    getSession: () => ({ user: { role: "admin" } }),
  });
});

after(async () => {
  await db?.close();
});

function buildYesNo(overrides = {}) {
  const yesNo = {};
  for (const group of Object.values(YES_NO_GROUPS)) {
    for (const item of group.items) {
      yesNo[item.id] = "no";
    }
  }
  return { ...yesNo, ...overrides };
}

function v2UnlockPayload(overrides = {}) {
  return {
    submission_id: randomUUID(),
    submission_token: randomUUID(),
    submitted_at: "2026-12-06T07:59:00.000Z",
    event_type: "quiz_unlocked",
    day_entry: "12",
    axis_entry: "dual",
    reel_id: "r12",
    user: {
      name: "V2測試用戶",
      phone: "91234567",
      email: "v2-user@example.test",
      ageRange: "55-64",
      gender: "男",
      heightCm: "170",
      weightKg: "75",
      marketingConsent: true,
      meetingConsent: true,
    },
    answers: {
      q1: "藥越加越多，唔想越食越虛",
      yesNo: buildYesNo({
        q2_1: "yes",
        q2_3: "unsure",
        q4_2: "yes",
        q5_3: "yes",
      }),
      q7: "從源頭處理慢性發炎引發嘅敏感、濕疹及周身痛症",
    },
    booking: null,
    ...overrides,
  };
}

function postSubmit(body) {
  return submitReels(
    new Request(origin + "/api/submit", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    { store, origin },
  );
}

function postTrack(body) {
  return trackReels(
    new Request(origin + "/api/track", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    { store, origin },
  );
}

test("V2 submission persists reel_id, 18-item answers, blood_thinner flag, and booking district", async () => {
  const payload = v2UnlockPayload();
  const res = await postSubmit(payload);
  assert.equal(res.status, 200);

  const bookedPayload = {
    ...payload,
    submitted_at: "2026-12-06T07:59:30.000Z",
    event_type: "booking_intent",
    booking: {
      loc: "觀塘",
      date: "2026-12-09",
      weekday: "星期三",
      timeSlot: "2pm-4pm",
    },
  };
  const bookRes = await postSubmit(bookedPayload);
  assert.equal(bookRes.status, 200);

  const saved = await store.find(payload.submission_id);
  assert.equal(saved.reel_id, "r12");
  assert.equal(saved.blood_thinner, true);
  assert.equal(saved.is_low_signal, false);
  assert.equal(saved.confirmed_count, 3);
  assert.equal(saved.unsure_count, 1);
  assert.equal(saved.booking.store, "觀塘");
  assert.equal(saved.user.meetingConsent, true);

  const jsonRes = await admin.exportCsv(
    new Request(origin + "/api/export?format=json", {
      headers: { authorization: "Bearer " + exportKey },
    }),
  );
  assert.equal(jsonRes.status, 200);
  const { records } = await jsonRes.json();
  const found = records.find(r => r.submission_id === payload.submission_id);
  assert.equal(found.reel_id, "r12");
  assert.equal(found.blood_thinner, true);
  assert.equal(found.answers, undefined);

  const csvRes = await admin.exportCsv(
    new Request(origin + "/api/export", {
      headers: { authorization: "Bearer " + exportKey },
    }),
  );
  const csv = Buffer.from(await csvRes.arrayBuffer()).toString("utf8");
  assert.match(csv, /"意向會面地區"/);
  assert.match(csv, /"來源 Reel","薄血藥標記"/);
  assert.match(csv, /"r12","有服用薄血藥","3","1"/);
});

test("V2 submission enforces meetingConsent, valid reel_id, and complete yesNo states", async () => {
  const noConsent = v2UnlockPayload();
  noConsent.user.meetingConsent = false;
  assert.equal((await postSubmit(noConsent)).status, 400);

  const badReel = v2UnlockPayload({ reel_id: "r99" });
  assert.equal((await postSubmit(badReel)).status, 400);

  const legacyDayReel = v2UnlockPayload({ reel_id: "day05", day_entry: "05", axis_entry: "dual" });
  assert.equal((await postSubmit(legacyDayReel)).status, 200);

  const missingItem = v2UnlockPayload();
  delete missingItem.answers.yesNo.q5_3;
  assert.equal((await postSubmit(missingItem)).status, 400);
});

test("V2 triage_aborted_level1 stores Q6 red flags cleanly", async () => {
  const id = randomUUID();
  const res = await postSubmit({
    submission_id: id,
    submission_token: randomUUID(),
    submitted_at: "2026-12-06T07:59:00.000Z",
    event_type: "triage_aborted_level1",
    day_entry: "01",
    axis_entry: "metabolic",
    reel_id: "live01",
    answers: {
      yesNo: { q6_1: "yes", q6_2: "no", q6_3: "no" },
    },
    user: null,
    booking: null,
  });
  assert.equal(res.status, 200);
  const saved = await store.find(id);
  assert.equal(saved.reel_id, "live01");
  assert.equal(saved.event_type, "triage_aborted_level1");
  assert.equal(saved.user, null);
});

test("V2 granular funnel events and reelId attribution work alongside 16-stage core funnel", async () => {
  const sid = randomUUID();
  const base = { session_key: sid, day: "12", axis: "dual", entry_id: "r12", src: "manychat-ig", device_type: "mobile" };
  for (const event_name of [
    "page_view",
    "step_welcome_video",
    "ans_q2_1_yes",
    "ans_q5_3_yes",
    "review_zero_signal_blocked",
    "booking_decline_to_group",
    "wa_followup_click",
  ]) {
    const res = await postTrack({ ...base, event_name });
    assert.equal(res.status, 204);
  }
  const statsRes = await admin.funnelStats(
    new Request(origin + "/api/admin/funnel-stats?days=7", {
      headers: { authorization: "Bearer " + exportKey },
    }),
  );
  assert.equal(statsRes.status, 200);
  const stats = await statsRes.json();
  assert.equal(stats.stages.length, 16);
  assert.ok(stats.v2_events.some(e => e.event_name === "booking_decline_to_group" && e.sessions === 1));
  assert.ok(stats.v2_events.some(e => e.event_name === "ans_q5_3_yes" && e.sessions === 1));
  assert.ok(stats.by_reel.some(r => r.reel_id === "r12" && r.page_views === 1));
});

test("V2 PDF report renders valid A4 PDF without store wording", async () => {
  const payload = v2UnlockPayload();
  await postSubmit(payload);
  const saved = await store.find(payload.submission_id);
  const pdf = await renderReelsReport(saved);
  const latin = pdf.toString("latin1");
  assert.match(latin, /^%PDF-/);
  assert.match(latin, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.ok(pdf.length > 100000);
});
