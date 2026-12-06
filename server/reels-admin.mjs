import { createHash, timingSafeEqual } from "node:crypto";
import { DAY_TO_AXIS } from "../reels-quiz/quiz-data.mjs";
import { YES_NO_GROUPS, normalizeAnswerState } from "../reels-quiz/quiz-v2-data.mjs";
import { application } from "./runtime.mjs";

const mainOrigin = "https://health-decoder.com";
const axisKeys = ["metabolic", "mito", "gut", "dual"];
const answerKeys = ["q1", "q2", "q3", "q4", "q5", "q6", "q7"];
const funnelWindows = [1, 7, 14, 30, 90];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hkTimestamp = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "medium",
  timeZone: "Asia/Hong_Kong",
});
const csvHeaders = [
  "紀錄編號", "提交時間（香港）", "提交時間（UTC）", "事件", "稱呼", "WhatsApp 電話",
  "電郵地址", "年齡範圍", "性別", "身高（cm）", "體重（kg）", "同意接收推廣資訊",
  "來源 Day", "來源 Axis", "BMI", "BMI 分類", "BMI 提示", "優先方向",
  "糖脂代謝（%）", "體力與肌力（%）", "腸胃與發炎（%）", "用藥配合（%）",
  "第1題", "第2題", "第3題", "第4題", "第5題", "第6題", "第7題",
  "意向會面地區", "意向日期", "星期", "意向時段", "客戶版報告 PDF 下載連結",
  "來源 Reel", "薄血藥標記", "確認訊號數", "待核對數",
];
const privateHeaders = {
  "cache-control": "private, no-store, max-age=0",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow, noarchive",
  "referrer-policy": "no-referrer",
  vary: "Cookie, Authorization",
};

function reply(body, status, headers = {}) {
  return new Response(body, { status, headers: { ...privateHeaders, ...headers } });
}

function json(body, status, headers = {}) {
  return reply(JSON.stringify(body), status, {
    "content-type": "application/json; charset=utf-8",
    ...headers,
  });
}

function download(body, type, filename) {
  return reply(body, 200, {
    "content-type": type,
    "content-disposition": `attachment; filename="${filename}"`,
  });
}

function bearerMatches(header, secret) {
  const bearer = header?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!bearer || !secret) return false;
  const hash = (value) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(bearer), hash(secret));
}

function reportAvailable(record) {
  return record?.event_type !== "triage_aborted_level1" && Boolean(record?.user && record?.ratios && record?.bmi);
}

function reportLink(record, origin) {
  if (!reportAvailable(record)) return null;
  const url = new URL("/api/report-pdf", origin);
  url.searchParams.set("id", record.submission_id);
  return url.href;
}

function csvCell(value) {
  let text = String(value ?? "");
  // Spreadsheet apps may evaluate formulas in quoted CSV cells.
  if (/^[\t\r\n]|^[\s\p{Cf}]*[=+\-@＝＋－＠]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

function csvDownload(rows, filename) {
  const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
  return download(csv, "text/csv; charset=utf-8", filename);
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) return false;
  const timestamp = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(timestamp.getTime()) && timestamp.toISOString().slice(0, 10) === value;
}

async function exportFunnel(params, store) {
  const from = params.get("from") || null;
  const to = params.get("to") || null;
  const rawDay = params.get("day")?.trim().toLowerCase();
  const rawAxis = params.get("axis")?.trim().toLowerCase();
  const day = rawDay && rawDay !== "all" ? rawDay.padStart(2, "0") : null;
  const axis = rawAxis && rawAxis !== "all" ? rawAxis : null;
  if ((from && !validDate(from)) || (to && !validDate(to)) || (from && to && from > to) ||
      (day && !Object.hasOwn(DAY_TO_AXIS, day)) || (axis && !axisKeys.includes(axis))) {
    return json({ error: "請檢查日期範圍、Day 同 Axis。" }, 400);
  }

  const requestedDays = Number(params.get("days"));
  const days = from || to ? null : funnelWindows.includes(requestedDays) ? requestedDays : 7;
  const { stages, by_day_axis, v2_events = [], by_reel = [] } = await store.getFunnelStats({ days, from, to, dayCode: day, axisCode: axis });
  if (params.get("format") === "csv") {
    const filename = `reels-funnel-${days ? `${days}d` : "custom"}${day ? `-day${day}` : ""}${axis ? `-${axis}` : ""}.csv`;
    return csvDownload([
      ["事件代碼", "階段名稱", "不重複工作階段數", "佔入頁比例(%)", "較上一步留存(%)", "較上一步流失數"],
      ...stages.map(({ event_name, label, sessions, pct_of_landing, retention_from_prev, drop_from_prev }) =>
        [event_name, label, sessions, pct_of_landing, retention_from_prev, drop_from_prev]),
    ], filename);
  }
  return json({ ok: true, filters: { days, from, to, day: day ?? "all", axis: axis ?? "all" }, stages, by_day_axis, v2_events, by_reel }, 200);
}

function formatCsvAnswer(answers, key) {
  if (!answers) return "";
  if (answers.yesNo && Object.hasOwn(YES_NO_GROUPS, key)) {
    const group = YES_NO_GROUPS[key];
    const yesList = [];
    const unsureList = [];
    for (const item of group.items) {
      const state = normalizeAnswerState(answers.yesNo[item.id]);
      if (state === "yes") yesList.push(item.short || item.text);
      else if (state === "unsure") unsureList.push(item.short || item.text);
    }
    const parts = [];
    if (yesList.length) parts.push(`有：${yesList.join("、")}`);
    if (unsureList.length) parts.push(`唔清楚：${unsureList.join("、")}`);
    return parts.length ? parts.join("；") : "全部選擇「冇」";
  }
  const value = answers[key];
  return Array.isArray(value) ? value.join("；") : value;
}

function csvRow(record, origin) {
  const { user, bmi, ratios, answers, booking } = record;
  const date = new Date(record.submitted_at);
  const time = Number.isFinite(date.getTime()) ? hkTimestamp.format(date) : "";
  const district = booking?.loc || booking?.district || booking?.store;
  const hasBloodThinner = typeof record.blood_thinner === "boolean"
    ? record.blood_thinner
    : (answers?.yesNo
      ? normalizeAnswerState(answers.yesNo.q5_3) === "yes"
      : Array.isArray(answers?.q5) && answers.q5.some(v => String(v).includes("薄血藥")));
  return [
    record.submission_id, time, record.submitted_at, record.event_type,
    user?.name, user?.phone, user?.email, user?.ageRange, user?.gender,
    user?.heightCm, user?.weightKg,
    typeof user?.marketingConsent === "boolean" ? (user.marketingConsent ? "同意" : "未同意") : "",
    record.day_entry, record.axis_entry, bmi?.bmi, bmi?.status, bmi?.risk, record.top_axis,
    ...axisKeys.map((key) => ratios?.[key]),
    ...answerKeys.map((key) => formatCsvAnswer(answers, key)),
    district, booking?.date, booking?.weekday, booking?.timeSlot,
    reportLink(record, origin),
    record.reel_id || "",
    hasBloodThinner ? "有服用薄血藥" : "無",
    record.confirmed_count ?? "",
    record.unsure_count ?? "",
  ];
}

function recordSummary(record, origin) {
  const answers = record.answers;
  const hasBloodThinner = typeof record.blood_thinner === "boolean"
    ? record.blood_thinner
    : (answers?.yesNo
      ? normalizeAnswerState(answers.yesNo.q5_3) === "yes"
      : Array.isArray(answers?.q5) && answers.q5.some(v => String(v).includes("薄血藥")));
  return {
    submission_id: record.submission_id,
    submitted_at: record.submitted_at,
    event_type: record.event_type,
    name: record.user?.name ?? null,
    reel_id: record.reel_id || "",
    axis_entry: record.axis_entry || "",
    top_axis: record.top_axis || "",
    blood_thinner: hasBloodThinner,
    is_low_signal: Boolean(record.is_low_signal),
    confirmed_count: record.confirmed_count ?? null,
    unsure_count: record.unsure_count ?? null,
    booking: record.booking ?? null,
    report_url: reportLink(record, origin),
  };
}

export function createReelsAdmin({ getStore, getSession, exportKey, origin = mainOrigin }) {
  function secure(handler) {
    return async (request) => {
      if (request.method !== "GET") return json({ error: "不支援此操作" }, 405, { allow: "GET" });
      try {
        if (!bearerMatches(request.headers.get("authorization"), exportKey)) {
          const session = request.headers.has("cookie") ? await getSession(request.headers) : null;
          if (!session?.user) return json({ error: "請登入管理員帳戶" }, 401);
          if (session.user.role !== "admin") return json({ error: "你沒有管理員權限" }, 403);
        }
        return await handler(new URL(request.url), await getStore());
      } catch {
        return json({ error: "暫時未能讀取紀錄，請稍後再試。" }, 503);
      }
    };
  }

  return {
    funnelStats: secure(async (url, store) => exportFunnel(url.searchParams, store)),
    exportCsv: secure(async (url, store) => {
      const records = await store.list();
      if (url.searchParams.get("format") === "json") {
        return json({ records: records.map((record) => recordSummary(record, origin)) }, 200);
      }
      return csvDownload([csvHeaders, ...records.map((record) => csvRow(record, origin))], "health-decoder-reels.csv");
    }),
    reportPdf: secure(async (url, store) => {
      const id = url.searchParams.get("id") ?? "";
      if (!uuidPattern.test(id)) return json({ error: "紀錄編號格式有誤" }, 400);
      const record = await store.find(id.toLowerCase());
      if (!reportAvailable(record)) return json({ error: "未有可下載嘅問卷報告" }, 404);
      const { renderReelsReport } = await import("./reels-report-pdf.mjs");
      const pdf = await renderReelsReport(record);
      return download(pdf, "application/pdf", `health-decoder-report-${id.toLowerCase()}.pdf`);
    }),
  };
}

export async function sendReelsAdminResponse(req, res, handler, origin) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  }
  const request = new Request(new URL(req.url, origin), { headers, method: req.method });
  const response = await handler(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

export function serveProductionReelsAdmin(req, res, operation) {
  const origin = process.env.APP_ORIGIN || mainOrigin;
  const handlers = createReelsAdmin({
    origin,
    exportKey: process.env.ADMIN_EXPORT_KEY,
    getSession: (headers) => application().auth.api.getSession({ headers }),
    getStore: async () => (await import("./reels-store.mjs")).productionReelsStore(),
  });
  return sendReelsAdminResponse(req, res, handlers[operation], origin);
}
