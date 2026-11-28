const FUNNEL_STORAGE_KEY = "hd_reels_funnel_sid_v1";
const INACTIVITY_LIMIT_MS = 48 * 60 * 60 * 1000;
const FUNNEL_TAG = /^[a-zA-Z0-9_:-]{0,64}$/;
const funnelSources = new Set([
  "direct", "facebook", "fb", "instagram", "ig", "whatsapp", "wa",
  "manychat", "manychat-facebook", "manychat-fb", "manychat-instagram", "manychat-ig",
]);

export function isFunnelSessionKey(value) {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{12,64}$/.test(value);
}

export function cleanFunnelEntry(value, day, axis) {
  if (typeof value !== "string" || !FUNNEL_TAG.test(value)) return "";
  const tag = value.toLowerCase();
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
