import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { getEffectiveDuration, createMockTracker, initQuizV2 } from "../reels-quiz-v2/quiz-v2.mjs";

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

test("getEffectiveDuration trims Q2-Q5 clips and leaves Q6 untouched", () => {
  assert.equal(getEffectiveDuration("03-q2-metabolic", 9.0), 4.7);
  assert.equal(getEffectiveDuration("04-q3-mito", 8.8), 7.5);
  assert.equal(getEffectiveDuration("05-q4-gut", 8.7), 7.1);
  assert.equal(getEffectiveDuration("06-q5-meds", 9.0), 7.8);
  assert.equal(getEffectiveDuration("07-q6-safety", 9.5), 9.5);
  assert.equal(getEffectiveDuration("03-q2-metabolic", 3.0), 3.0);
});

test("createMockTracker records unique funnel events without network calls", () => {
  const tracker = createMockTracker();
  tracker.track("page_view", { reelId: "r10", axis: "dual" });
  tracker.track("page_view", { reelId: "r10", axis: "dual" });
  tracker.track("q1_submit", { reelId: "r10", axis: "dual" });
  assert.equal(tracker.getLogs().length, 2);
  assert.equal(tracker.getLogs()[0].event, "page_view");
});

test("Yes/No/Unsure single-card flow advances item by item and supports undo", () => {
  const { document, app } = mountQuiz("?reel=r01&dev=1");
  app.goStep("q2", "panel");
  assert.match(document.getElementById("panelBody").textContent, /第 1 \/ 4 句/);
  assert.match(document.getElementById("panelBody").textContent, /中任何一項即揀「有」/);
  assert.match(document.getElementById("panelBody").textContent, /唔清楚/);
  app.answerYesNo("q2_1", true, true);
  assert.equal(app.state.answers.yesNo.q2_1, "yes");
  assert.equal(app.state.ynIndex, 1);
  assert.match(document.getElementById("panelBody").textContent, /第 2 \/ 4 句/);

  app.answerYesNo("q2_2", "unsure", true);
  assert.equal(app.state.answers.yesNo.q2_2, "unsure");
  assert.equal(app.state.ynIndex, 2);

  app.prevYesNoItem();
  assert.equal(app.state.ynIndex, 1);
  assert.match(document.getElementById("panelBody").textContent, /第 2 \/ 4 句/);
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

test("report1 displays low-signal preventive message and unsure report reminder", () => {
  const { document, app } = mountQuiz("?reel=r01&dev=1");
  app.state.paidLocked = true;
  app.state.answers = { q1: "唔肯定", yesNo: {}, q7: "goal" };
  app.goStep("report1", "panel");
  assert.match(document.getElementById("panelTitle").textContent, /暫未見明顯高負荷訊號/);

  app.state.answers = { q1: "唔肯定", yesNo: { q2_2: "unsure", q5_2: "unsure" }, q7: "goal" };
  app.goStep("report1", "panel");
  assert.match(document.getElementById("panelTitle").textContent, /2 項待核對/);
  assert.match(document.getElementById("panelBody").textContent, /驗身報告同藥袋/);
});

test("booking uses 4 districts with 會面地區 wording and no store names", () => {
  const { document, app } = mountQuiz("?reel=r10&dev=1");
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

test("trimmed clip timeupdate pauses at clipEndSec, ignores seeking, and preserves playback rate on loadedmetadata", () => {
  const { window, document, app } = mountQuiz("?reel=r01&dev=1");
  const video = document.getElementById("duncanVideo");
  let pauseCalls = 0;
  video.pause = () => { pauseCalls += 1; };
  Object.defineProperty(video, "duration", { configurable: true, value: 9.0 });

  app.goStep("q2", "video");
  document.getElementById("speedVideoBtn").click(); // 1 -> 1.5x
  assert.equal(video.defaultPlaybackRate, 1.5);
  video.playbackRate = 1.0; // simulate Safari resetting rate on clip load
  video.dispatchEvent(new window.Event("loadedmetadata"));
  assert.equal(video.playbackRate, 1.5);

  // Seeking past clipEndSec must not falsely end playback
  Object.defineProperty(video, "seeking", { configurable: true, value: true });
  video.currentTime = 5.0;
  video.dispatchEvent(new window.Event("timeupdate"));
  assert.equal(pauseCalls, 0);
  assert.equal(document.getElementById("skipVideoBtn").classList.contains("delayed-hide"), true);

  // Normal playback reaching 4.7s pauses cleanly and auto-reveals clear-video Yes/No dock
  Object.defineProperty(video, "seeking", { configurable: true, value: false });
  video.currentTime = 4.7;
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
