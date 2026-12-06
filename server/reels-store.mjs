import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import pg from "pg";
import { FUNNEL_EVENTS, V2_FIXED_EVENTS, isV2FunnelEvent } from "../reels-quiz/funnel.mjs";
import {
  AGE_RANGES,
  AXES_META,
  DAY_TO_AXIS,
  GENDERS,
  QUESTIONS,
  REEL_TO_AXIS,
  STORES,
  buildBookingDates,
  computeBMI,
  evaluateAxes,
  hasRedFlags,
} from "../reels-quiz/quiz-data.mjs";
import {
  AXES_META as AXES_META_V2,
  Q7_GOAL as Q7_GOAL_V2,
  YES_NO_GROUPS,
  evaluateAxesV2,
  hasRedFlagsV2,
  normalizeAnswerState,
} from "../reels-quiz/quiz-v2-data.mjs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FUNNEL_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const breakdownColumns = {
  page_view: "page_views", q7_submit: "q7_completed", step10_unlocked: "unlocked", step13_wa_click: "wa_clicks",
};
const EVENT_RANK = { triage_aborted_level1: 0, quiz_unlocked: 1, booking_intent: 2 };

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS hd_reels_submissions (
    id uuid PRIMARY KEY,
    token_hash text NOT NULL,
    event_rank smallint NOT NULL CHECK (event_rank BETWEEN 0 AND 2),
    client_submitted_at timestamptz NOT NULL,
    payload_ciphertext text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT NOW()
  )`;

const FUNNEL_SCHEMA = `
  CREATE TABLE IF NOT EXISTS hd_reels_funnel_events (
    id BIGSERIAL PRIMARY KEY,
    session_key VARCHAR(64) NOT NULL,
    event_name VARCHAR(40) NOT NULL,
    day_code VARCHAR(8) NOT NULL DEFAULT '01',
    axis_code VARCHAR(16) NOT NULL DEFAULT 'metabolic',
    entry_id VARCHAR(64) NOT NULL DEFAULT '',
    src_tag VARCHAR(64) NOT NULL DEFAULT '',
    device_type VARCHAR(16) NOT NULL DEFAULT 'mobile',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_reels_funnel_session_event UNIQUE (session_key, event_name)
  )`;
const FUNNEL_INDEXES = [
  "CREATE INDEX IF NOT EXISTS idx_reels_funnel_created_at ON hd_reels_funnel_events (created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_reels_funnel_day_axis ON hd_reels_funnel_events (day_code, axis_code, event_name)",
];

const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const isUuid = value => typeof value === "string" && UUID.test(value);
const cleanText = value => typeof value === "string" ? value.trim() : "";

function inputError(status = 400) {
  return Object.assign(new Error("Invalid quiz submission"), { status });
}

function readAnswersV1(candidate, axis, triage) {
  const ids = triage ? ["q6"] : ["q1", ...Object.keys(QUESTIONS)];
  const answers = {};
  for (const id of ids) {
    const value = candidate[id];
    const options = id === "q1" ? AXES_META[axis].q1Opts : QUESTIONS[id].opts;
    if (id === "q1" || QUESTIONS[id].mode === "single") {
      if (!options.some(option => option.val === value)) throw inputError();
    } else {
      if (!Array.isArray(value) || !value.length || value.length > options.length || new Set(value).size !== value.length) {
        throw inputError();
      }
      const selected = value.map(answer => options.find(option => option.val === answer));
      if (selected.some(option => !option) || (value.length > 1 && selected.some(option => option.isNone))) {
        throw inputError();
      }
    }
    answers[id] = value;
  }
  if (hasRedFlags(answers) !== triage) throw inputError();
  return answers;
}

function readAnswersV2(candidate, axis, triage) {
  if (!object(candidate.yesNo)) throw inputError();
  const yesNo = {};
  const groups = triage ? [YES_NO_GROUPS.q6] : Object.values(YES_NO_GROUPS);
  for (const group of groups) {
    for (const item of group.items) {
      const norm = normalizeAnswerState(candidate.yesNo[item.id]);
      if (!norm) throw inputError();
      yesNo[item.id] = norm;
    }
  }
  const answers = { yesNo };
  if (!triage) {
    if (!AXES_META_V2[axis].q1Opts.some(option => option.val === candidate.q1)) throw inputError();
    if (!Q7_GOAL_V2.opts.some(option => option.val === candidate.q7)) throw inputError();
    answers.q1 = candidate.q1;
    answers.q7 = candidate.q7;
  }
  if (hasRedFlagsV2(answers) !== triage) throw inputError();
  return answers;
}

function readAnswers(candidate, axis, triage) {
  if (!object(candidate)) throw inputError();
  if (object(candidate.yesNo)) {
    return { isV2: true, answers: readAnswersV2(candidate, axis, triage) };
  }
  return { isV2: false, answers: readAnswersV1(candidate, axis, triage) };
}

function readUser(candidate, isV2) {
  if (!object(candidate)) throw inputError();
  const { ageRange, gender, marketingConsent, meetingConsent } = candidate;
  const name = cleanText(candidate.name);
  const phone = cleanText(candidate.phone);
  const email = cleanText(candidate.email);
  const numeric = value => typeof value === "number" ? String(value) : cleanText(value);
  const heightCm = numeric(candidate.heightCm);
  const weightKg = numeric(candidate.weightKg);
  if (!name || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name) ||
      !/^\d{8}$/.test(phone) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !AGE_RANGES.includes(ageRange) || !GENDERS.includes(gender) ||
      (marketingConsent !== undefined && typeof marketingConsent !== "boolean") ||
      (meetingConsent !== undefined && typeof meetingConsent !== "boolean") ||
      (isV2 && meetingConsent !== true) ||
      !/^\d+(\.\d+)?$/.test(heightCm) || !/^\d+(\.\d+)?$/.test(weightKg) ||
      heightCm.length > 12 || weightKg.length > 12) {
    throw inputError();
  }
  const normalized = { name, phone, email, ageRange, gender, heightCm, weightKg, marketingConsent: marketingConsent === true };
  if (typeof meetingConsent === "boolean") normalized.meetingConsent = meetingConsent;
  return normalized;
}

function eligibleDate(candidate, now) {
  return buildBookingDates(now).find(date => date.iso === candidate.date && date.slots.includes(candidate.timeSlot));
}

function readBooking(candidate, now) {
  const district = cleanText(candidate?.loc || candidate?.district || candidate?.store);
  if (!object(candidate) || !STORES.includes(district)) throw inputError();
  const available = eligibleDate(candidate, now);
  if (!available) throw inputError();
  return { store: district, date: available.iso, weekday: available.weekday, timeSlot: candidate.timeSlot };
}

const isValidReelId = value => Object.hasOwn(REEL_TO_AXIS, value) || /^day(0[1-9]|[12]\d|30)$/.test(value);

function normalize(payload, now) {
  if (!object(payload)) throw inputError();
  const { submission_id, submission_token, submitted_at, event_type, day_entry = "01", axis_entry, reel_id } = payload;
  const cleanReelId = typeof reel_id === "string" ? reel_id.trim().toLowerCase() : "";
  if (cleanReelId && !isValidReelId(cleanReelId)) throw inputError();
  if (!isUuid(submission_id) || !isUuid(submission_token) || submission_id.toLowerCase() === submission_token.toLowerCase() ||
      typeof submitted_at !== "string" || typeof event_type !== "string" || !Object.hasOwn(EVENT_RANK, event_type) ||
      typeof day_entry !== "string" || !Object.hasOwn(DAY_TO_AXIS, day_entry) ||
      typeof axis_entry !== "string" || !Object.hasOwn(AXES_META, axis_entry)) {
    throw inputError();
  }
  const timestamp = new Date(submitted_at);
  if (!Number.isFinite(timestamp.getTime()) || timestamp.toISOString() !== submitted_at ||
      timestamp.getTime() > now.getTime() + 5 * 60 * 1000) {
    throw inputError();
  }
  const triage = event_type === "triage_aborted_level1";
  const { isV2, answers } = readAnswers(payload.answers, axis_entry, triage);
  const user = triage ? null : readUser(payload.user, isV2);
  const bmi = triage ? null : computeBMI(user.heightCm, user.weightKg);
  if (!triage && !bmi) throw inputError();
  const report = triage ? null : (isV2 ? evaluateAxesV2(axis_entry, answers) : evaluateAxes(axis_entry, answers));
  const booking = event_type === "booking_intent" ? readBooking(payload.booking, timestamp) : null;
  const bloodThinner = triage
    ? false
    : (isV2
      ? normalizeAnswerState(answers.yesNo?.q5_3) === "yes"
      : Array.isArray(answers.q5) && answers.q5.some(v => String(v).includes("薄血藥")));
  return {
    submission_id: submission_id.toLowerCase(),
    submitted_at,
    event_type,
    user,
    day_entry,
    axis_entry,
    ...(cleanReelId ? { reel_id: cleanReelId } : {}),
    bmi,
    top_axis: report?.winnerId ?? null,
    ratios: report?.ratios ?? null,
    ...(report ? {
      is_low_signal: Boolean(report.isLowSignal),
      confirmed_count: report.confirmedCount ?? null,
      unsure_count: report.unsureCount ?? 0,
    } : {}),
    blood_thinner: bloodThinner,
    answers,
    booking,
  };
}

function schemaInitializer(pool, ...statements) {
  let schemaReady;
  async function apply() {
    for (const statement of statements) await pool.query(statement);
  }
  return function initialize() {
    schemaReady ??= apply().catch(error => {
      // Concurrent first requests from separate function instances may reach the catalog together.
      if (["23505", "42P07"].includes(error.code)) return apply();
      throw error;
    }).catch(error => {
      schemaReady = undefined;
      throw error;
    });
    return schemaReady;
  };
}

export function createReelsStore({ pool, encryptionKey, now = () => new Date() }) {
  const key = Buffer.from(encryptionKey ?? "", "base64");
  if (!pool || key.length !== 32) throw new Error("Reels storage configuration is incomplete");
  const initialize = schemaInitializer(pool, SCHEMA);
  const initializeFunnel = schemaInitializer(pool, FUNNEL_SCHEMA, ...FUNNEL_INDEXES);

  function seal(record) {
    const nonce = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, nonce);
    cipher.setAAD(Buffer.from(`hd_reels_submissions:${record.submission_id}`));
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(record), "utf8"), cipher.final()]);
    return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString("base64");
  }

  function unseal({ id, payload_ciphertext }) {
    const bytes = Buffer.from(payload_ciphertext, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
    decipher.setAAD(Buffer.from(`hd_reels_submissions:${id}`));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8"));
  }

  async function save(payload) {
    const receivedAt = now();
    const record = normalize(payload, receivedAt);
    const rank = EVENT_RANK[record.event_type];
    const isBooking = record.event_type === "booking_intent";
    const bookable = isBooking && Boolean(eligibleDate(record.booking, receivedAt));
    const tokenHash = createHash("sha256").update(payload.submission_token.toLowerCase()).digest("hex");
    const parameters = [record.submission_id, tokenHash, rank, record.submitted_at];
    await initialize();
    let result;
    if (!isBooking) {
      result = await pool.query(`
        INSERT INTO hd_reels_submissions AS saved (id, token_hash, event_rank, client_submitted_at, payload_ciphertext)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (id) DO UPDATE SET event_rank = excluded.event_rank,
          client_submitted_at = excluded.client_submitted_at,
          payload_ciphertext = excluded.payload_ciphertext, updated_at = NOW()
        WHERE saved.token_hash = excluded.token_hash
          AND (saved.event_rank < excluded.event_rank OR
            (saved.event_rank = 0 AND excluded.event_rank = 0 AND saved.client_submitted_at < excluded.client_submitted_at))
        RETURNING id`, [...parameters, seal(record)]);
    } else if (bookable) {
      const { rows: [unlocked] } = await pool.query(
        `SELECT id, payload_ciphertext FROM hd_reels_submissions
         WHERE id = $1 AND token_hash = $2 AND event_rank >= 1`,
        [record.submission_id, tokenHash],
      );
      if (unlocked) {
        const booked = {
          ...unseal(unlocked),
          event_type: record.event_type,
          submitted_at: record.submitted_at,
          booking: record.booking,
        };
        result = await pool.query(`
          UPDATE hd_reels_submissions
          SET event_rank = $3, client_submitted_at = $4, payload_ciphertext = $5, updated_at = NOW()
          WHERE id = $1 AND token_hash = $2 AND event_rank >= 1
            AND (event_rank < $3 OR client_submitted_at < $4)
          RETURNING id`, [...parameters, seal(booked)]);
      }
    }
    if (result?.rows.length) return;

    const { rows: [existing] } = await pool.query(
      `SELECT token_hash, event_rank, client_submitted_at >= $2 AS newer_or_same
       FROM hd_reels_submissions WHERE id = $1`, [record.submission_id, record.submitted_at],
    );
    if (existing && !timingSafeEqual(Buffer.from(existing.token_hash, "hex"), Buffer.from(tokenHash, "hex"))) {
      throw inputError(403);
    }
    if (!isBooking) return;
    if (!existing || existing.event_rank < 1) throw inputError(409);
    if (!bookable && !(existing.event_rank === rank && existing.newer_or_same)) throw inputError();
  }

  async function find(id) {
    if (!isUuid(id)) return null;
    await initialize();
    const { rows: [record] } = await pool.query(
      "SELECT id, payload_ciphertext FROM hd_reels_submissions WHERE id = $1", [id],
    );
    return record ? unseal(record) : null;
  }

  async function list() {
    await initialize();
    const { rows } = await pool.query("SELECT id, payload_ciphertext FROM hd_reels_submissions ORDER BY updated_at DESC, id");
    return rows.map(unseal);
  }

  async function recordFunnelEvent({ sessionKey, eventName, dayCode, axisCode, entryId, srcTag, deviceType }) {
    const storedSessionKey = FUNNEL_UUID.test(sessionKey)
      ? sessionKey.toLowerCase()
      : createHmac("sha256", key).update("hd_reels_funnel:").update(sessionKey).digest("hex");
    await initializeFunnel();
    await pool.query(`
      INSERT INTO hd_reels_funnel_events (session_key, event_name, day_code, axis_code, entry_id, src_tag, device_type)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (session_key, event_name) DO NOTHING`,
    [storedSessionKey, eventName, dayCode, axisCode, entryId, srcTag, deviceType]);
  }

  async function getFunnelStats({ days = 7, dayCode = null, axisCode = null, from = null, to = null } = {}) {
    await initializeFunnel();
    const { rows } = await pool.query(`
      SELECT day_code, axis_code, entry_id, event_name, COUNT(*) AS sessions
      FROM hd_reels_funnel_events
      WHERE ($1::int IS NULL OR created_at >= NOW() - ($1::int * INTERVAL '24 hours'))
        AND ($2::date IS NULL OR created_at >= ($2::date::timestamp AT TIME ZONE 'Asia/Hong_Kong'))
        AND ($3::date IS NULL OR created_at < (($3::date + 1)::timestamp AT TIME ZONE 'Asia/Hong_Kong'))
        AND ($4::text IS NULL OR day_code = $4)
        AND ($5::text IS NULL OR axis_code = $5)
      GROUP BY day_code, axis_code, entry_id, event_name
      ORDER BY day_code, axis_code`, [days, from, to, dayCode, axisCode]);
    const counts = new Map();
    const v2Counts = new Map();
    const breakdown = new Map();
    const reelBreakdown = new Map();
    for (const { day_code, axis_code, entry_id, event_name, sessions } of rows) {
      const count = Number(sessions);
      if (Object.hasOwn(FUNNEL_EVENTS, event_name)) {
        counts.set(event_name, (counts.get(event_name) ?? 0) + count);
        const key = `${day_code}:${axis_code}`;
        if (!breakdown.has(key)) {
          breakdown.set(key, { day_code, axis_code, page_views: 0, q7_completed: 0, unlocked: 0, wa_clicks: 0 });
        }
        if (Object.hasOwn(breakdownColumns, event_name)) {
          breakdown.get(key)[breakdownColumns[event_name]] += count;
        }
        if (entry_id && Object.hasOwn(REEL_TO_AXIS, entry_id)) {
          const rKey = `${entry_id}:${axis_code}`;
          if (!reelBreakdown.has(rKey)) {
            reelBreakdown.set(rKey, { reel_id: entry_id, axis_code, page_views: 0, q7_completed: 0, unlocked: 0, wa_clicks: 0 });
          }
          if (Object.hasOwn(breakdownColumns, event_name)) {
            reelBreakdown.get(rKey)[breakdownColumns[event_name]] += count;
          }
        }
      } else if (isV2FunnelEvent(event_name)) {
        v2Counts.set(event_name, (v2Counts.get(event_name) ?? 0) + count);
      }
    }

    const visits = counts.get("page_view") ?? 0;
    const percent = (count, total) => total ? Number((100 * count / total).toFixed(1)) : 0;
    let previous = null;
    const stages = Object.entries(FUNNEL_EVENTS).map(([event_name, label]) => {
      const sessions = counts.get(event_name) ?? 0;
      const stage = {
        event_name, label, sessions,
        pct_of_landing: percent(sessions, visits),
        retention_from_prev: previous === null ? 100 : percent(sessions, previous),
        drop_from_prev: previous === null ? 0 : Math.max(0, previous - sessions),
      };
      previous = sessions;
      return stage;
    });
    const v2_events = [...v2Counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([event_name, sessions]) => ({
        event_name,
        label: V2_FIXED_EVENTS[event_name] || event_name,
        sessions,
        pct_of_landing: percent(sessions, visits),
      }));
    return { stages, by_day_axis: [...breakdown.values()], v2_events, by_reel: [...reelBreakdown.values()] };
  }

  return { initialize, initializeFunnel, save, find, list, recordFunnelEvent, getFunnelStats };
}

let productionStore;
export function productionReelsStore() {
  if (!productionStore) {
    const { DATABASE_URL, DATA_ENCRYPTION_KEY } = process.env;
    if (!DATABASE_URL || !DATA_ENCRYPTION_KEY) throw new Error("Reels storage configuration is incomplete");
    const pool = new pg.Pool({
      connectionString: DATABASE_URL,
      max: 3,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 20000,
    });
    productionStore = createReelsStore({ pool, encryptionKey: DATA_ENCRYPTION_KEY });
  }
  return productionStore;
}
