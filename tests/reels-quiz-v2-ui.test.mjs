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
  assert.equal(getEffectiveDuration("03-q2-metabolic", 9.0), 4.3);
  assert.equal(getEffectiveDuration("04-q3-mito", 8.8), 7.1);
  assert.equal(getEffectiveDuration("05-q4-gut", 8.7), 6.7);
  assert.equal(getEffectiveDuration("06-q5-meds", 9.0), 7.4);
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

test("Yes/No single-card flow advances item by item and supports undo", () => {
  const { document, app } = mountQuiz("?reel=r01&dev=1");
  app.goStep("q2", "panel");
  assert.match(document.getElementById("panelBody").textContent, /第 1 \/ 4 句/);
  app.answerYesNo("q2_1", true, true);
  assert.equal(app.state.answers.yesNo.q2_1, true);
  assert.equal(app.state.ynIndex, 1);
  assert.match(document.getElementById("panelBody").textContent, /第 2 \/ 4 句/);

  app.prevYesNoItem();
  assert.equal(app.state.ynIndex, 0);
  assert.match(document.getElementById("panelBody").textContent, /第 1 \/ 4 句/);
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
