import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { getEffectiveDuration, getCtaRevealThreshold, getQuestionCode, getStepVisualMeta, createMockTracker, initQuizV2 } from "../reels-quiz-v2/quiz-v2.mjs";

const htmlSource = readFileSync(new URL("../reels-quiz-v2/index.html", import.meta.url), "utf8");

function mountQuiz(search = "?reel=r10&dev=1") {
  const dom = new JSDOM(htmlSource, { url: `http://localhost:3010/reels-quiz-v2/${search}` });
  const { window } = dom;
  const video = window.document.getElementById("duncanVideo");
  video.load = () => {};
  video.pause = () => {};
  video.play = () => Promise.resolve();
  const app = initQuizV2(window);
  return { dom, window, document: window.document, app };
}

test("getEffectiveDuration plays hand-cut V2 clips in full without software trim", () => {
  assert.equal(getEffectiveDuration("03-q2-metabolic", 4.2), 4.2);
  assert.equal(getEffectiveDuration("04-q3-mito", 6.97), 6.97);
  assert.equal(getEffectiveDuration("05-q4-gut", 6.6), 6.6);
  assert.equal(getEffectiveDuration("06-q5-meds", 7.23), 7.23);
  assert.equal(getEffectiveDuration("07-q6-safety", 9.2), 9.2);
});

test("createMockTracker records unique funnel events without network calls", () => {
  const tracker = createMockTracker();
  tracker.track("page_view", { reelId: "r10", axis: "dual" });
  tracker.track("page_view", { reelId: "r10", axis: "dual" });
  tracker.track("q1_submit", { reelId: "r10", axis: "dual" });
  assert.equal(tracker.getLogs().length, 2);
  assert.equal(tracker.getLogs()[0].event, "page_view");
});

test("Yes/No/Unsure single-card flow advances item by item with Q2.1/Q2.2 codes, distinct colors, and undo", () => {
  const { document, app } = mountQuiz("?reel=r01&dev=1");
  const stage = document.querySelector(".stage-916");
  app.goStep("q2", "panel");
  assert.equal(getQuestionCode("q2", 0), "Q2.1");
  assert.match(document.getElementById("stepBadge").textContent, /Q2\.1/);
  assert.doesNotMatch(document.getElementById("stepBadge").textContent, /\/ 7/);
  assert.match(document.getElementById("panelBody").textContent, /本組第 1 \/ 4 項/);
  assert.match(document.getElementById("panelBody").textContent, /中任何一項即揀「有」/);
  assert.match(document.getElementById("panelBody").textContent, /唔清楚/);
  assert.match(document.getElementById("progLabel").textContent, /Q2\.1 · 2\/20/);
  const tone1 = stage.dataset.cardTone;

  app.answerYesNo("q2_1", true, true);
  assert.equal(app.state.answers.yesNo.q2_1, "yes");
  assert.equal(app.state.ynIndex, 1);
  assert.match(document.getElementById("stepBadge").textContent, /Q2\.2/);
  assert.match(document.getElementById("panelBody").textContent, /本組第 2 \/ 4 項/);
  assert.match(document.getElementById("progLabel").textContent, /Q2\.2 · 3\/20/);
  const tone2 = stage.dataset.cardTone;
  assert.notEqual(tone1, tone2);
  assert.doesNotMatch(stage.dataset.stepColor, /coral|red/);

  app.answerYesNo("q2_2", "unsure", true);
  assert.equal(app.state.answers.yesNo.q2_2, "unsure");
  assert.equal(app.state.ynIndex, 2);
  assert.notEqual(stage.dataset.cardTone, tone2);

  app.prevYesNoItem();
  assert.equal(app.state.ynIndex, 1);
  assert.match(document.getElementById("stepBadge").textContent, /Q2\.2/);
  assert.equal(stage.dataset.cardTone, tone2);
});

test("answering Yes on any Q6 red-flag item routes to safety_stop", () => {
  const { app } = mountQuiz("?reel=r01&dev=1");
  app.goStep("q6", "panel");
  app.answerYesNo("q6_1", false, true);
  app.answerYesNo("q6_2", true, true);
  app.answerYesNo("q6_3", false, true);
  assert.equal(app.state.step, "safety_stop");
});

test("checkout enforces meetingConsent gate before unlocking report1", () => {
  const { document, app } = mountQuiz("?reel=r10&dev=1");
  app.state.answers.q1 = "由最初一粒藥越加越多，唔想越食越虛";
  app.state.answers.yesNo = { q5_1: "yes" };
  app.state.answers.q7 = "喺安全唔衝突前提下配合長期西藥，養好身體底氣";
  app.state.user = {
    name: "陳太",
    phone: "91234567",
    email: "chan@example.com",
    ageRange: "55-64",
    gender: "女",
    heightCm: "160",
    weightKg: "58",
    marketingConsent: false,
    meetingConsent: false,
  };
  app.goStep("checkout", "panel");
  app.unlockReportNow();
  assert.equal(app.state.step, "checkout");
  assert.equal(app.state.paidLocked, false);
  assert.match(document.getElementById("submissionStatus").textContent, /見面/);

  app.state.user.meetingConsent = true;
  app.renderPanel();
  app.unlockReportNow();
  assert.equal(app.state.paidLocked, true);
  assert.equal(app.state.step, "report1");
});

test("zero-signal anti-fooling gate blocks checkout/report/booking and routes persistent users to community groups", () => {
  const { document, app } = mountQuiz("?reel=r01&dev=1");
  app.state.answers = { q1: "唔肯定", yesNo: { q2_1: "no", q2_2: "unsure", q5_2: "unsure" }, q7: "goal" };
  app.goStep("review", "panel");
  assert.match(document.getElementById("panelBody").textContent, /全部項目都揀咗「冇」或「唔清楚」/);
  assert.doesNotMatch(document.getElementById("panelFooter").textContent, /解鎖 4 軸報告/);

  // Direct jump to checkout or report1 is blocked back to review
  app.state.paidLocked = true;
  app.goStep("checkout", "panel");
  assert.equal(app.state.step, "review");
  app.goStep("report1", "panel");
  assert.equal(app.state.step, "review");

  // If user insists, no_need_exit directs to community groups with no report or booking
  app.goStep("no_need_exit", "panel");
  assert.equal(app.state.step, "no_need_exit");
  assert.match(document.getElementById("panelTitle").textContent, /暫時未有需要/);
  assert.match(document.getElementById("panelBody").textContent, /WhatsApp 健康交流群組/);
  assert.match(document.getElementById("panelBody").textContent, /Facebook 健康交流群組/);
});

test("booking uses 4 districts with 會面地區 wording and no store names", () => {
  const { document, app } = mountQuiz("?reel=r10&dev=1");
  app.state.answers.yesNo = { q2_1: "yes" };
  app.state.paidLocked = true;
  app.goStep("booking", "panel");
  const text = document.getElementById("glassPanel").textContent;
  assert.match(text, /會面地區/);
  assert.match(text, /灣仔/);
  assert.match(text, /荃灣/);
  assert.match(text, /屯門/);
  assert.match(text, /觀塘/);
  assert.doesNotMatch(text, /門市/);
});

test("Q2 video timeupdate ignores seeking, preserves playback rate on loadedmetadata, and auto-reveals clear-video dock at clip end", () => {
  const { window, document, app } = mountQuiz("?reel=r01&dev=1");
  const video = document.getElementById("duncanVideo");
  let pauseCalls = 0;
  video.pause = () => { pauseCalls += 1; };
  Object.defineProperty(video, "duration", { configurable: true, value: 4.2 });

  app.goStep("q2", "video");
  assert.match(video.src, /\/reels-quiz-v2\/media\/03-q2-metabolic\.mp4$/);
  document.getElementById("speedVideoBtn").click(); // 1 -> 1.5x
  assert.equal(video.defaultPlaybackRate, 1.5);
  video.playbackRate = 1.0; // simulate Safari resetting rate on clip load
  video.dispatchEvent(new window.Event("loadedmetadata"));
  assert.equal(video.playbackRate, 1.5);

  // Seeking near end must not falsely end playback
  Object.defineProperty(video, "seeking", { configurable: true, value: true });
  video.currentTime = 4.2;
  video.dispatchEvent(new window.Event("timeupdate"));
  assert.equal(pauseCalls, 0);
  assert.equal(app.state.phase, "video");

  // Normal playback reaching 4.2s auto-reveals clear-video Yes/No dock
  Object.defineProperty(video, "seeking", { configurable: true, value: false });
  video.currentTime = 4.2;
  video.dispatchEvent(new window.Event("timeupdate"));
  assert.ok(pauseCalls >= 1);
  assert.equal(app.state.phase, "panel");
  assert.equal(document.getElementById("glassPanel").classList.contains("dock-mode"), true);
  assert.equal(document.getElementById("videoLayer").classList.contains("dock-framing"), true);
  assert.equal(document.getElementById("videoLayer").classList.contains("blurred"), false);

  // Q1 uses sheet-mode over clear unblurred video
  app.goStep("q1", "panel");
  assert.equal(document.getElementById("glassPanel").classList.contains("sheet-mode"), true);
  assert.equal(document.getElementById("videoLayer").classList.contains("blurred"), false);
});

test("sessionStorage restore enforces safety_stop on red flags and preserves editingFromReview", () => {
  const dom = new JSDOM(htmlSource, { url: "http://localhost:3010/reels-quiz-v2/?reel=r01&dev=1" });
  const { window } = dom;
  const video = window.document.getElementById("duncanVideo");
  video.load = () => {};
  video.pause = () => {};
  video.play = () => Promise.resolve();

  // Case 1: red flag in saved report1 state forces safety_stop
  window.sessionStorage.setItem("hd_reels_v2_proto:r01:metabolic:dev", JSON.stringify({
    ts: Date.now(),
    step: "report1",
    phase: "panel",
    paidLocked: true,
    answers: { q1: "test", yesNo: { q6_1: true }, q7: "goal" },
  }));
  const app1 = initQuizV2(window);
  assert.equal(app1.state.step, "safety_stop");
  assert.equal(app1.state.paidLocked, false);

  // Case 2: editingFromReview survives reload
  const dom2 = new JSDOM(htmlSource, { url: "http://localhost:3010/reels-quiz-v2/?reel=r01&dev=1" });
  const v2 = dom2.window.document.getElementById("duncanVideo");
  v2.load = () => {};
  v2.pause = () => {};
  v2.play = () => Promise.resolve();
  dom2.window.sessionStorage.setItem("hd_reels_v2_proto:r01:metabolic:dev", JSON.stringify({
    ts: Date.now(),
    step: "q2",
    phase: "panel",
    ynIndex: 3,
    editingFromReview: true,
    answers: { q1: "test", yesNo: { q2_1: false, q2_2: false, q2_3: false }, q7: "goal" },
  }));
  const app2 = initQuizV2(dom2.window);
  assert.equal(app2.state.editingFromReview, true);
  app2.answerYesNo("q2_4", true, true);
  assert.equal(app2.state.step, "review");
});

test("video transitions do not flash incoming question or report panel before video ends", () => {
  const { document, app } = mountQuiz("?reel=r01&dev=1");
  app.goStep("q2", "panel");
  assert.match(document.getElementById("stepBadge").textContent, /Q2\.1/);

  // Advancing from Q2 panel to Q3 video must hide panel immediately without rendering Q3 into DOM
  app.goStep("q3", "video");
  assert.equal(document.getElementById("glassPanel").classList.contains("hidden-phase"), true);
  assert.doesNotMatch(document.getElementById("stepBadge").textContent, /Q3\.1/);

  // Completing checkout and entering report1 video must not flash report1 content before video plays
  app.state.answers.yesNo = { q2_1: "yes" };
  app.state.paidLocked = true;
  app.goStep("checkout", "panel");
  assert.match(document.getElementById("stepBadge").textContent, /最後一步/);
  app.goStep("report1", "video");
  assert.equal(document.getElementById("glassPanel").classList.contains("hidden-phase"), true);
  assert.doesNotMatch(document.getElementById("stepBadge").textContent, /個人初步分析報告/);
});

test("long post-quiz clips reveal CTA at 1/3 watched while short Q1-Q7 clips stay suppressed", () => {
  const { window, document, app } = mountQuiz("?reel=r01&dev=1");
  const video = document.getElementById("duncanVideo");
  const skipBtn = document.getElementById("skipVideoBtn");

  assert.equal(getCtaRevealThreshold("report1", 24), 8);
  assert.equal(getCtaRevealThreshold("offline_flow", 30), 10);
  assert.equal(getCtaRevealThreshold("q2", 6), Infinity);

  app.state.answers.yesNo = { q2_1: "yes" };
  app.state.paidLocked = true;
  Object.defineProperty(video, "duration", { configurable: true, value: 24 });
  Object.defineProperty(video, "seeking", { configurable: true, value: false });

  app.goStep("report1", "video");
  assert.equal(skipBtn.classList.contains("delayed-hide"), true);

  video.currentTime = 7;
  video.dispatchEvent(new window.Event("timeupdate"));
  assert.equal(skipBtn.classList.contains("delayed-hide"), true);

  video.currentTime = 8.1;
  video.dispatchEvent(new window.Event("timeupdate"));
  assert.equal(skipBtn.classList.contains("delayed-hide"), false);
  assert.equal(app.state.phase, "video");
});

test("post-quiz progress bar shows Accomplished on report1 and 1/3-3/3 booking progress afterwards", () => {
  const { document, app } = mountQuiz("?reel=r01&dev=1");
  app.state.answers.yesNo = { q2_1: "yes" };
  app.state.paidLocked = true;
  const label = () => document.getElementById("progLabel").textContent;
  const fillW = () => document.getElementById("progFill").style.width;

  app.goStep("report1", "panel");
  assert.equal(label(), "✓ 已完成自測");
  assert.equal(fillW(), "100%");

  app.goStep("offline_flow", "panel");
  assert.equal(label(), "預約進度 1/3");
  assert.equal(fillW(), "34%");

  app.goStep("booking", "panel");
  assert.equal(label(), "預約進度 2/3");
  assert.equal(fillW(), "68%");

  app.goStep("booking_done", "panel");
  assert.equal(label(), "預約進度 3/3");
  assert.equal(fillW(), "90%");

  app.goStep("post_whatsapp", "panel");
  assert.equal(label(), "待 WhatsApp 確認");
  assert.equal(fillW(), "95%");
});

test("after WhatsApp booking is sent, user enters terminal state with read-only report_anchor and follow-up CTA (no re-booking loop)", () => {
  const { document, app } = mountQuiz("?reel=r01");
  app.state.answers.yesNo = { q2_1: "yes" };
  app.state.paidLocked = true;
  app.state.bookingSent = true;

  // Trying to go back to booking or report1 redirects to terminal post_whatsapp
  app.goStep("booking", "panel");
  assert.equal(app.state.step, "post_whatsapp");
  assert.match(document.getElementById("panelFooter").textContent, /重溫我的 4 軸分析報告/);
  assert.match(document.getElementById("panelFooter").textContent, /未收到回覆/);
  assert.doesNotMatch(document.getElementById("panelFooter").textContent, /修改意向預約/);

  // Opening report_anchor shows read-only report with no booking CTA
  app.goStep("report_anchor", "panel");
  assert.equal(app.state.step, "report_anchor");
  assert.equal(document.getElementById("progLabel").textContent, "報告存檔頁");
  assert.match(document.getElementById("panelFooter").textContent, /返回預約終點頁/);
  assert.doesNotMatch(document.getElementById("panelFooter").textContent, /線下見面流程/);
});

test("report1 has no premature group CTA; booking has lowlight decline link with granular funnel tracking", () => {
  const { document, app } = mountQuiz("?reel=r01");
  app.state.answers.yesNo = { q2_1: "yes" };
  app.state.paidLocked = true;

  app.goStep("report1", "panel");
  assert.doesNotMatch(document.getElementById("panelBody").textContent, /暫未預約/);

  app.goStep("booking", "panel");
  const lowlightBtn = document.querySelector(".link-lowlight");
  assert.ok(lowlightBtn);
  assert.match(lowlightBtn.textContent, /暫時未想預約/);
  lowlightBtn.click();
  assert.equal(app.state.step, "group_exit");

  const events = app.tracker.getLogs().map(l => l.event);
  assert.ok(events.includes("step_report1_panel"));
  assert.ok(events.includes("step_booking_panel"));
  assert.ok(events.includes("booking_decline_to_group"));
});
