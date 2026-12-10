import { REEL_TO_AXIS } from "../reels-quiz/quiz-data.mjs";

const FUNNEL_STORAGE_KEY = "hd_reels_funnel_sid_v1";
const INACTIVITY_LIMIT_MS = 48 * 60 * 60 * 1000;
const FUNNEL_TAG = /^[a-zA-Z0-9_:-]{0,64}$/;
const funnelSources = new Set([
  "direct", "live", "facebook", "fb", "instagram", "ig", "whatsapp", "wa",
  "manychat", "manychat-facebook", "manychat-fb", "manychat-instagram", "manychat-ig",
]);

export function isFunnelSessionKey(value) {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{12,64}$/.test(value);
}

export function cleanFunnelEntry(value, day, axis) {
  if (typeof value !== "string" || !FUNNEL_TAG.test(value)) return "";
  const tag = value.toLowerCase();
  if (Object.hasOwn(REEL_TO_AXIS, tag)) return tag;
  return [`${day}:${axis}`, `reel:${day}`, `day${day}`, `day-${day}`].includes(tag) ? tag : "";
}

export function cleanFunnelSource(value) {
  if (typeof value !== "string" || !FUNNEL_TAG.test(value)) return "";
  const tag = value.toLowerCase();
  return funnelSources.has(tag) ? tag : "";
}

export const FUNNEL_EVENTS = Object.freeze({
  page_view: "01. 總入頁",
  welcome_play: "02. 開播 Welcome",
  welcome_video_done: "03. 播完 Welcome 影片",
  q1_enter: "04. 進入 Q1",
  q1_video_done: "05. 播完 Q1 影片",
  q1_submit: "06. 完成 Q1",
  q2_submit: "07. 完成 Q2",
  q3_submit: "08. 完成 Q3",
  q4_submit: "09. 完成 Q4",
  q5_submit: "10. 完成 Q5",
  q6_submit: "11. 完成 Q6",
  q7_submit: "12. 完成全部 7 題",
  step9_unlock_form: "13. 到達資料解鎖頁",
  step10_unlocked: "14. 成功解鎖報告",
  step12_booking: "15. 進入預約頁",
  step13_wa_click: "16. 點擊打開 WhatsApp",
});

const V2_STEP_PATTERN = /^step_(welcome|q[1-7]|review|safety_stop|no_need_exit|checkout|report1|offline_flow|booking|booking_done|post_whatsapp|report_anchor|group_exit)_(video|panel)$/;
const V2_ANS_PATTERN = /^ans_q[2-6]_[1-4]_(yes|no|unsure)$/;
const V2_EDIT_PATTERN = /^review_edit_q[1-7]$/;
const V2_REPLAY_PATTERN = /^replay_(welcome|q[1-7]|review|safety_stop|report1|offline_flow|booking)$/;
const V2_BOOKING_LOC_PATTERN = /^booking_loc_/;
const V2_SPEED_PATTERN = /^video_speed_(1|1\.25|1\.5)$/;

export const V2_FIXED_EVENTS = Object.freeze({
  review_zero_signal_blocked: "覆核頁：全冇防呆攔截",
  no_need_exit_enter: "進入日常保養群組分流頁",
  booking_date_select: "預約頁：選擇日期",
  booking_slot_select: "預約頁：選擇時段",
  booking_submit_intent: "預約頁：送出意向預約",
  booking_decline_to_group: "預約頁：暫未想預約轉入群組",
  wa_followup_click: "預約後：點擊未收到回覆跟進",
  report_anchor_view: "預約後：重溫唯讀報告存檔頁",
  group_wa_click: "群組頁：點擊加入 WhatsApp 群組",
  group_fb_click: "群組頁：點擊加入 Facebook 群組",
  video_mute: "影片：靜音",
  video_unmute: "影片：取消靜音",
});

export function isV2FunnelEvent(eventName) {
  if (typeof eventName !== "string" || eventName.length > 40) return false;
  return Object.hasOwn(V2_FIXED_EVENTS, eventName) ||
    V2_STEP_PATTERN.test(eventName) ||
    V2_ANS_PATTERN.test(eventName) ||
    V2_EDIT_PATTERN.test(eventName) ||
    V2_REPLAY_PATTERN.test(eventName) ||
    V2_BOOKING_LOC_PATTERN.test(eventName) ||
    V2_SPEED_PATTERN.test(eventName);
}

export function isValidFunnelEvent(eventName) {
  return typeof eventName === "string" && (Object.hasOwn(FUNNEL_EVENTS, eventName) || isV2FunnelEvent(eventName));
}

export function createFunnelTracker({ day, axis, params, devMode }, browser = window) {
  if (devMode) return () => {};

  const entry_id = cleanFunnelEntry(params.get("entry"), day, axis);
  const src = cleanFunnelSource(params.get("src"));
  const visitScope = `${day}:${axis}`;
  let sessionKey;
  const queued = new Set();

  function getSessionKey() {
    const seenAt = Date.now();
    let visits = {};
    try {
      const raw = browser.sessionStorage.getItem(FUNNEL_STORAGE_KEY);
      const decoded = isFunnelSessionKey(raw) ? { key: raw, seenAt } : JSON.parse(raw);
      if (decoded && typeof decoded === "object" && !Array.isArray(decoded)) {
        visits = isFunnelSessionKey(decoded.key) ? { [visitScope]: decoded } : decoded;
      }
    } catch {
      // A corrupted or inaccessible record can be treated as a new visit.
    }
    const saved = visits[visitScope];
    if (!sessionKey && isFunnelSessionKey(saved?.key) && Number.isFinite(saved.seenAt) &&
        saved.seenAt <= seenAt && seenAt - saved.seenAt <= INACTIVITY_LIMIT_MS) {
      sessionKey = saved.key;
    }
    sessionKey ??= browser.crypto?.randomUUID?.() ?? `${seenAt.toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    try {
      visits[visitScope] = { key: sessionKey, seenAt };
      browser.sessionStorage.setItem(FUNNEL_STORAGE_KEY, JSON.stringify(visits));
    } catch {
      // Keep the ID in memory if storage is unavailable.
    }
    return sessionKey;
  }

  return function trackFunnel(event_name) {
    if (!Object.hasOwn(FUNNEL_EVENTS, event_name) || queued.has(event_name)) return;
    try {
      if (browser.document?.body?.classList.contains("dev-mode")) return;
      const device_type = browser.innerWidth > 768 ? "desktop" : "mobile";
      const body = JSON.stringify({ session_key: getSessionKey(), event_name, day, axis, entry_id, src, device_type });
      try {
        if (browser.navigator.sendBeacon?.("/api/track", new browser.Blob([body], { type: "application/json" }))) {
          queued.add(event_name);
          return;
        }
      } catch {
        // Fall back to fetch if the browser rejects the beacon.
      }
      const request = browser.fetch("/api/track", {
        method: "POST", headers: { "content-type": "application/json" }, body,
        keepalive: true, credentials: "omit",
      });
      queued.add(event_name);
      request.then(response => {
        if (!response.ok) queued.delete(event_name);
      }, () => queued.delete(event_name));
    } catch {
      // The quiz remains usable if tracking is unavailable.
    }
  };
}
