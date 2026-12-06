import { REELS_REGISTRY, resolveEntry } from "./reels-registry.mjs";
import { cleanFunnelSource, isFunnelSessionKey, isValidFunnelEvent } from "./funnel.mjs";
import {
  AGE_RANGES, AXES_META, CLIP_TRIM_SECONDS, DISTRICTS, GENDERS, OFFLINE_STEPS,
  Q7_GOAL, YES_NO_GROUPS, buildBookingDates, computeBMI, evaluateAxesV2,
  hasRedFlagsV2, normalizeAnswerState,
} from "./quiz-v2-data.mjs";

const MEDIA_ROOT = "/reels-quiz/media/";
const V2_MEDIA_ROOT = "/reels-quiz/media/";
const V2_CUSTOM_CLIPS = new Set([
  "02a-q1-metabolic", "02b-q1-mito", "02c-q1-gut", "02d-q1-dual",
  "03-q2-metabolic", "04-q3-mito", "05-q4-gut", "06-q5-meds", "07-q6-safety",
]);
const STORAGE_TTL_MS = 48 * 60 * 60 * 1000;
const STEP_ORDER = ["welcome", "q1", "q2", "q3", "q4", "q5", "q6", "q7", "review", "checkout", "report1", "offline_flow", "booking", "booking_done", "post_whatsapp"];
const YES_NO_KEYS = ["q2", "q3", "q4", "q5", "q6"];
const REPORT_STEPS = new Set(["report1", "offline_flow", "booking", "booking_done", "post_whatsapp", "report_anchor", "group_exit"]);
const SAVED_STEPS = new Set([...STEP_ORDER, "safety_stop", "no_need_exit", "report_anchor", "group_exit"]);
const NO_VIDEO_STEPS = new Set(["checkout", "booking_done", "post_whatsapp", "no_need_exit", "report_anchor", "group_exit"]);
const TERMINAL_STEPS = new Set(["post_whatsapp", "report_anchor"]);
const LONG_VIDEO_STEPS = new Set(["safety_stop", "review", "report1", "offline_flow", "booking"]);

export function getCtaRevealThreshold(step, effectiveDur) {
  if (!Number.isFinite(effectiveDur) || effectiveDur <= 0) return Infinity;
  if (step === "q1" || step === "q7" || Boolean(YES_NO_GROUPS[step])) return Infinity;
  const nearEnd = Math.max(0.5, effectiveDur - 0.85);
  if (LONG_VIDEO_STEPS.has(step)) {
    return Math.min(nearEnd, Math.max(2, effectiveDur / 3));
  }
  return nearEnd;
}

// 統一由沉穩藍 → 湖水青 → 品牌青綠 → 翡翠綠單一健康漸變色系（絕無紅色警號感、唔再七彩亂跳）
const STEP_PALETTE = [
  {
    name: "ocean-1",
    accent: "#38BDF8",
    grad: "linear-gradient(90deg, #0369A1 0%, #38BDF8 100%)",
    cardBg: "rgba(8, 34, 54, 0.92)",
    cardBorder: "rgba(56, 189, 248, 0.80)",
    badgeBg: "rgba(14, 165, 233, 0.28)",
    badgeText: "#E0F2FE",
    yesBg: "rgba(14, 165, 233, 0.24)",
    yesText: "#F0F9FF",
    yesSolid: "#38BDF8",
    yesSolidText: "#082F49",
  },
  {
    name: "cyan-2",
    accent: "#22D3EE",
    grad: "linear-gradient(90deg, #0284C7 0%, #22D3EE 100%)",
    cardBg: "rgba(8, 42, 52, 0.92)",
    cardBorder: "rgba(34, 211, 238, 0.80)",
    badgeBg: "rgba(6, 182, 212, 0.28)",
    badgeText: "#CFFAFE",
    yesBg: "rgba(6, 182, 212, 0.24)",
    yesText: "#ECFEFF",
    yesSolid: "#22D3EE",
    yesSolidText: "#083344",
  },
  {
    name: "teal-3",
    accent: "#2DD4BF",
    grad: "linear-gradient(90deg, #0284C7 0%, #0D9488 55%, #2DD4BF 100%)",
    cardBg: "rgba(8, 44, 46, 0.92)",
    cardBorder: "rgba(45, 212, 191, 0.80)",
    badgeBg: "rgba(20, 184, 166, 0.28)",
    badgeText: "#CCFBF1",
    yesBg: "rgba(20, 184, 166, 0.24)",
    yesText: "#F0FDFA",
    yesSolid: "#14B8A6",
    yesSolidText: "#042F2E",
  },
  {
    name: "mint-4",
    accent: "#34D399",
    grad: "linear-gradient(90deg, #0284C7 0%, #0D9488 50%, #34D399 100%)",
    cardBg: "rgba(8, 44, 36, 0.92)",
    cardBorder: "rgba(52, 211, 153, 0.80)",
    badgeBg: "rgba(16, 185, 129, 0.28)",
    badgeText: "#D1FAE5",
    yesBg: "rgba(16, 185, 129, 0.24)",
    yesText: "#ECFDF5",
    yesSolid: "#34D399",
    yesSolidText: "#022C22",
  },
  {
    name: "emerald-5",
    accent: "#4ADE80",
    grad: "linear-gradient(90deg, #0284C7 0%, #0D9488 45%, #10B981 78%, #4ADE80 100%)",
    cardBg: "rgba(8, 46, 32, 0.92)",
    cardBorder: "rgba(74, 222, 128, 0.80)",
    badgeBg: "rgba(34, 197, 94, 0.26)",
    badgeText: "#DCFCE7",
    yesBg: "rgba(34, 197, 94, 0.22)",
    yesText: "#F0FDF4",
    yesSolid: "#4ADE80",
    yesSolidText: "#052E16",
  },
];

const TOTAL_QUIZ_ITEMS = 1 + YES_NO_KEYS.reduce((sum, k) => sum + YES_NO_GROUPS[k].items.length, 0) + 1; // 20 items (Q1 + 18 Yes/No + Q7)

export function getQuestionCode(step, ynIndex = 0) {
  if (step === "q1") return "Q1";
  if (YES_NO_GROUPS[step]) {
    const qNum = step.slice(1);
    return `Q${qNum}.${ynIndex + 1}`;
  }
  if (step === "q7") return "Q7";
  return "";
}

export function getStepVisualMeta(step, ynIndex = 0) {
  let itemIdx = 0;
  let paletteIdx = 0;
  let label = "開場";
  if (step === "welcome") {
    itemIdx = 0;
    paletteIdx = 0;
    label = "開場";
  } else if (step === "q1") {
    itemIdx = 0;
    paletteIdx = 0;
    label = `Q1 · 1/${TOTAL_QUIZ_ITEMS}`;
  } else if (YES_NO_GROUPS[step]) {
    let offset = 1;
    for (const k of YES_NO_KEYS) {
      if (k === step) break;
      offset += YES_NO_GROUPS[k].items.length;
    }
    itemIdx = offset + ynIndex;
    paletteIdx = Math.min(STEP_PALETTE.length - 1, Math.floor((itemIdx / TOTAL_QUIZ_ITEMS) * STEP_PALETTE.length));
    label = `${getQuestionCode(step, ynIndex)} · ${itemIdx + 1}/${TOTAL_QUIZ_ITEMS}`;
  } else if (step === "q7") {
    itemIdx = TOTAL_QUIZ_ITEMS - 1;
    paletteIdx = STEP_PALETTE.length - 1;
    label = `Q7 · ${TOTAL_QUIZ_ITEMS}/${TOTAL_QUIZ_ITEMS}`;
  } else if (step === "safety_stop") {
    itemIdx = 0;
    paletteIdx = 0;
    label = "安全提醒";
  } else if (step === "no_need_exit") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 2;
    label = "日常保養建議";
  } else if (step === "review") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 3;
    label = "覆核答案";
  } else if (step === "checkout") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 3;
    label = "解鎖報告";
  } else if (step === "report1") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 4;
    label = "✓ 已完成自測";
  } else if (step === "offline_flow") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 2;
    label = "預約進度 1/3";
  } else if (step === "booking") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 3;
    label = "預約進度 2/3";
  } else if (step === "booking_done") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 4;
    label = "預約進度 3/3";
  } else if (step === "post_whatsapp") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 3;
    label = "待 WhatsApp 確認";
  } else if (step === "report_anchor") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 4;
    label = "報告存檔頁";
  } else if (step === "group_exit") {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 2;
    label = "交流群組";
  } else {
    itemIdx = TOTAL_QUIZ_ITEMS;
    paletteIdx = 4;
    label = "✓ 已完成自測";
  }
  const palette = STEP_PALETTE[paletteIdx];
  const cardTone = ynIndex % 2 === 1 ? "light" : "dark";
  return { itemIdx, label, palette, cardTone };
}

const STEP_PROGRESS = {
  welcome: 6, q1: 16, q2: 28, q3: 42, q4: 56, q5: 68, q6: 78,
  safety_stop: 82, q7: 86, review: 92, no_need_exit: 100, checkout: 96,
  report1: 100, offline_flow: 34, booking: 68, booking_done: 90, post_whatsapp: 95, report_anchor: 100, group_exit: 100,
};

export function getEffectiveDuration(clipKey, rawDuration) {
  const trim = CLIP_TRIM_SECONDS[clipKey];
  if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
    return Number.isFinite(trim) ? trim : 0;
  }
  return Number.isFinite(trim) ? Math.min(rawDuration, trim) : rawDuration;
}

export function createMockTracker() {
  const seen = new Set();
  const logs = [];
  return {
    track(event, meta = {}) {
      if (seen.has(event)) return;
      seen.add(event);
      logs.push({ ts: new Date().toISOString(), type: "funnel", event, ...meta });
    },
    recordSubmission(eventType, payload) {
      logs.push({ ts: new Date().toISOString(), type: "mock_submit", eventType, payload });
    },
    getLogs() {
      return logs.slice();
    },
  };
}

function escapeHtml(value) {
  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, char => escapes[char]);
}

function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());
}

function normalizePhone8Digits(v) {
  const digits = String(v || "").replace(/[\s\-+()]/g, "");
  if (/^852\d{8}$/.test(digits)) return digits.slice(3);
  return digits;
}

function isValidPhone(v) {
  return /^\d{8}$/.test(normalizePhone8Digits(v));
}

export function initQuizV2(win = window) {
  const doc = win.document;
  const params = new URLSearchParams(win.location.search);
  const entry = resolveEntry(params);
  const devMode = params.get("dev") === "1";
  const storageKey = `hd_reels_v2_proto:${entry.reelId}:${entry.axis}${devMode ? ":dev" : ""}`;
  const tracker = createMockTracker();

  const firstDate = buildBookingDates()[0];
  const emptyUser = {
    name: "", phone: "", email: "", ageRange: "", gender: "",
    heightCm: "", weightKg: "", marketingConsent: false, meetingConsent: false,
  };
  const makeUuid = () => win.crypto?.randomUUID?.() || "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
  const state = {
    submissionId: makeUuid(),
    submissionToken: makeUuid(),
    reelId: entry.reelId,
    day: entry.day,
    axis: entry.axis,
    entryTitle: entry.title,
    hookHint: entry.hookHint,
    sourceType: entry.sourceType,
    step: "welcome",
    phase: "video",
    ynIndex: 0,
    editingFromReview: false,
    paidLocked: false,
    bookingSent: false,
    currentClipKey: "",
    localVideos: {},
    answers: { q1: "", yesNo: {}, q7: "" },
    user: { ...emptyUser },
    booking: {
      loc: DISTRICTS[0],
      date: firstDate.iso,
      weekday: firstDate.weekday,
      dateLabel: firstDate.label,
      time: firstDate.slots[0],
    },
    unmuted: true,
    rate: 1,
  };

  if (devMode) doc.body.classList.add("dev-mode");

  const videoEl = doc.getElementById("duncanVideo");
  const videoLayerEl = doc.getElementById("videoLayer");
  const videoControlsEl = doc.getElementById("videoControls");
  const glassPanelEl = doc.getElementById("glassPanel");
  const startPlayBtn = doc.getElementById("startPlayBtn");
  const skipVideoBtn = doc.getElementById("skipVideoBtn");
  const muteVideoBtn = doc.getElementById("muteVideoBtn");
  const speedVideoBtn = doc.getElementById("speedVideoBtn");
  const videoStatus = doc.getElementById("videoStatus");
  const stageEl = doc.querySelector(".stage-916");
  const progFill = doc.getElementById("progFill");
  const progTrack = doc.getElementById("progTrack");
  const progLabel = doc.getElementById("progLabel");
  const reelJumpSel = doc.getElementById("reelJumpSel");
  const axisJumpSel = doc.getElementById("axisJumpSel");
  const quickJumpSel = doc.getElementById("quickJumpSel");
  const mockLogDrawer = doc.getElementById("mockLogDrawer");
  const mockLogBody = doc.getElementById("mockLogBody");

  if (reelJumpSel) {
    reelJumpSel.innerHTML = REELS_REGISTRY.map(
      r => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.id)} · ${escapeHtml(r.category)}</option>`,
    ).join("");
    reelJumpSel.value = state.reelId;
  }
  if (axisJumpSel) axisJumpSel.value = state.axis;

  let videoEndedHandled = false;
  let autoAdvanceTimer = null;

  function clearTimers() {
    if (autoAdvanceTimer) {
      win.clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }
  }

  function refreshMockLog() {
    if (!mockLogBody || mockLogDrawer?.hidden) return;
    const items = tracker.getLogs().slice().reverse();
    mockLogBody.innerHTML = items.length
      ? items.map(it => `<div class="mock-log-item">${escapeHtml(JSON.stringify(it))}</div>`).join("")
      : `<div class="mock-log-item">尚無事件紀錄</div>`;
  }

  const funnelSrc = cleanFunnelSource(params.get("src"));
  const funnelSent = new Set();
  let funnelSessionKey;

  function getFunnelSessionKey() {
    if (funnelSessionKey && isFunnelSessionKey(funnelSessionKey)) return funnelSessionKey;
    const seenAt = Date.now();
    const visitScope = `${state.reelId}:${state.axis}`;
    let visits = {};
    try {
      const raw = win.sessionStorage?.getItem("hd_reels_funnel_sid_v1");
      const decoded = raw ? JSON.parse(raw) : null;
      if (decoded && typeof decoded === "object" && !Array.isArray(decoded)) visits = decoded;
    } catch {
      // Ignore storage errors.
    }
    const saved = visits[visitScope];
    if (isFunnelSessionKey(saved?.key) && Number.isFinite(saved.seenAt) && seenAt - saved.seenAt <= STORAGE_TTL_MS) {
      funnelSessionKey = saved.key;
    } else {
      funnelSessionKey = win.crypto?.randomUUID?.() || `${seenAt.toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
    }
    try {
      visits[visitScope] = { key: funnelSessionKey, seenAt };
      win.sessionStorage?.setItem("hd_reels_funnel_sid_v1", JSON.stringify(visits));
    } catch {
      // Ignore storage errors.
    }
    return funnelSessionKey;
  }

  function sendBackendTrack(event) {
    if (devMode || !isValidFunnelEvent(event) || funnelSent.has(event)) return;
    if (typeof win.fetch !== "function" && typeof win.navigator?.sendBeacon !== "function") return;
    try {
      const device_type = win.innerWidth > 768 ? "desktop" : "mobile";
      const body = JSON.stringify({
        session_key: getFunnelSessionKey(),
        event_name: event,
        day: state.day,
        axis: state.axis,
        entry_id: state.reelId,
        src: funnelSrc,
        device_type,
      });
      if (typeof win.navigator?.sendBeacon === "function" && typeof win.Blob === "function") {
        if (win.navigator.sendBeacon("/api/track", new win.Blob([body], { type: "application/json" }))) {
          funnelSent.add(event);
          return;
        }
      }
      if (typeof win.fetch === "function") {
        funnelSent.add(event);
        win.fetch("/api/track", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
          keepalive: true,
          credentials: "omit",
        }).then(res => { if (!res?.ok) funnelSent.delete(event); }, () => funnelSent.delete(event));
      }
    } catch {
      // Tracking never blocks quiz UX.
    }
  }

  function track(event, extra = {}) {
    tracker.track(event, { reelId: state.reelId, axis: state.axis, step: state.step, ...extra });
    sendBackendTrack(event);
    refreshMockLog();
  }

  function buildSubmitPayload(eventType) {
    const isTriage = eventType === "triage_aborted_level1";
    const answers = isTriage
      ? {
        yesNo: {
          q6_1: normalizeAnswerState(state.answers.yesNo.q6_1) || "no",
          q6_2: normalizeAnswerState(state.answers.yesNo.q6_2) || "no",
          q6_3: normalizeAnswerState(state.answers.yesNo.q6_3) || "no",
        },
      }
      : {
        q1: state.answers.q1,
        yesNo: { ...state.answers.yesNo },
        q7: state.answers.q7,
      };
    return {
      submission_id: state.submissionId,
      submission_token: state.submissionToken,
      submitted_at: new Date().toISOString(),
      event_type: eventType,
      day_entry: state.day,
      axis_entry: state.axis,
      reel_id: state.reelId,
      answers,
      user: isTriage ? null : {
        ...state.user,
        name: state.user.name.trim(),
        phone: normalizePhone8Digits(state.user.phone),
        email: state.user.email.trim(),
      },
      booking: eventType === "booking_intent" ? {
        store: state.booking.loc,
        loc: state.booking.loc,
        date: state.booking.date,
        weekday: state.booking.weekday,
        timeSlot: state.booking.time,
      } : null,
    };
  }

  async function postSubmit(eventType) {
    const payload = buildSubmitPayload(eventType);
    tracker.recordSubmission(eventType, payload);
    if (devMode || typeof win.fetch !== "function") return { ok: true };
    const response = await win.fetch("/api/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: eventType === "triage_aborted_level1",
      credentials: "omit",
    });
    if (!response.ok) {
      let msg = "暫時儲存唔到，請稍後再試。";
      try {
        const data = await response.json();
        if (data?.error) msg = data.error;
      } catch {
        // Fallback to default message.
      }
      return { ok: false, error: msg };
    }
    return { ok: true };
  }

  function saveTabState() {
    try {
      win.sessionStorage?.setItem(storageKey, JSON.stringify({
        ts: Date.now(),
        submissionId: state.submissionId,
        submissionToken: state.submissionToken,
        step: state.step,
        phase: state.phase,
        ynIndex: state.ynIndex,
        editingFromReview: state.editingFromReview,
        axis: state.axis,
        answers: state.answers,
        user: state.user,
        booking: state.booking,
        paidLocked: state.paidLocked,
        bookingSent: state.bookingSent,
        unmuted: state.unmuted,
        rate: state.rate,
      }));
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }

  function restoreTabState() {
    try {
      const raw = win.sessionStorage?.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || Date.now() - saved.ts > STORAGE_TTL_MS) {
        win.sessionStorage.removeItem(storageKey);
        return;
      }
      if (saved.submissionId) state.submissionId = saved.submissionId;
      if (saved.submissionToken) state.submissionToken = saved.submissionToken;
      if (saved.answers) {
        state.answers = {
          q1: saved.answers.q1 || "",
          yesNo: { ...(saved.answers.yesNo || {}) },
          q7: saved.answers.q7 || "",
        };
      }
      if (saved.user) state.user = { ...emptyUser, ...saved.user };
      if (saved.booking) state.booking = { ...state.booking, ...saved.booking };
      state.paidLocked = saved.paidLocked === true;
      state.bookingSent = saved.bookingSent === true;
      state.unmuted = saved.unmuted !== false;
      state.rate = [1, 1.5, 2, 0.8].includes(saved.rate) ? saved.rate : 1;
      if (SAVED_STEPS.has(saved.step)) {
        state.step = saved.step;
        state.phase = saved.phase === "panel" ? "panel" : "video";
        state.ynIndex = Number.isInteger(saved.ynIndex) && saved.ynIndex >= 0 ? saved.ynIndex : 0;
        state.editingFromReview = saved.editingFromReview === true;
      }
      if (REPORT_STEPS.has(state.step) && !state.paidLocked) {
        state.step = "checkout";
        state.phase = "panel";
      }
      if (hasRedFlagsV2(state.answers) && (REPORT_STEPS.has(state.step) || ["q7", "review", "checkout"].includes(state.step))) {
        state.step = "safety_stop";
        state.phase = "panel";
        state.paidLocked = false;
      }
      if (state.bookingSent && !TERMINAL_STEPS.has(state.step)) {
        state.step = "post_whatsapp";
        state.phase = "panel";
      }
      if (
        evaluateAxesV2(state.axis, state.answers).isLowSignal
        && (state.step === "checkout" || REPORT_STEPS.has(state.step))
      ) {
        state.step = "review";
        state.phase = "panel";
        state.paidLocked = false;
        state.bookingSent = false;
      }
    } catch {
      // Corrupted state is ignored safely.
    }
  }

  function getStepClipKey(s) {
    if (s === "welcome") return "01-welcome";
    if (s === "q1") return (AXES_META[state.axis] || AXES_META.metabolic).clip;
    if (YES_NO_GROUPS[s]) return YES_NO_GROUPS[s].clip;
    if (s === "safety_stop") return "08-safety-stop";
    if (s === "q7") return Q7_GOAL.clip;
    if (s === "review" || s === "checkout") return "10-review";
    if (s === "report1") return "11-report";
    if (s === "offline_flow") return "12-offline-flow";
    if (["booking", "booking_done", "post_whatsapp"].includes(s)) return "13-booking";
    return "01-welcome";
  }

  function getVideoCtaLabel(s) {
    if (s === "welcome") return "開始進行自測 →";
    if (s === "q1") return "開始答問題 1 →";
    if (YES_NO_GROUPS[s]) return `開始逐句確認（${YES_NO_GROUPS[s].items.length} 句）→`;
    if (s === "safety_stop") return "查看安全提醒 →";
    if (s === "q7") return "選擇首要目標 →";
    if (s === "review") return "覆核我的答案 →";
    if (s === "report1") return "查看 4 軸報告 →";
    if (s === "offline_flow") return "查看 6 步見面流程 →";
    if (s === "booking") return "揀選會面地區及時段 →";
    return "繼續下一步 →";
  }

  function isAutoRevealStep(step) {
    return step === "q1" || step === "q7" || Boolean(YES_NO_GROUPS[step]);
  }

  function revealVideoCta(force = false) {
    if (state.phase !== "video" || !skipVideoBtn) return;
    // Q1–Q7 播完會自動彈出作答卡，正常播片尾段唔再閃出「開始答題」掣，避免底部按鈕跳行同重疊
    if (!force && isAutoRevealStep(state.step)) return;
    skipVideoBtn.classList.remove("delayed-hide");
  }

  function resetVideoCtaGuard() {
    videoEndedHandled = false;
    if (skipVideoBtn) {
      skipVideoBtn.textContent = getVideoCtaLabel(state.step);
      skipVideoBtn.classList.add("delayed-hide");
    }
  }

  function videoReachedEnd() {
    if (videoEndedHandled || state.phase !== "video") return;
    videoEndedHandled = true;
    revealVideoCta();
    if (state.step === "welcome") track("welcome_video_done");
    if (state.step === "q1") track("q1_video_done");
    // Q1–Q7：播完該段講解後，不模糊影片、不需額外點擊，自動喺清晰畫面下方浮出作答浮層
    if (state.step === "q1" || state.step === "q7" || YES_NO_GROUPS[state.step]) {
      enterPanelPhase();
    }
  }

  function syncMuteUI() {
    if (videoEl) videoEl.muted = !state.unmuted;
    if (muteVideoBtn) muteVideoBtn.textContent = state.unmuted ? "🔊 有聲" : "🔇 靜音";
  }

  function syncSpeedUI() {
    if (videoEl) {
      videoEl.defaultPlaybackRate = state.rate;
      videoEl.playbackRate = state.rate;
    }
    const labels = { 1: "語速：正常", 1.5: "語速：1.5x", 2: "語速：2x", 0.8: "語速：慢速" };
    if (speedVideoBtn) speedVideoBtn.textContent = labels[state.rate] || "語速：正常";
  }

  function playBlurredBackgroundLoop() {
    if (!videoEl) return;
    videoEl.muted = true;
    videoEl.loop = true;
    videoEl.play?.()?.catch?.(() => {});
  }

  function loadClipFile(clipKey, autoPlay) {
    if (!videoEl) return;
    if (state.currentClipKey !== clipKey) {
      state.currentClipKey = clipKey;
      const baseRoot = V2_CUSTOM_CLIPS.has(clipKey) ? V2_MEDIA_ROOT : MEDIA_ROOT;
      videoEl.src = state.localVideos[clipKey + ".mp4"] || baseRoot + clipKey + ".mp4";
      videoEl.load?.();
    }
    if (autoPlay) {
      videoEl.loop = false;
      videoEl.currentTime = 0;
      syncMuteUI();
      syncSpeedUI();
      if (videoStatus) videoStatus.hidden = true;
      videoLayerEl?.classList.remove("video-unavailable");
      const playPromise = videoEl.play?.();
      if (playPromise?.catch) {
        playPromise.catch(() => {
          startPlayBtn?.classList.remove("hide");
        });
      }
      startPlayBtn?.classList.add("hide");
    }
  }

  function updateProgress() {
    let pct = STEP_PROGRESS[state.step] || 6;
    const visual = getStepVisualMeta(state.step, state.ynIndex);
    if (YES_NO_GROUPS[state.step] && state.phase === "panel") {
      const group = YES_NO_GROUPS[state.step];
      const base = STEP_PROGRESS[state.step] - 8;
      pct = Math.round(base + ((state.ynIndex + 1) / group.items.length) * 8);
    }
    if (progFill) progFill.style.width = `${Math.min(100, Math.max(4, pct))}%`;
    progTrack?.setAttribute("aria-valuenow", String(pct));
    if (progLabel) progLabel.textContent = visual.label;
    if (stageEl) {
      const p = visual.palette;
      stageEl.dataset.stepColor = p.name;
      stageEl.dataset.cardTone = visual.cardTone;
      stageEl.style.setProperty("--step-accent", p.accent);
      stageEl.style.setProperty("--step-grad", p.grad);
      stageEl.style.setProperty("--step-card-bg", p.cardBg);
      stageEl.style.setProperty("--step-card-border", p.cardBorder);
      stageEl.style.setProperty("--step-badge-bg", p.badgeBg);
      stageEl.style.setProperty("--step-badge-text", p.badgeText);
      stageEl.style.setProperty("--step-yes-bg", p.yesBg);
      stageEl.style.setProperty("--step-yes-text", p.yesText);
      stageEl.style.setProperty("--step-yes-solid", p.yesSolid);
      stageEl.style.setProperty("--step-yes-solid-text", p.yesSolidText);
    }
  }

  function applyPhaseUI() {
    const isVideo = state.phase === "video";
    const isDockYesNo = !isVideo && Boolean(YES_NO_GROUPS[state.step]);
    const isSheetSingle = !isVideo && (state.step === "q1" || state.step === "q7");
    const isOverlayOnClearVideo = isDockYesNo || isSheetSingle;
    videoLayerEl?.classList.toggle("blurred", !isVideo && !isOverlayOnClearVideo);
    videoLayerEl?.classList.toggle("dock-framing", isOverlayOnClearVideo);
    videoControlsEl?.classList.toggle("hidden-phase", !isVideo);
    glassPanelEl?.classList.toggle("hidden-phase", isVideo);
    glassPanelEl?.classList.toggle("dock-mode", isDockYesNo);
    glassPanelEl?.classList.toggle("sheet-mode", isSheetSingle);
    if (videoControlsEl) videoControlsEl.inert = !isVideo;
    if (glassPanelEl) glassPanelEl.inert = isVideo;
    if (quickJumpSel && quickJumpSel.value !== state.step) quickJumpSel.value = state.step;
    updateProgress();
  }

  function renderPanel() {
    const badge = doc.getElementById("stepBadge");
    const title = doc.getElementById("panelTitle");
    const body = doc.getElementById("panelBody");
    const footer = doc.getElementById("panelFooter");
    const s = state.step;

    // Q1：入口主軸大字單選
    if (s === "q1") {
      const meta = AXES_META[state.axis] || AXES_META.metabolic;
      badge.textContent = `Q1 · ${meta.name}`;
      title.textContent = meta.q1Title;
      body.innerHTML = `
        <div class="opt-stack">
          ${meta.q1Opts.map((opt, idx) => `
            <button type="button" class="opt-btn ${state.answers.q1 === opt.val ? "selected" : ""} ${opt.isNone ? "muted-opt" : ""}" data-click="selectQ1" data-arg1="${idx}">
              <span>${escapeHtml(opt.label)}</span>
              <span>${state.answers.q1 === opt.val ? "✓" : "→"}</span>
            </button>
          `).join("")}
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重溫 Duncan 講解影片</button>
      `;
      return;
    }

    // Q2–Q6：銀髮極簡單卡「有／冇／唔清楚」（逐句必答、零滾動、清晰影片疊加）
    if (YES_NO_GROUPS[s]) {
      const group = YES_NO_GROUPS[s];
      const idx = Math.min(Math.max(0, state.ynIndex), group.items.length - 1);
      state.ynIndex = idx;
      const item = group.items[idx];
      const curAns = normalizeAnswerState(state.answers.yesNo[item.id]);
      const qCode = getQuestionCode(s, idx);
      const groupLabel = group.badge.includes("·") ? group.badge.split("·")[1].trim() : group.groupTitle;
      badge.textContent = `${qCode} · ${groupLabel}`;
      title.textContent = group.groupTitle;
      body.innerHTML = `
        <div class="yn-stage">
          <div class="yn-progress">
            <span class="yn-counter">本組第 ${idx + 1} / ${group.items.length} 項</span>
            <span class="yn-any-hint">中任何一項即揀「有」</span>
            <div class="yn-dots" aria-hidden="true">
              ${group.items.map((_, i) => `<span class="yn-dot ${i < idx ? "done" : i === idx ? "current" : ""}"></span>`).join("")}
            </div>
          </div>
          <div class="yn-card yn-tone-${idx % 2 === 1 ? "light" : "dark"}" data-qcode="${escapeHtml(qCode)}">
            <span class="yn-code-pill">${escapeHtml(qCode)}</span>
            <p class="yn-question">${escapeHtml(item.text)}</p>
          </div>
          <div class="yn-actions">
            <button type="button" class="yn-btn yn-btn-yes ${curAns === "yes" ? "picked" : ""}" data-click="answerYesNo" data-arg1="${item.id}" data-arg2="yes">
              <span>✓ 有</span>
              <small>我有呢個情況</small>
            </button>
            <button type="button" class="yn-btn yn-btn-no ${curAns === "no" ? "picked" : ""}" data-click="answerYesNo" data-arg1="${item.id}" data-arg2="no">
              <span>✕ 冇</span>
              <small>暫時無呢個情況</small>
            </button>
          </div>
          <button type="button" class="yn-btn-unsure ${curAns === "unsure" ? "picked" : ""}" data-click="answerYesNo" data-arg1="${item.id}" data-arg2="unsure">
            <span>？ 唔清楚／未驗過</span>
          </button>
        </div>
      `;
      footer.innerHTML = idx > 0
        ? `
          <div class="footer-row-2">
            <button type="button" class="btn-secondary" data-click="prevYesNoItem">← 改返上一句</button>
            <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重播講解</button>
          </div>
        `
        : `
          <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重播這段講解</button>
        `;
      return;
    }

    // 紅旗安全攔截
    if (s === "safety_stop") {
      badge.textContent = "⚠️ 優先安全提醒";
      title.textContent = "建議先由醫生檢查確認安全";
      body.innerHTML = `
        <div class="warn-box">
          你剛才確認了近三個月內出現過需要即時醫療跟進嘅突發或惡化不適。<br/><br/>
          為保障你嘅安全，呢類情況<strong>應先由家庭醫生或急症／專科作醫學檢查</strong>，暫不適合直接進行一般健康管理自測或預約。
        </div>
        <div class="info-box">
          如果你係唔小心撳錯上一頁嘅「有」，可以按下方按鈕返回重新確認問題 6。
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-secondary" data-click="goStep" data-arg1="q6" data-arg2="panel">← 返回重新確認問題 6</button>
        <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重溫安全提醒影片</button>
      `;
      return;
    }

    // Q7：見面首要目標單選
    if (s === "q7") {
      badge.textContent = Q7_GOAL.badge;
      title.textContent = Q7_GOAL.title;
      body.innerHTML = `
        <div class="opt-stack">
          ${Q7_GOAL.opts.map((opt, idx) => `
            <button type="button" class="opt-btn ${state.answers.q7 === opt.val ? "selected" : ""}" data-click="selectQ7" data-arg1="${idx}">
              <span>${escapeHtml(opt.label)}</span>
              <span>${state.answers.q7 === opt.val ? "✓" : "→"}</span>
            </button>
          `).join("")}
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重溫 Duncan 講解影片</button>
      `;
      return;
    }

    // 覆核確認頁（強化自我確認）
    if (s === "review") {
      const evalRes = evaluateAxesV2(state.axis, state.answers);
      badge.textContent = "覆核確認";
      title.textContent = "確認你剛才填寫嘅身體訊號";
      const rows = [
        { step: "q1", label: "Q1 · 最想搞清楚", yesChips: [state.answers.q1 || "未選擇"], unsureChips: [] },
        ...["q2", "q3", "q4", "q5"].map(k => ({
          step: k,
          label: YES_NO_GROUPS[k].badge,
          yesChips: evalRes.confirmedByGroup[k].map(it => it.short),
          unsureChips: (evalRes.unsureByGroup[k] || []).map(it => `？${it.short}`),
        })),
        { step: "q7", label: "Q7 · 見面首要目標", yesChips: [state.answers.q7 || "未選擇"], unsureChips: [] },
      ];
      const unsureSummary = evalRes.unsureCount > 0
        ? `，另外有 <strong>${evalRes.unsureCount} 項</strong>「唔清楚／待核對」`
        : "";
      const bannerHtml = evalRes.isLowSignal
        ? `
          <div class="warn-box">
            ⚠️ <strong>你剛才全部項目都揀咗「冇」或「唔清楚」，未有確認任何一項身體訊號。</strong><br/>
            如果你係唔小心撳錯或撳太快，請按下方各組返回修改；如果全部情況都真係無出現，現階段暫時未有需要做深度分析報告或線下預約。
          </div>
        `
        : `
          <div class="confirmed-banner">
            你剛才親手確認了 <strong>${evalRes.confirmedCount} 項</strong> 身體訊號${unsureSummary}。<br/>
            按以下任何一組都可以返回微調，確認無誤就可以解鎖分析報告。
          </div>
        `;
      body.innerHTML = `
        ${bannerHtml}
        <div class="review-list">
          ${rows.map(r => `
            <button type="button" class="review-row" data-click="editFromReview" data-arg1="${r.step}">
              <div class="review-row-head">${escapeHtml(r.label)} <span>修改 →</span></div>
              <div class="chip-wrap">
                ${r.yesChips.map(c => `<span class="ans-chip">${escapeHtml(c)}</span>`).join("")}
                ${r.unsureChips.map(c => `<span class="ans-chip unsure-chip">${escapeHtml(c)}</span>`).join("")}
                ${!r.yesChips.length && !r.unsureChips.length ? `<span class="ans-chip none-chip">呢組全選「冇」</span>` : ""}
              </div>
            </button>
          `).join("")}
        </div>
      `;
      footer.innerHTML = evalRes.isLowSignal
        ? `
          <button type="button" class="btn-primary" data-click="editFromReview" data-arg1="q2">← 返回重新核對問卷</button>
          <button type="button" class="btn-secondary" data-click="goStep" data-arg1="no_need_exit" data-arg2="panel">我確認全部都無／暫時未有需要 →</button>
        `
        : `
          <button type="button" class="btn-primary" data-click="goStep" data-arg1="checkout" data-arg2="panel">確認無誤，前往解鎖 4 軸報告 →</button>
          <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重溫影片</button>
        `;
      return;
    }

    // 防呆分流頁：0 項確認訊號且客人堅持全部都無／唔清楚 → 導向免費交流群組，不發報告及預約
    if (s === "no_need_exit") {
      badge.textContent = "日常保養建議";
      title.textContent = "你現階段暫時未有需要線下評估";
      body.innerHTML = `
        <div class="info-box">
          由於你剛才未有確認任何明顯嘅身體負荷訊號，現階段屬於日常保養與預防階段，<strong>暫時未有需要製作個人風險報告或預約一對一線下見面</strong>。<br/><br/>
          歡迎先加入我哋嘅免費健康交流群組，平時睇下實用健康貼士同直播分享；將來如果自己或屋企人有需要，隨時歡迎再做評估！
        </div>
        <div class="group-cta-stack">
          <a href="https://chat.whatsapp.com/LPHAndy6hjH8gRLVzZacrw" target="_blank" rel="noopener" class="group-cta-btn group-wa" data-click="onGroupLinkClick" data-arg1="wa">
            <span class="group-cta-icon" aria-hidden="true">💬</span>
            <span class="group-cta-copy">
              <strong>WhatsApp 健康交流群組</strong>
              <small>每週健康貼士及直播通知</small>
            </span>
            <span class="group-cta-pill">加入 →</span>
          </a>
          <a href="https://www.facebook.com/share/g/1CCM9AMEyw/" target="_blank" rel="noopener" class="group-cta-btn group-fb" data-click="onGroupLinkClick" data-arg1="fb">
            <span class="group-cta-icon" aria-hidden="true">📘</span>
            <span class="group-cta-copy">
              <strong>Facebook 健康交流群組</strong>
              <small>專題分享及直播精華重溫</small>
            </span>
            <span class="group-cta-pill">加入 →</span>
          </a>
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-secondary" data-click="goStep" data-arg1="review" data-arg2="panel">← 我剛才撳錯咗，返回修改答案</button>
      `;
      return;
    }

    // 解鎖報告表單 ＋ 見面共識閘口
    if (s === "checkout") {
      badge.textContent = "最後一步 · 解鎖分析報告";
      title.textContent = "填寫基本資料，開啟專屬 4 軸報告";
      const u = state.user;
      body.innerHTML = `
        <div>
          <label class="form-label" for="inpName">稱呼（例：陳太 / Peter）</label>
          <input id="inpName" class="inp-field" type="text" value="${escapeHtml(u.name)}" placeholder="請輸入稱呼" data-input="setUserField" data-change="setUserField" data-arg1="name" data-pass="value" />
        </div>
        <div class="grid-2col">
          <div>
            <label class="form-label" for="inpPhone">WhatsApp 電話</label>
            <input id="inpPhone" class="inp-field" type="tel" value="${escapeHtml(u.phone)}" placeholder="例：91234567" data-input="setUserField" data-change="setUserField" data-arg1="phone" data-pass="value" />
          </div>
          <div>
            <label class="form-label" for="inpEmail">電郵地址</label>
            <input id="inpEmail" class="inp-field" type="email" value="${escapeHtml(u.email)}" placeholder="name@email.com" data-input="setUserField" data-change="setUserField" data-arg1="email" data-pass="value" />
          </div>
        </div>
        <div class="grid-2col">
          <div>
            <label class="form-label" for="inpAge">年齡組別</label>
            <select id="inpAge" class="inp-field" data-change="setUserField" data-arg1="ageRange" data-pass="value">
              <option value="">請選擇</option>
              ${AGE_RANGES.map(a => `<option value="${a}" ${u.ageRange === a ? "selected" : ""}>${a}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="form-label" for="inpGender">性別</label>
            <select id="inpGender" class="inp-field" data-change="setUserField" data-arg1="gender" data-pass="value">
              <option value="">請選擇</option>
              ${GENDERS.map(g => `<option value="${g}" ${u.gender === g ? "selected" : ""}>${g}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="grid-2col">
          <div>
            <label class="form-label" for="inpHeight">身高（cm，計算 BMI）</label>
            <input id="inpHeight" class="inp-field" type="number" min="130" max="210" value="${escapeHtml(u.heightCm)}" placeholder="例：165" data-input="setUserField" data-change="setUserField" data-arg1="heightCm" data-pass="value" />
          </div>
          <div>
            <label class="form-label" for="inpWeight">體重（kg）</label>
            <input id="inpWeight" class="inp-field" type="number" min="30" max="180" value="${escapeHtml(u.weightKg)}" placeholder="例：65" data-input="setUserField" data-change="setUserField" data-arg1="weightKg" data-pass="value" />
          </div>
        </div>
        <label class="consent-gate ${u.meetingConsent ? "checked" : ""}" id="meetingConsentLabel">
          <input type="checkbox" id="inpMeetingConsent" ${u.meetingConsent ? "checked" : ""} data-change="toggleMeetingConsent" data-pass="checked" />
          <span>我明白網上自測只作初步梳理，<strong>詳細個人改善方案需與 Duncan 線下見面了解後先會制定</strong>。</span>
        </label>
        <label class="privacy-option">
          <input type="checkbox" id="inpMarketing" ${u.marketingConsent ? "checked" : ""} data-change="toggleMarketingConsent" data-pass="checked" />
          <span>我同意接收 Health Decoder 嘅健康資訊及直播講座通知（自選）</span>
        </label>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-primary" id="unlockReportBtn" data-click="unlockReportNow">開啟我嘅 4 軸分析報告 →</button>
        <p class="submission-status" id="submissionStatus" role="status"></p>
        <button type="button" class="btn-secondary" data-click="goStep" data-arg1="review" data-arg2="panel">← 返回覆核答案</button>
      `;
      return;
    }

    // 4 軸報告頁
    if (s === "report1") {
      const evalRes = evaluateAxesV2(state.axis, state.answers);
      const winAxis = evalRes.winner;
      const bmiInfo = computeBMI(state.user.heightCm, state.user.weightKg);
      badge.textContent = "個人初步分析報告";
      title.textContent = evalRes.isLowSignal
        ? (evalRes.unsureCount > 0 ? `暫未見明顯高負荷，有 ${evalRes.unsureCount} 項待核對` : "暫未見明顯高負荷訊號")
        : `首要核心火頭：${winAxis.name}`;
      const barsHtml = evalRes.sortedIds.map((k, idx) => {
        const m = AXES_META[k];
        const pct = evalRes.ratios[k];
        const isTopAlert = idx === 0 && !evalRes.isLowSignal;
        const isSecondaryWatch = idx === 1 && !evalRes.isLowSignal && pct >= 20;
        const barBg = isTopAlert
          ? "linear-gradient(90deg, #DC2626 0%, #EF4444 100%)"
          : isSecondaryWatch
            ? "linear-gradient(90deg, #D97706 0%, #F59E0B 100%)"
            : evalRes.isLowSignal
              ? "#0D9488"
              : "#94A3B8";
        return `
          <div class="ratio-card ${isTopAlert ? "top-winner" : isSecondaryWatch ? "secondary-watch" : ""}">
            <div class="ratio-head"><span>${isTopAlert ? "⚠️ " : ""}${m.name}</span><span>${pct}%</span></div>
            <div class="ratio-track"><div class="ratio-fill" style="width:${pct}%;background:${barBg};"></div></div>
          </div>
        `;
      }).join("");
      const bmiIsDanger = bmiInfo && bmiInfo.bmi >= 25.0;
      const bmiIsWarn = bmiInfo && (bmiInfo.bmi >= 23.0 && bmiInfo.bmi < 25.0 || bmiInfo.bmi < 18.5);
      const bmiHtml = bmiInfo ? `
        <div class="info-box bmi-card ${bmiIsDanger ? "bmi-danger" : bmiIsWarn ? "bmi-warn" : ""}" style="${!bmiIsDanger && !bmiIsWarn ? `border-color:${bmiInfo.color};` : ""}">
          <div class="bmi-head">
            <span>${bmiIsDanger || bmiIsWarn ? "⚠️ " : ""}香港華人標準 BMI：<strong>${bmiInfo.bmi}</strong></span>
            <span class="bmi-pill">${bmiInfo.status}</span>
          </div>
          <div style="font-size:14px;${bmiIsDanger || bmiIsWarn ? "font-weight:700;" : "color:var(--ink-sub);"}">${bmiInfo.risk}</div>
        </div>
      ` : "";
      const summaryBoxText = evalRes.isLowSignal
        ? (evalRes.unsureCount > 0
          ? `你今次未有確認明顯高負荷症狀，但有 ${evalRes.unsureCount} 項指標或用藥屬於「唔清楚／未驗過」。建議首次見面帶埋驗身報告同藥袋，我幫你即場逐項核對清楚。`
          : "你今次未有確認任何明顯高負荷症狀，現階段屬於日常預防與保養觀察期；如希望了解深層體質數據或為屋企人梳理，仍可預約線下交流。")
        : winAxis.why;
      const unsureBoxHtml = (!evalRes.isLowSignal && evalRes.unsureCount > 0) ? `
        <div class="info-box" style="border-color:var(--warn-border);font-size:14.5px;">
          🔎 你另外有 <strong>${evalRes.unsureCount} 項</strong> 揀咗「唔清楚／未驗過」——首次見面時歡迎帶埋驗身報告同藥袋，我幫你即場逐項核對。
        </div>
      ` : "";
      body.innerHTML = `
        <p class="report-note">根據你親手確認嘅 <strong>${evalRes.confirmedCount} 項</strong> 身體訊號${evalRes.unsureCount > 0 ? `及 <strong>${evalRes.unsureCount} 項</strong> 待核對盲點` : ""}計算，供首次見面梳理方向參考。</p>
        <div class="ratio-stack">${barsHtml}</div>
        <div class="info-box">${summaryBoxText}</div>
        ${unsureBoxHtml}
        ${bmiHtml}
        <div class="warn-box">
          🎁 <strong>預約見面即贈完整 PDF 報告</strong><br/>
          完成下一步並經 WhatsApp 專人確認見面預約後，即會送上 PDF 報告留底。
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-primary" data-click="goStep" data-arg1="offline_flow" data-arg2="video">下一步：了解首次線下見面流程 →</button>
        <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重溫報告解讀影片</button>
      `;
      return;
    }

    // 唯讀報告存檔頁（已發送 WhatsApp 預約後嘅 Anchor Page：純睇報告，無影片、無再預約循環）
    if (s === "report_anchor") {
      const evalRes = evaluateAxesV2(state.axis, state.answers);
      const winAxis = evalRes.winner;
      const bmiInfo = computeBMI(state.user.heightCm, state.user.weightKg);
      badge.textContent = "個人報告存檔（唯讀）";
      title.textContent = `首要核心火頭：${winAxis.name}`;
      const barsHtml = evalRes.sortedIds.map((k, idx) => {
        const m = AXES_META[k];
        const pct = evalRes.ratios[k];
        const isTopAlert = idx === 0 && !evalRes.isLowSignal;
        const isSecondaryWatch = idx === 1 && !evalRes.isLowSignal && pct >= 20;
        const barBg = isTopAlert
          ? "linear-gradient(90deg, #DC2626 0%, #EF4444 100%)"
          : isSecondaryWatch
            ? "linear-gradient(90deg, #D97706 0%, #F59E0B 100%)"
            : "#94A3B8";
        return `
          <div class="ratio-card ${isTopAlert ? "top-winner" : isSecondaryWatch ? "secondary-watch" : ""}">
            <div class="ratio-head"><span>${isTopAlert ? "⚠️ " : ""}${m.name}</span><span>${pct}%</span></div>
            <div class="ratio-track"><div class="ratio-fill" style="width:${pct}%;background:${barBg};"></div></div>
          </div>
        `;
      }).join("");
      const bmiIsDanger = bmiInfo && bmiInfo.bmi >= 25.0;
      const bmiIsWarn = bmiInfo && (bmiInfo.bmi >= 23.0 && bmiInfo.bmi < 25.0 || bmiInfo.bmi < 18.5);
      const bmiHtml = bmiInfo ? `
        <div class="info-box bmi-card ${bmiIsDanger ? "bmi-danger" : bmiIsWarn ? "bmi-warn" : ""}" style="${!bmiIsDanger && !bmiIsWarn ? `border-color:${bmiInfo.color};` : ""}">
          <div class="bmi-head">
            <span>${bmiIsDanger || bmiIsWarn ? "⚠️ " : ""}香港華人標準 BMI：<strong>${bmiInfo.bmi}</strong></span>
            <span class="bmi-pill">${bmiInfo.status}</span>
          </div>
          <div style="font-size:14px;${bmiIsDanger || bmiIsWarn ? "font-weight:700;" : "color:var(--ink-sub);"}">${bmiInfo.risk}</div>
        </div>
      ` : "";
      const followUpText = encodeURIComponent(
        `你好 Duncan，我早前已提交線下見面預約意向（${state.booking.loc} · ${state.booking.date} · ${state.booking.time}），暫時未收到回覆，想跟進確認預約。\n` +
        `稱呼：${state.user.name.trim()}\n` +
        `查閱編號：${state.submissionId}`,
      );
      body.innerHTML = `
        <p class="report-note">根據你確認嘅 <strong>${evalRes.confirmedCount} 項</strong> 身體訊號${evalRes.unsureCount > 0 ? `及 <strong>${evalRes.unsureCount} 項</strong> 待核對項目` : ""}整理，此頁只供重溫。</p>
        <div class="ratio-stack">${barsHtml}</div>
        <div class="info-box">${winAxis.why}</div>
        ${bmiHtml}
        <div class="info-box" style="font-size:14.5px;">
          已登記意向：<strong>${state.booking.loc}區 · ${state.booking.dateLabel} · ${state.booking.time}</strong><br/>
          請留意 WhatsApp 專人回覆確認預約。
        </div>
      `;
      footer.innerHTML = state.bookingSent
        ? `
          <button type="button" class="btn-primary" data-click="goStep" data-arg1="post_whatsapp" data-arg2="panel">← 返回預約終點頁</button>
          <a href="https://wa.me/85298788564?text=${followUpText}" target="_blank" rel="noopener" class="btn-secondary" data-click="onFollowUpClick">💬 未收到回覆？再次 WhatsApp 跟進</a>
        `
        : `
          <button type="button" class="btn-primary" data-click="goStep" data-arg1="group_exit" data-arg2="panel">← 返回健康交流群組</button>
        `;
      return;
    }

    // 暫不預約分流終點頁（由預約頁底部 lowlight 連結進入：不強迫預約，提供免費群組及唯讀報告存檔）
    if (s === "group_exit") {
      badge.textContent = "健康交流群組";
      title.textContent = "暫時未預約？歡迎先加入交流群組";
      body.innerHTML = `
        <div class="info-box">
          完全無問題！你可以先加入我哋嘅免費健康交流群組，平時睇下健康貼士同直播分享；隨時想進一步了解或重溫報告都可以返嚟睇。
        </div>
        <div class="group-cta-stack">
          <a href="https://chat.whatsapp.com/LPHAndy6hjH8gRLVzZacrw" target="_blank" rel="noopener" class="group-cta-btn group-wa" data-click="onGroupLinkClick" data-arg1="wa">
            <span class="group-cta-icon" aria-hidden="true">💬</span>
            <span class="group-cta-copy">
              <strong>WhatsApp 健康交流群組</strong>
              <small>每週健康貼士及直播通知</small>
            </span>
            <span class="group-cta-pill">加入 →</span>
          </a>
          <a href="https://www.facebook.com/share/g/1CCM9AMEyw/" target="_blank" rel="noopener" class="group-cta-btn group-fb" data-click="onGroupLinkClick" data-arg1="fb">
            <span class="group-cta-icon" aria-hidden="true">📘</span>
            <span class="group-cta-copy">
              <strong>Facebook 健康交流群組</strong>
              <small>專題分享及直播精華重溫</small>
            </span>
            <span class="group-cta-pill">加入 →</span>
          </a>
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-primary" data-click="goStep" data-arg1="report_anchor" data-arg2="panel">📊 重溫我的 4 軸分析報告</button>
        <button type="button" class="btn-secondary" data-click="goStep" data-arg1="booking" data-arg2="panel">← 改變主意，返回揀選會面時段</button>
      `;
      return;
    }

    // 首次線下 6 步流程
    if (s === "offline_flow") {
      badge.textContent = "首次線下會面流程";
      title.textContent = "同 Duncan 第一次見面 6 步流程";
      body.innerHTML = `
        <div class="flow-wrap">
          ${OFFLINE_STEPS.map((fs, i) => `
            <div class="flow-node flow-step-${i + 1}">
              <div class="flow-rail">
                <div class="flow-dot">${i + 1}</div>
                ${i < OFFLINE_STEPS.length - 1 ? '<div class="flow-line"></div>' : ""}
              </div>
              <div class="flow-card">
                <div class="flow-card-copy">
                  <div class="flow-card-title">${fs.t}</div>
                  <div class="flow-card-sub">${fs.s}</div>
                </div>
                <div class="flow-card-icon" aria-hidden="true">${fs.icon || "✓"}</div>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-primary" data-click="goStep" data-arg1="booking" data-arg2="video">下一步：揀選會面地區及時間 →</button>
        <div class="footer-row-2">
          <button type="button" class="btn-secondary" data-click="goStep" data-arg1="report1" data-arg2="panel">← 返回 4 軸報告</button>
          <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重溫影片</button>
        </div>
      `;
      return;
    }

    // 預約頁（4 區解耦，不提門市）
    if (s === "booking") {
      badge.textContent = "預約意向登記";
      title.textContent = "揀選方便會面地區、日期同時段";
      const bookingDates = buildBookingDates();
      const curDateObj = bookingDates.find(d => d.iso === state.booking.date) || bookingDates[0];
      Object.assign(state.booking, {
        date: curDateObj.iso,
        weekday: curDateObj.weekday,
        dateLabel: curDateObj.label,
      });
      if (!curDateObj.slots.includes(state.booking.time)) {
        state.booking.time = curDateObj.slots[0];
      }
      body.innerHTML = `
        <div style="font-size:15px;font-weight:800;color:var(--ink-sub);">1. 選擇方便會面地區：</div>
        <div class="grid-2col">
          ${DISTRICTS.map(loc => `
            <button type="button" class="slot-btn ${state.booking.loc === loc ? "selected" : ""}" data-click="selectDistrict" data-arg1="${loc}">📍 ${loc}</button>
          `).join("")}
        </div>
        <div style="font-size:15px;font-weight:800;color:var(--ink-sub);">2. 選擇意向日期（星期一至六）：</div>
        <div class="date-scroll">
          ${bookingDates.map(d => `
            <button type="button" class="slot-btn ${state.booking.date === d.iso ? "selected" : ""}" style="font-size:13.5px;" data-click="selectBookingDate" data-arg1="${d.iso}">${d.label}</button>
          `).join("")}
        </div>
        <div style="font-size:15px;font-weight:800;color:var(--ink-sub);">3. 選擇意向時段：</div>
        <div class="grid-3col">
          ${curDateObj.slots.map(t => `
            <button type="button" class="slot-btn ${state.booking.time === t ? "selected" : ""}" style="font-size:14.5px;" data-click="selectBookingSlot" data-arg1="${t}">🕒 ${t}</button>
          `).join("")}
        </div>
        <div class="warn-box">
          ℹ️ 以上只屬你嘅意向會面地區、日期同時段，實際見面地點與時間將經 WhatsApp 正式確認。
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-primary btn-primary-stack" id="bookingSubmitBtn" data-click="confirmBookingSubmit">
          <span>送出意向預約 →</span>
          <small>${state.booking.loc} · ${state.booking.dateLabel} · ${state.booking.time}</small>
        </button>
        <p class="submission-status" id="submissionStatus" role="status"></p>
        <div class="footer-row-2">
          <button type="button" class="btn-secondary" data-click="goStep" data-arg1="offline_flow" data-arg2="panel">← 返回流程圖</button>
          <button type="button" class="btn-secondary" data-click="replayStepVideo">↺ 重溫影片</button>
        </div>
        <button type="button" class="link-lowlight" data-click="declineBookingToGroup">暫時未想預約，先加入健康交流群組</button>
      `;
      return;
    }

    // 預約確認（WhatsApp 單一出口）
    if (s === "booking_done") {
      badge.textContent = "已登記預約意向";
      title.textContent = "✅ 請經 WhatsApp 確認見面預約";
      const waText = encodeURIComponent(
        `你好 Duncan，我已完成個人健康自測，想預約線下見面了解詳情，落實見面安排後領取個人問卷分析報告 PDF 版。\n` +
        `稱呼：${state.user.name.trim()}\n` +
        `意向會面地區：${state.booking.loc}\n` +
        `意向日期：${state.booking.date}\n` +
        `意向時段：${state.booking.time}\n` +
        `查閱編號：${state.submissionId}`,
      );
      body.innerHTML = `
        <div class="info-box">
          意向會面地區：<strong>${state.booking.loc}區</strong><br/>
          意向日期：<strong>${state.booking.dateLabel}</strong><br/>
          意向時段：<strong>${state.booking.time}</strong><br/>
          聯絡電話：<strong>${escapeHtml(state.user.phone)}</strong><br/>
          確認電郵：<strong>${escapeHtml(state.user.email)}</strong>
        </div>
        <div class="warn-box">
          <strong>接下來喺 WhatsApp 會點做：</strong><br/>
          1. 按下方打開 WhatsApp 並按「傳送」<br/>
          2. 專人回覆同你落實見面時間同地點<br/>
          3. 確認預約後，即會經 WhatsApp 送上 PDF 報告
        </div>
      `;
      footer.innerHTML = `
        <a href="https://wa.me/85298788564?text=${waText}" target="_blank" rel="noopener" class="btn-primary" data-click="onWhatsAppBookingClicked">💬 打開 WhatsApp 確認預約 →</a>
        <button type="button" class="btn-secondary" data-click="goStep" data-arg1="booking" data-arg2="panel">← 修改會面地區或時間</button>
      `;
      return;
    }

    // 發訊後終點頁（不再循環返去播片或重填預約；提供唯讀報告存檔頁 ＋ 單一跟進 WhatsApp 掣）
    if (s === "post_whatsapp") {
      badge.textContent = "已發送預約意向";
      title.textContent = "請留意 WhatsApp 回覆確認預約";
      const followUpText = encodeURIComponent(
        `你好 Duncan，我早前已提交線下見面預約意向（${state.booking.loc} · ${state.booking.date} · ${state.booking.time}），暫時未收到回覆，想跟進確認預約。\n` +
        `稱呼：${state.user.name.trim()}\n` +
        `查閱編號：${state.submissionId}`,
      );
      body.innerHTML = `
        <div class="info-box">
          請確認已喺 WhatsApp 按「傳送」，並<strong>留意 WhatsApp 專人回覆確認預約</strong>。<br/><br/>
          已登記意向：<strong>${state.booking.loc}區 · ${state.booking.dateLabel} · ${state.booking.time}</strong>
        </div>
        <div class="group-cta-stack">
          <a href="https://chat.whatsapp.com/LPHAndy6hjH8gRLVzZacrw" target="_blank" rel="noopener" class="group-cta-btn group-wa" data-click="onGroupLinkClick" data-arg1="wa">
            <span class="group-cta-icon" aria-hidden="true">💬</span>
            <span class="group-cta-copy">
              <strong>WhatsApp 健康交流群組</strong>
              <small>每週健康貼士及直播通知</small>
            </span>
            <span class="group-cta-pill">加入 →</span>
          </a>
          <a href="https://www.facebook.com/share/g/1CCM9AMEyw/" target="_blank" rel="noopener" class="group-cta-btn group-fb" data-click="onGroupLinkClick" data-arg1="fb">
            <span class="group-cta-icon" aria-hidden="true">📘</span>
            <span class="group-cta-copy">
              <strong>Facebook 健康交流群組</strong>
              <small>專題分享及直播精華重溫</small>
            </span>
            <span class="group-cta-pill">加入 →</span>
          </a>
        </div>
      `;
      footer.innerHTML = `
        <button type="button" class="btn-primary" data-click="goStep" data-arg1="report_anchor" data-arg2="panel">📊 重溫我的 4 軸分析報告</button>
        <a href="https://wa.me/85298788564?text=${followUpText}" target="_blank" rel="noopener" class="btn-secondary" data-click="onFollowUpClick">💬 未收到回覆？再次 WhatsApp 跟進</a>
      `;
    }
  }

  function goStep(step, phase = "video") {
    clearTimers();
    if (hasRedFlagsV2(state.answers) && (REPORT_STEPS.has(step) || ["q7", "review", "checkout"].includes(step))) {
      step = "safety_stop";
      phase = "panel";
    }
    if (
      evaluateAxesV2(state.axis, state.answers).isLowSignal
      && (step === "checkout" || REPORT_STEPS.has(step))
    ) {
      step = "review";
      phase = "panel";
      state.paidLocked = false;
    }
    if (REPORT_STEPS.has(step) && !state.paidLocked) {
      step = "checkout";
      phase = "panel";
    }
    if (state.bookingSent && !TERMINAL_STEPS.has(step) && !devMode) {
      step = "post_whatsapp";
      phase = "panel";
    }
    const effectivePhase = NO_VIDEO_STEPS.has(step) ? "panel" : phase;
    state.step = step;
    state.phase = effectivePhase;
    if (YES_NO_GROUPS[step]) state.ynIndex = 0;

    saveTabState();
    if (effectivePhase === "panel") {
      renderPanel();
    }
    applyPhaseUI();

    track(`step_${step}_${effectivePhase}`);
    if (step === "q1") track("q1_enter");
    if (step === "review" && evaluateAxesV2(state.axis, state.answers).isLowSignal) track("review_zero_signal_blocked");
    if (step === "checkout" && effectivePhase === "panel") track("step9_unlock_form");
    if (step === "booking") track("step12_booking");
    if (step === "report_anchor") track("report_anchor_view");
    if (step === "no_need_exit") track("no_need_exit_enter");

    const clipKey = getStepClipKey(step);
    if (effectivePhase === "video") {
      resetVideoCtaGuard();
      loadClipFile(clipKey, true);
    } else if (YES_NO_GROUPS[step] || step === "q1" || step === "q7") {
      loadClipFile(clipKey, false);
      videoEl?.pause?.();
    } else {
      loadClipFile(clipKey, false);
      playBlurredBackgroundLoop();
    }
  }

  function enterPanelPhase() {
    if (state.step === "welcome") {
      goStep("q1", "video");
      return;
    }
    state.phase = "panel";
    track(`step_${state.step}_panel`);
    saveTabState();
    if (YES_NO_GROUPS[state.step] || state.step === "q1" || state.step === "q7") {
      videoEl?.pause?.();
    } else {
      playBlurredBackgroundLoop();
    }
    renderPanel();
    applyPhaseUI();
  }

  function replayStepVideo() {
    track(`replay_${state.step}`);
    if (videoEl) {
      try { videoEl.currentTime = 0; } catch {}
    }
    state.phase = "video";
    saveTabState();
    applyPhaseUI();
    resetVideoCtaGuard();
    loadClipFile(getStepClipKey(state.step), true);
  }

  function selectQ1(idxStr) {
    const meta = AXES_META[state.axis] || AXES_META.metabolic;
    const opt = meta.q1Opts[Number(idxStr)];
    if (!opt) return;
    state.answers.q1 = opt.val;
    track("q1_submit", { value: opt.short || opt.val });
    saveTabState();
    if (state.editingFromReview) {
      state.editingFromReview = false;
      goStep("review", "panel");
      return;
    }
    goStep("q2", "video");
  }

  function advanceAfterYesNoGroup(groupKey) {
    track(`${groupKey}_submit`);
    if (groupKey === "q6") {
      if (hasRedFlagsV2(state.answers)) {
        void postSubmit("triage_aborted_level1").catch(() => {});
        goStep("safety_stop", "video");
        return;
      }
      if (state.editingFromReview) {
        state.editingFromReview = false;
        goStep("review", "panel");
        return;
      }
      goStep("q7", "video");
      return;
    }
    if (state.editingFromReview) {
      state.editingFromReview = false;
      goStep("review", "panel");
      return;
    }
    const nextIdx = YES_NO_KEYS.indexOf(groupKey) + 1;
    const nextStep = YES_NO_KEYS[nextIdx] || "q7";
    goStep(nextStep, "video");
  }

  function answerYesNo(itemId, valOrBool, immediate = false) {
    const group = YES_NO_GROUPS[state.step];
    if (!group) return;
    const normVal = normalizeAnswerState(valOrBool) || "no";
    state.answers.yesNo[itemId] = normVal;
    track(`ans_${itemId}_${normVal}`, { itemId, value: normVal });
    saveTabState();

    const finishMove = () => {
      if (state.ynIndex < group.items.length - 1) {
        state.ynIndex += 1;
        saveTabState();
        updateProgress();
        renderPanel();
      } else {
        advanceAfterYesNoGroup(state.step);
      }
    };

    if (immediate) {
      finishMove();
      return;
    }
    doc.querySelectorAll(".yn-btn, .yn-btn-unsure").forEach(btn => {
      btn.classList.toggle("picked", btn.dataset.arg1 === itemId && btn.dataset.arg2 === normVal);
    });
    clearTimers();
    autoAdvanceTimer = win.setTimeout(finishMove, 180);
  }

  function prevYesNoItem() {
    clearTimers();
    if (!YES_NO_GROUPS[state.step]) return;
    if (state.ynIndex > 0) {
      state.ynIndex -= 1;
      saveTabState();
      updateProgress();
      renderPanel();
      return;
    }
    replayStepVideo();
  }

  function selectQ7(idxStr) {
    const opt = Q7_GOAL.opts[Number(idxStr)];
    if (!opt) return;
    state.answers.q7 = opt.val;
    track("q7_submit", { value: opt.short || opt.val });
    saveTabState();
    state.editingFromReview = false;
    goStep("review", "video");
  }

  function editFromReview(targetStep) {
    track(`review_edit_${targetStep}`, { targetStep });
    state.editingFromReview = true;
    goStep(targetStep, "panel");
  }

  function setUserField(field, value) {
    if (!Object.hasOwn(state.user, field)) return;
    state.user[field] = value;
    saveTabState();
  }

  function toggleMeetingConsent(checked) {
    state.user.meetingConsent = Boolean(checked);
    doc.getElementById("meetingConsentLabel")?.classList.toggle("checked", state.user.meetingConsent);
    saveTabState();
  }

  function toggleMarketingConsent(checked) {
    state.user.marketingConsent = Boolean(checked);
    saveTabState();
  }

  function syncUserFieldsFromDOM() {
    const map = [
      ["inpName", "name"], ["inpPhone", "phone"], ["inpEmail", "email"],
      ["inpAge", "ageRange"], ["inpGender", "gender"],
      ["inpHeight", "heightCm"], ["inpWeight", "weightKg"],
    ];
    for (const [id, field] of map) {
      const el = doc.getElementById(id);
      if (el) state.user[field] = el.value;
    }
    const mc = doc.getElementById("inpMeetingConsent");
    if (mc) state.user.meetingConsent = mc.checked;
    const mk = doc.getElementById("inpMarketing");
    if (mk) state.user.marketingConsent = mk.checked;
  }

  function unlockReportNow() {
    syncUserFieldsFromDOM();
    const statusEl = doc.getElementById("submissionStatus");
    const u = state.user;
    if (!u.name.trim()) {
      if (statusEl) statusEl.textContent = "請填寫你嘅稱呼。";
      return;
    }
    if (!isValidPhone(u.phone)) {
      if (statusEl) statusEl.textContent = "請填寫有效嘅 8 位香港 WhatsApp 電話號碼。";
      return;
    }
    if (!isValidEmail(u.email)) {
      if (statusEl) statusEl.textContent = "請填寫有效嘅電郵地址。";
      return;
    }
    if (!u.ageRange || !u.gender) {
      if (statusEl) statusEl.textContent = "請選擇年齡組別同性別。";
      return;
    }
    if (!computeBMI(u.heightCm, u.weightKg)) {
      if (statusEl) statusEl.textContent = "請填寫有效身高（130–210 cm）同體重（30–180 kg）。";
      return;
    }
    if (!u.meetingConsent) {
      if (statusEl) statusEl.textContent = "請先勾選確認：明白詳細個人方案需與 Duncan 線下見面了解後先會制定。";
      return;
    }

    if (statusEl) statusEl.textContent = "";
    const finishUnlock = () => {
      state.paidLocked = true;
      track("step10_unlocked");
      saveTabState();
      goStep("report1", "video");
    };

    if (devMode || typeof win.fetch !== "function") {
      void postSubmit("quiz_unlocked");
      finishUnlock();
      return;
    }

    const submitBtn = doc.querySelector('[data-click="unlockReportNow"]');
    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) statusEl.textContent = "正在整理並儲存你嘅個人分析報告…";
    postSubmit("quiz_unlocked").then(res => {
      if (submitBtn) submitBtn.disabled = false;
      if (!res.ok) {
        if (statusEl) statusEl.textContent = res.error;
        return;
      }
      if (statusEl) statusEl.textContent = "";
      finishUnlock();
    }, () => {
      if (submitBtn) submitBtn.disabled = false;
      if (statusEl) statusEl.textContent = "暫時儲存唔到，請稍後再試。";
    });
  }

  function selectDistrict(loc) {
    if (!DISTRICTS.includes(loc)) return;
    state.booking.loc = loc;
    track(`booking_loc_${loc}`, { loc });
    saveTabState();
    renderPanel();
  }

  function selectBookingDate(iso) {
    const found = buildBookingDates().find(d => d.iso === iso);
    if (!found) return;
    Object.assign(state.booking, {
      date: found.iso,
      weekday: found.weekday,
      dateLabel: found.label,
      time: found.slots.includes(state.booking.time) ? state.booking.time : found.slots[0],
    });
    track("booking_date_select", { date: found.iso });
    saveTabState();
    renderPanel();
  }

  function selectBookingSlot(slot) {
    state.booking.time = slot;
    track("booking_slot_select", { slot });
    saveTabState();
    renderPanel();
  }

  function confirmBookingSubmit() {
    track("booking_submit_intent", { loc: state.booking.loc, date: state.booking.date, time: state.booking.time });
    if (devMode || typeof win.fetch !== "function") {
      void postSubmit("booking_intent");
      saveTabState();
      goStep("booking_done", "panel");
      return;
    }

    const submitBtn = doc.querySelector('[data-click="confirmBookingSubmit"]');
    if (submitBtn) submitBtn.disabled = true;
    postSubmit("booking_intent").then(res => {
      if (submitBtn) submitBtn.disabled = false;
      if (!res.ok) {
        win.alert?.(res.error);
        return;
      }
      saveTabState();
      goStep("booking_done", "panel");
    }, () => {
      if (submitBtn) submitBtn.disabled = false;
      win.alert?.("暫時儲存唔到預約意向，請稍後再試。");
    });
  }

  function declineBookingToGroup() {
    track("booking_decline_to_group");
    goStep("group_exit", "panel");
  }

  function onFollowUpClick() {
    track("wa_followup_click");
  }

  function onGroupLinkClick(platform) {
    track(`group_${platform}_click`, { platform });
  }

  function onWhatsAppBookingClicked() {
    state.bookingSent = true;
    saveTabState();
    track("step13_wa_click");
    win.setTimeout(() => goStep("post_whatsapp", "panel"), 250);
  }

  function switchReel(reelId) {
    if (!devMode) return;
    const resolved = resolveEntry(`?reel=${encodeURIComponent(reelId)}`);
    state.reelId = resolved.reelId;
    state.day = resolved.day;
    state.axis = resolved.axis;
    state.entryTitle = resolved.title;
    state.hookHint = resolved.hookHint;
    state.sourceType = resolved.sourceType;
    if (axisJumpSel) axisJumpSel.value = state.axis;
    goStep("welcome", "video");
  }

  function switchAxis(axisId) {
    if (!devMode || !Object.hasOwn(AXES_META, axisId)) return;
    state.axis = axisId;
    saveTabState();
    if (state.step === "q1") goStep("q1", state.phase);
    else renderPanel();
  }

  function quickJump(targetStep) {
    if (!devMode || !SAVED_STEPS.has(targetStep)) return;
    if (REPORT_STEPS.has(targetStep)) state.paidLocked = true;
    goStep(targetStep, NO_VIDEO_STEPS.has(targetStep) ? "panel" : "panel");
  }

  function toggleTheme() {
    const btn = doc.getElementById("themeBtn");
    if (doc.body.classList.contains("theme-dark")) {
      doc.body.classList.remove("theme-dark");
      doc.body.classList.add("theme-light");
      if (btn) btn.textContent = "白底／深色";
    } else {
      doc.body.classList.remove("theme-light");
      doc.body.classList.add("theme-dark");
      if (btn) btn.textContent = "深色／白底";
    }
  }

  function toggleMuteVideo() {
    state.unmuted = !state.unmuted;
    track(state.unmuted ? "video_unmute" : "video_mute");
    syncMuteUI();
    saveTabState();
  }

  function cyclePlaybackRate() {
    const cycle = [1, 1.5, 2, 0.8];
    const next = cycle[(cycle.indexOf(state.rate) + 1) % cycle.length];
    state.rate = next;
    track(`video_speed_${next}`, { rate: next });
    syncSpeedUI();
    saveTabState();
  }

  function replayCurrentVideo() {
    resetVideoCtaGuard();
    if (videoStatus) videoStatus.hidden = true;
    videoLayerEl?.classList.remove("video-unavailable");
    startPlayBtn?.classList.add("hide");
    if (videoEl) {
      if (videoEl.error) videoEl.load?.();
      try { videoEl.currentTime = 0; } catch {}
      videoEl.play?.()?.catch?.(() => {
        startPlayBtn?.classList.remove("hide");
      });
    }
  }

  function manualStartVideo() {
    startPlayBtn?.classList.add("hide");
    if (state.step === "welcome") track("welcome_play");
    syncMuteUI();
    syncSpeedUI();
    videoEl?.play?.()?.catch?.(() => {});
  }

  function loadLocalVideos(files) {
    if (!devMode) return;
    Array.from(files || []).forEach(f => {
      if (f?.name) state.localVideos[f.name] = win.URL.createObjectURL(f);
    });
    state.currentClipKey = "";
    loadClipFile(getStepClipKey(state.step), state.phase === "video");
  }

  function dismissProtoBanner() {
    const el = doc.getElementById("protoBanner");
    if (el) el.hidden = true;
  }

  function toggleMockLog() {
    if (!mockLogDrawer) return;
    mockLogDrawer.hidden = !mockLogDrawer.hidden;
    refreshMockLog();
  }

  // Video event listeners with soft clip-end trimming
  videoEl?.addEventListener("loadedmetadata", () => {
    if (state.phase === "video") syncSpeedUI();
  });
  videoEl?.addEventListener("playing", () => {
    if (state.phase === "video") syncSpeedUI();
  });
  videoEl?.addEventListener("timeupdate", () => {
    if (state.phase !== "video" || videoEl.seeking) return;
    const effectiveDur = getEffectiveDuration(state.currentClipKey, videoEl.duration);
    if (!effectiveDur) return;
    const revealAt = getCtaRevealThreshold(state.step, effectiveDur);
    if (videoEl.currentTime >= revealAt) revealVideoCta();
    if (videoEl.currentTime >= effectiveDur - 0.05) {
      if (CLIP_TRIM_SECONDS[state.currentClipKey]) {
        videoEl.pause?.();
      }
      videoReachedEnd();
    }
  });
  videoEl?.addEventListener("ended", () => videoReachedEnd());
  videoEl?.addEventListener("error", () => {
    if (state.phase !== "video") return;
    videoLayerEl?.classList.add("video-unavailable");
    if (videoStatus) {
      videoStatus.textContent = "暫時未能載入影片，你可以直接按下方按鈕繼續自測。";
      videoStatus.hidden = false;
    }
    revealVideoCta(true);
  });

  const actions = {
    dismissProtoBanner, toggleTheme, loadLocalVideos, toggleMockLog,
    switchReel, switchAxis, quickJump, manualStartVideo, toggleMuteVideo,
    cyclePlaybackRate, replayCurrentVideo, enterPanelPhase, replayStepVideo,
    selectQ1, answerYesNo, prevYesNoItem, selectQ7, editFromReview,
    setUserField, toggleMeetingConsent, toggleMarketingConsent, unlockReportNow,
    selectDistrict, selectBookingDate, selectBookingSlot, confirmBookingSubmit,
    declineBookingToGroup, onFollowUpClick, onGroupLinkClick,
    onWhatsAppBookingClicked, goStep,
  };

  doc.addEventListener("click", event => {
    const el = event.target.closest("[data-click]");
    if (!el) return;
    const fn = actions[el.dataset.click];
    if (!fn) return;
    if (el.dataset.pass === "event") fn(event);
    else if (el.dataset.arg2 !== undefined) fn(el.dataset.arg1, el.dataset.arg2);
    else if (el.dataset.arg1 !== undefined) fn(el.dataset.arg1);
    else fn();
  });

  doc.addEventListener("change", event => {
    const el = event.target.closest("[data-change]");
    if (!el) return;
    const fn = actions[el.dataset.change];
    if (!fn) return;
    if (el.dataset.pass === "files") fn(el.files);
    else if (el.dataset.pass === "checked") fn(el.checked);
    else if (el.dataset.pass === "value" && el.dataset.arg1) fn(el.dataset.arg1, el.value);
    else if (el.dataset.pass === "value") fn(el.value);
    else fn();
  });

  doc.addEventListener("input", event => {
    const el = event.target.closest("[data-input]");
    if (!el) return;
    const fn = actions[el.dataset.input];
    if (fn && el.dataset.arg1) fn(el.dataset.arg1, el.value);
  });

  restoreTabState();
  track("page_view");
  syncMuteUI();
  syncSpeedUI();
  if (state.phase === "panel") {
    renderPanel();
  }
  applyPhaseUI();
  if (state.phase === "video") {
    resetVideoCtaGuard();
    loadClipFile(getStepClipKey(state.step), true);
  } else {
    loadClipFile(getStepClipKey(state.step), false);
    playBlurredBackgroundLoop();
  }

  return {
    state,
    tracker,
    goStep,
    renderPanel,
    answerYesNo,
    prevYesNoItem,
    unlockReportNow,
    confirmBookingSubmit,
    switchReel,
  };
}

if (typeof window !== "undefined" && typeof document !== "undefined" && document.getElementById("duncanVideo")) {
  initQuizV2(window);
}
