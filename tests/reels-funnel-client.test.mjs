import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { JSDOM } from "jsdom";

function browser({ beacon = () => true, storage = new Map() } = {}) {
  const requests = [];
  return {
    requests, Blob, crypto: { randomUUID },
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    navigator: { sendBeacon: (url, body) => { requests.push({ url, body }); return beacon(); } },
    fetch: async (url, options) => { requests.push({ url, ...options }); return { ok: true }; },
  };
}

async function tracker(window, options = {}) {
  const { createFunnelTracker } = await import("../reels-quiz/funnel.mjs");
  return createFunnelTracker({ day: "01", axis: "metabolic", params: new URLSearchParams("src=instagram"), ...options }, window);
}

test("the anonymous tab session survives reloads and keeps each Day/Axis attributable", async () => {
  const storage = new Map();
  const first = browser({ storage });
  const reload = browser({ storage });
  (await tracker(first))("page_view");
  (await tracker(reload, { params: new URLSearchParams("src=visitor@example.test") }))("q1_enter");
  (await tracker(reload, { day: "02" }))("page_view");
  (await tracker(reload))("page_view");
  const landed = JSON.parse(await first.requests[0].body.text());
  const question = JSON.parse(await reload.requests[0].body.text());
  const anotherEntry = JSON.parse(await reload.requests[1].body.text());
  const originalEntry = JSON.parse(await reload.requests[2].body.text());
  assert.equal(first.requests[0].url, "/api/track");
  assert.equal(first.requests[0].body.type, "application/json");
  assert.match(landed.session_key, /^[0-9a-f-]{36}$/);
  assert.deepEqual(landed, {
    session_key: landed.session_key, event_name: "page_view", day: "01", axis: "metabolic", entry_id: "", src: "instagram", device_type: "mobile",
  });
  assert.equal(question.session_key, landed.session_key);
  assert.equal(question.src, "");
  assert.notEqual(anotherEntry.session_key, landed.session_key);
  assert.equal(originalEntry.session_key, landed.session_key);
  assert.equal(anotherEntry.day, "02");
});

test("dev mode skips tracking and a failed beacon falls back to keepalive fetch", async () => {
  const dev = browser();
  (await tracker(dev, { devMode: true }))("page_view");
  assert.deepEqual(dev.requests, []);
  const styledDev = browser();
  styledDev.document = { body: { classList: { contains: name => name === "dev-mode" } } };
  (await tracker(styledDev))("page_view");
  assert.deepEqual(styledDev.requests, []);
  const blocked = browser({ beacon: () => false });
  (await tracker(blocked))("page_view");
  assert.equal(blocked.requests.length, 2);
  const fallback = blocked.requests[1];
  assert.equal(fallback.url, "/api/track");
  assert.equal(fallback.keepalive, true);
  assert.equal(fallback.method, "POST");
  assert.equal(JSON.parse(fallback.body).session_key, JSON.parse(await blocked.requests[0].body.text()).session_key);
});

test("a return after the inactivity window starts a new anonymous visit in the same tab", async () => {
  const oldKey = randomUUID();
  const storage = new Map([["hd_reels_funnel_sid_v1", JSON.stringify({
    "01:metabolic": { key: oldKey, seenAt: Date.now() - 49 * 60 * 60 * 1000 },
  })]]);
  const window = browser({ storage });
  (await tracker(window))("page_view");
  const event = JSON.parse(await window.requests[0].body.text());
  assert.notEqual(event.session_key, oldKey);
  assert.equal(JSON.parse(storage.get("hd_reels_funnel_sid_v1"))["01:metabolic"].key, event.session_key);
});

test("video milestones use the existing threshold and question submission requires an answer", async () => {
  const root = new URL("../reels-quiz/", import.meta.url);
  const [markup, script, quizData, funnel] = await Promise.all([
    readFile(new URL("index.html", root), "utf8"), readFile(new URL("quiz.mjs", root), "utf8"),
    import("../reels-quiz/quiz-data.mjs"), import("../reels-quiz/funnel.mjs"),
  ]);
  const dom = new JSDOM(markup, { url: "https://example.test/reels-quiz/", runScripts: "outside-only" });
  try {
    const window = dom.window;
    const video = window.document.getElementById("duncanVideo");
    Object.assign(video, { load() {}, pause() {}, play() { return Promise.resolve(); } });
    const events = [];
    window.fetch = async (url, { body }) => { events.push(JSON.parse(body).event_name); return { ok: true }; };
    Object.assign(window, quizData, funnel, {
      createFunnelTracker: options => funnel.createFunnelTracker(options, window),
    });
    window.eval(script.replace(/^import [\s\S]*? from "[^"]+";\n/gm, ""));
    const cta = window.document.getElementById("skipVideoBtn");
    const tick = () => video.dispatchEvent(new window.Event("timeupdate"));
    Object.defineProperty(video, "duration", { value: 10 });
    window.document.getElementById("startPlayBtn").click();
    video.currentTime = 2.9;
    tick();
    assert.deepEqual(events, ["page_view", "welcome_play"]);
    assert.ok(cta.classList.contains("delayed-hide"));
    video.currentTime = 3;
    tick();
    assert.ok(!cta.classList.contains("delayed-hide"));
    assert.deepEqual(events, ["page_view", "welcome_play"]);
    video.currentTime = 9;
    tick();
    assert.deepEqual(events, ["page_view", "welcome_play", "welcome_video_done"]);
    cta.click();
    assert.equal(window.state.step, "q1");
    assert.deepEqual(events, ["page_view", "welcome_play", "welcome_video_done", "q1_enter"]);
    video.currentTime = 9;
    tick();
    cta.click();
    window.submitQuestion("q1");
    assert.equal(events.at(-1), "q1_video_done");
    window.pickSingle("q1", quizData.AXES_META.metabolic.q1Opts[0].val);
    window.submitQuestion("q1");
    assert.equal(events.at(-1), "q1_submit");
    assert.equal(window.state.step, "q2");
  } finally {
    dom.window.close();
  }
});
