# ReelQuiz V2 Pre-production Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone Pre-production prototype at `/reels-quiz-v2/` that preserves all V1 capabilities (16 existing MP4 clips, 4-axis report, BMI, red-flag stop, 4-district booking, WhatsApp handoff, `?dev=1` toolbar) while adding V2's dynamic Reels registry, software clip-end trimming, 17-item senior-friendly single-card Yes/No flow, and meeting consent gate.

**Architecture:** All V2 files live in `reels-quiz-v2/` as zero-build ES modules + vanilla CSS, reusing `/demo/reels-quiz/media/` MP4s and leaving V1 (`reels-quiz/`), `/api/submit`, `/api/track`, and PostgreSQL completely untouched. Submissions and funnel events are simulated locally in memory/`sessionStorage` with a `?dev=1` inspector.

**Tech Stack:** Vanilla ES Modules (`.mjs`), HTML5 Video, CSS3 (mobile-first `safe-area-inset`), Node 22 built-in test runner (`node:test`, `node:assert/strict`), `jsdom`.

**Spec:** `docs/superpowers/specs/2026-12-05-reels-quiz-v2-prototype-design.md`

## Global Constraints

- Zero modifications to `reels-quiz/`, `api/`, `server/`, or `/demo/reels-quiz/media/*.mp4`.
- Reuse all 16 existing MP4 clips via `/demo/reels-quiz/media/<clip>.mp4`; apply frontend `clipEndSec` soft-trimming on `03-q2-metabolic` (`4.3`), `04-q3-mito` (`7.1`), `05-q4-gut` (`6.7`), `06-q5-meds` (`7.4`), and full playback on `07-q6-safety`.
- Never provide a "skip video" shortcut during mandatory video playback; CTA reveals only near `effectiveDuration`.
- Never mention specific store addresses or names; use the 4 districts (`灣仔`, `荃灣`, `屯門`, `觀塘`) with "會面地區" wording.
- Every Q2–Q6 item (17 total) must be answered explicitly with「有」or「冇」; no「以上皆無」shortcut.
- All existing V1 tests (`npm test`) and production build (`npm run build`) must continue to pass.

## Review Focus

- **Unknown or malformed URL parameters** (`?reel=invalid`, `?day=99`, `?axis=foo`): must gracefully fall back to default entry (`r01` / `metabolic`) without throwing.
- **Software clip-end trimming with playback speed changes (1.5x / 2x) or replay**: `timeupdate` must fire `videoReachedEnd()` once at `clipEndSec`, pause cleanly, and reset properly on replay.
- **Accidental tap on Yes/No card**: tapping「← 改返上一句」from item 2 returns to item 1 with previous answer editable; tapping it on item 1 returns cleanly to the step's video or previous step without corrupting state.
- **Red-flag safety stop integrity**: answering「有」to any of the 3 Q6 items must block access to `q7`, `review`, `checkout`, and `report1` (including after `sessionStorage` restore) and route to `safety_stop` (`08-safety-stop`).
- **Meeting consent gate enforcement**: attempting to unlock report in `checkout` without checking the meeting consent box must block submission and display a clear inline reminder, even when all contact/BMI fields are valid.

---

### Task 1: Dynamic Reels Registry (`reels-quiz-v2/reels-registry.mjs`)

**Files:**
- Create: `reels-quiz-v2/reels-registry.mjs`
- Test: `tests/reels-quiz-v2-registry.test.mjs`

**Interfaces:**
- Produces:
  - `REELS_REGISTRY`: `ReadonlyArray<{ id: string, day?: string, axis: "metabolic" | "mito" | "gut" | "dual", category: string, title: string, hookHint: string }>`
  - `resolveEntry(searchParams: URLSearchParams | string)`: returns `{ reelId: string, day: string, axis: "metabolic" | "mito" | "gut" | "dual", title: string, hookHint: string, sourceType: "reel" | "live" | "axis" | "default" }`

- [ ] **Step 1: Write the failing test**

Create `tests/reels-quiz-v2-registry.test.mjs`:

```javascript
import { test } from "node:test";
import assert from "node:assert/strict";
import { REELS_REGISTRY, resolveEntry } from "../reels-quiz-v2/reels-registry.mjs";

test("registry maps all 30 new Reels and 9 Live clips to valid axes", () => {
  const validAxes = new Set(["metabolic", "mito", "gut", "dual"]);
  const reels = REELS_REGISTRY.filter(r => /^r\d{2}$/.test(r.id));
  const lives = REELS_REGISTRY.filter(r => /^live\d{2}$/.test(r.id));
  assert.equal(reels.length, 30);
  assert.equal(lives.length, 9);
  assert.ok(REELS_REGISTRY.every(r => validAxes.has(r.axis) && r.title && r.hookHint));
});

test("resolveEntry aligns new 30 Reels axes and supports ?reel, ?day, ?axis priority", () => {
  assert.equal(resolveEntry("?reel=r01").axis, "metabolic");
  assert.equal(resolveEntry("?reel=r10").axis, "dual");
  assert.equal(resolveEntry("?reel=r17").axis, "mito");
  assert.equal(resolveEntry("?reel=r26").axis, "metabolic");
  assert.equal(resolveEntry("?reel=r28").axis, "mito");
  assert.equal(resolveEntry("?day=12").axis, "dual");
  assert.equal(resolveEntry("?day=12&axis=gut").axis, "gut");
  assert.equal(resolveEntry("?reel=live03").sourceType, "live");
});

test("resolveEntry falls back safely on unknown or malformed params", () => {
  const fallback = resolveEntry("?reel=nonexistent&day=99&axis=bogus");
  assert.equal(fallback.reelId, "r01");
  assert.equal(fallback.axis, "metabolic");
  assert.equal(fallback.sourceType, "default");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/reels-quiz-v2-registry.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `reels-quiz-v2/reels-registry.mjs`.

- [ ] **Step 3: Implement `reels-quiz-v2/reels-registry.mjs`**

Implement `REELS_REGISTRY` with:
- `r01`–`r09` (`day: "01"`–`"09"`, `axis: "metabolic"`, category `"三高"`)
- `r10`–`r16` (`day: "10"`–`"16"`, `axis: "dual"`, category `"用藥"`)
- `r17`–`r24` (`day: "17"`–`"24"`, `axis: "mito"`, category `"肌少"`)
- `r25`, `r27`, `r28`, `r30` (`axis: "mito"`) and `r26`, `r29` (`axis: "metabolic"`) (category `"線粒體／代謝"`)
- `live01`–`live09` (covering the 4 axes with Live-specific `hookHint`, e.g., `"由直播精華進入：先花 2 分鐘梳理你目前最迫切的健康主軸"`)
Implement `resolveEntry(searchParams)` with priority: valid `?reel=` → valid `?axis=` (optionally paired with `?day=`) → valid `?day=` → default `r01` / `metabolic`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/reels-quiz-v2-registry.test.mjs`
Expected: PASS (3/3 tests).

- [ ] **Step 5: Commit**

```bash
git add reels-quiz-v2/reels-registry.mjs tests/reels-quiz-v2-registry.test.mjs
git commit -m "feat(reels-quiz-v2): add dynamic Reels and Live entry registry"
```

---

### Task 2: V2 Question Bank, Clip Trim Config & Scoring (`reels-quiz-v2/quiz-v2-data.mjs`)

**Files:**
- Create: `reels-quiz-v2/quiz-v2-data.mjs`
- Test: `tests/reels-quiz-v2-data.test.mjs`

**Interfaces:**
- Produces:
  - `AXES_META`: 4 axes (`metabolic`, `mito`, `gut`, `dual`) with `id`, `name`, `color`, `clip`, `q1Title`, `q1Opts`, `why`
  - `YES_NO_GROUPS`: `{ q2, q3, q4, q5, q6 }` where each group has `{ id, clip, clipEndSec, badge, groupTitle, axisKey, items: Array<{ id, text, short, isDanger?, crossAxis? }> }` totaling 17 items (4+4+3+3+3)
  - `Q7_GOAL`: `{ id: "q7", clip: "09-q7-goal", badge: "問題 7 / 7", title, opts }`
  - `CLIP_TRIM_SECONDS`: `{ "03-q2-metabolic": 4.3, "04-q3-mito": 7.1, "05-q4-gut": 6.7, "06-q5-meds": 7.4 }`
  - `DISTRICTS`: `["灣仔", "荃灣", "屯門", "觀塘"]`
  - `AGE_RANGES`, `GENDERS`, `OFFLINE_STEPS`
  - `evaluateAxesV2(axis: string, answers: { q1: string, yesNo: Record<string, boolean> })`: returns `{ winnerId, winner, ratios, sortedIds, confirmedCount, confirmedByGroup }`
  - `hasRedFlagsV2(answers: { yesNo: Record<string, boolean> })`: returns `boolean`
  - `computeBMI(heightCm, weightKg)` and `buildBookingDates(now)`

- [ ] **Step 1: Write the failing test**

Create `tests/reels-quiz-v2-data.test.mjs`:

```javascript
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AXES_META, CLIP_TRIM_SECONDS, DISTRICTS, YES_NO_GROUPS, Q7_GOAL,
  evaluateAxesV2, hasRedFlagsV2, computeBMI, buildBookingDates,
} from "../reels-quiz-v2/quiz-v2-data.mjs";

test("Q2-Q6 has exactly 17 high-signal Yes/No items and correct clip trim points", () => {
  const counts = Object.fromEntries(
    Object.entries(YES_NO_GROUPS).map(([k, g]) => [k, g.items.length]),
  );
  assert.deepEqual(counts, { q2: 4, q3: 4, q4: 3, q5: 3, q6: 3 });
  assert.equal(CLIP_TRIM_SECONDS["03-q2-metabolic"], 4.3);
  assert.equal(CLIP_TRIM_SECONDS["04-q3-mito"], 7.1);
  assert.equal(CLIP_TRIM_SECONDS["05-q4-gut"], 6.7);
  assert.equal(CLIP_TRIM_SECONDS["06-q5-meds"], 7.4);
  assert.equal(CLIP_TRIM_SECONDS["07-q6-safety"], undefined);
  assert.deepEqual(DISTRICTS, ["灣仔", "荃灣", "屯門", "觀塘"]);
  assert.equal(Q7_GOAL.opts.length, 5);
});

test("evaluateAxesV2 sums ratios to 100 and counts confirmed signals accurately", () => {
  const yesNo = {
    q2_1: true, q2_2: true, q2_3: false, q2_4: false,
    q3_1: true, q3_2: false, q3_3: false, q3_4: false,
    q4_1: false, q4_2: false, q4_3: false,
    q5_1: true, q5_2: false, q5_3: false,
    q6_1: false, q6_2: false, q6_3: false,
  };
  const res = evaluateAxesV2("metabolic", { q1: AXES_META.metabolic.q1Opts[0].val, yesNo });
  const total = Object.values(res.ratios).reduce((a, b) => a + b, 0);
  assert.equal(total, 100);
  assert.equal(res.winnerId, "metabolic");
  assert.equal(res.confirmedCount, 4);
  assert.equal(res.confirmedByGroup.q2.length, 2);
});

test("hasRedFlagsV2 triggers if any of the 3 Q6 items is true", () => {
  assert.equal(hasRedFlagsV2({ yesNo: { q6_1: false, q6_2: false, q6_3: false } }), false);
  assert.equal(hasRedFlagsV2({ yesNo: { q6_1: false, q6_2: true, q6_3: false } }), true);
});

test("computeBMI and buildBookingDates preserve Hong Kong standards", () => {
  assert.equal(computeBMI(170, 70).bmi, 24.2);
  assert.equal(computeBMI(95, 70), null);
  const dates = buildBookingDates(new Date("2026-11-19T20:30:00.000Z"));
  assert.equal(dates.length, 9);
  assert.ok(dates.every(d => d.weekday !== "星期日"));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/reels-quiz-v2-data.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Implement `reels-quiz-v2/quiz-v2-data.mjs`**

Implement all exported constants and functions matching the exact 17 Yes/No questions, `CLIP_TRIM_SECONDS`, `DISTRICTS`, `OFFLINE_STEPS`, `evaluateAxesV2` (entry axis `+4`, non-uncertain Q1 `+3`, each Q2–Q5 `true` item `+3` to its primary axis plus `+1` cross-axis for `q5_1`→`metabolic`, `q5_2`→`mito`, `q5_3`→`gut`), `hasRedFlagsV2`, `computeBMI`, and `buildBookingDates`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/reels-quiz-v2-data.test.mjs`
Expected: PASS (4/4 tests).

- [ ] **Step 5: Commit**

```bash
git add reels-quiz-v2/quiz-v2-data.mjs tests/reels-quiz-v2-data.test.mjs
git commit -m "feat(reels-quiz-v2): add 17-item Yes/No question bank, trim points, and scoring"
```

---

### Task 3: V2 HTML Shell & Senior-Friendly Single-Card CSS (`reels-quiz-v2/index.html`, `reels-quiz-v2/quiz-v2.css`)

**Files:**
- Create: `reels-quiz-v2/index.html`
- Create: `reels-quiz-v2/quiz-v2.css`

**Interfaces:**
- Produces DOM hooks consumed by `reels-quiz-v2/quiz-v2.mjs`:
  - `#videoLayer`, `#duncanVideo`, `#videoControls`, `#startPlayBtn`, `#videoStatus`, `#muteVideoBtn`, `#speedVideoBtn`, `#skipVideoBtn`
  - `#glassPanel`, `#stepBadge`, `#panelTitle`, `#panelBody`, `#panelFooter`
  - `#progFill`, `#progTrack`, `#protoBanner`
  - Dev toolbar (`body.dev-mode`): `#themeBtn`, `#localVideoInput`, `#reelJumpSel`, `#axisJumpSel`, `#quickJumpSel`, `#mockLogBtn`, `#mockLogDrawer`

- [ ] **Step 1: Create `reels-quiz-v2/index.html`**

Create the 9:16 mobile-first stage preserving V1's structure (`video-layer`, `hud-top`, `video-only-controls`, `glass-panel`), adding:
- Subtle Pre-production prototype ribbon (`#protoBanner`: `"Pre-production 原型預覽 · 資料僅存本機"`)
- `#reelJumpSel` and `#mockLogBtn` inside `.hud-row` (`?dev=1`)
- `<link rel="stylesheet" href="/reels-quiz-v2/quiz-v2.css" />`
- `<script type="module" src="/reels-quiz-v2/quiz-v2.mjs"></script>`

- [ ] **Step 2: Create `reels-quiz-v2/quiz-v2.css`**

Build on V1's light/dark theme tokens and glass-panel layout, adding senior-friendly V2 components:
- `.yn-stage`: zero-scroll centered single-card container inside `.panel-body`
- `.yn-progress`: clear pill indicator (`第 2 / 4 句`) + micro-dots
- `.yn-question`: `22px`–`24px` bold (`line-height: 1.45`), high contrast (`var(--ink-main)`)
- `.yn-actions`: two oversized side-by-side buttons (`min-height: 84px`, `font-size: 24px`, `border-radius: 20px`) for **「✓ 有」** (teal accent) and **「✕ 冇」** (neutral slate) with instant active/selected feedback
- `.consent-gate`: highlighted bordered card in Checkout with oversized `26px` checkbox and bold meeting-consent text
- `.confirmed-banner`: warm summary badge in Review (`你剛才親手確認了 N 項身體訊號`)
- `env(safe-area-inset-bottom)` padding on `.panel-footer` and `.skip-video-bar` so mobile Safari/Chrome toolbars never overlap buttons.

- [ ] **Step 3: Verify HTML and CSS exist and are valid**

Run: `node -e "import('node:fs').then(fs => { const h = fs.readFileSync('reels-quiz-v2/index.html','utf8'); if (!h.includes('quiz-v2.mjs') || !h.includes('reelJumpSel')) process.exit(1); console.log('HTML OK'); })"`
Expected: `HTML OK`

- [ ] **Step 4: Commit**

```bash
git add reels-quiz-v2/index.html reels-quiz-v2/quiz-v2.css
git commit -m "feat(reels-quiz-v2): add V2 HTML shell and senior-friendly single-card CSS"
```

---

### Task 4: V2 Interactive State Machine, Soft-Trimmed Video & Integration Tests (`reels-quiz-v2/quiz-v2.mjs`)

**Files:**
- Create: `reels-quiz-v2/quiz-v2.mjs`
- Test: `tests/reels-quiz-v2-ui.test.mjs`

**Interfaces:**
- Consumes:
  - `REELS_REGISTRY`, `resolveEntry` from `./reels-registry.mjs`
  - `AXES_META`, `CLIP_TRIM_SECONDS`, `DISTRICTS`, `AGE_RANGES`, `GENDERS`, `OFFLINE_STEPS`, `YES_NO_GROUPS`, `Q7_GOAL`, `evaluateAxesV2`, `hasRedFlagsV2`, `computeBMI`, `buildBookingDates` from `./quiz-v2-data.mjs`
- Produces:
  - Exported pure helpers for testing: `getEffectiveDuration(clipKey, rawDuration)`, `createMockTracker(storage)`
  - Full interactive flow mounted on DOM (`welcome` → `q1` → `q2..q6` single-card Yes/No with `ynIndex` → `safety_stop` if Q6 red flag → `q7` → `review` → `checkout` with meeting consent gate → `report1` → `offline_flow` → `booking` with 4 districts → `booking_done` WhatsApp → `post_whatsapp`).

- [ ] **Step 1: Write the failing test**

Create `tests/reels-quiz-v2-ui.test.mjs` using `jsdom` to test:
1. `getEffectiveDuration("03-q2-metabolic", 9.0)` returns `4.3` (trimmed), while `getEffectiveDuration("07-q6-safety", 9.5)` returns `9.5` (full), and `getEffectiveDuration("03-q2-metabolic", 3.0)` returns `3.0` (never exceeds raw duration).
2. Yes/No single-card flow: renders one question at a time, tapping「有」records `true` and advances `ynIndex`, tapping「← 改返上一句」decrements `ynIndex` cleanly.
3. Answering「有」on any Q6 item routes to `safety_stop` instead of `q7`.
4. Checkout blocks unlock when `meetingConsent` is `false` and unlocks `report1` via local mock when `meetingConsent` is `true` and fields are valid.
5. Booking displays the 4 districts (`灣仔`, `荃灣`, `屯門`, `觀塘`) with "會面地區" wording and no store names.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/reels-quiz-v2-ui.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `reels-quiz-v2/quiz-v2.mjs`.

- [ ] **Step 3: Implement `reels-quiz-v2/quiz-v2.mjs`**

Implement:
- `getEffectiveDuration(clipKey, rawDuration)` and `timeupdate` enforcement: when `videoEl.currentTime >= effectiveDuration - 0.05` (or `ended`), pause video if trimmed and call `videoReachedEnd()` once.
- `welcome` overlay hint showing the resolved Reel/Live `hookHint` subtly above controls when applicable.
- Single-card Yes/No renderer for `q2`–`q6` (`state.ynIndex`) with 180ms visual confirmation before auto-advance, plus `prevYesNoItem()` undo button.
- `review` showing total confirmed signal count (`你剛才親手確認了 N 項身體訊號`) and grouped chips of all `true` answers, with edit jump back to any group.
- `checkout` with V1 contact/BMI fields + mandatory `meetingConsent` checkbox gate.
- Local mock submission & mock funnel log (`createMockTracker`) viewable in `?dev=1` drawer (`#mockLogDrawer`), zero network calls to `/api/submit` or `/api/track`.
- Guarded DOM bootstrap (`if (typeof document !== "undefined" && document.getElementById("duncanVideo"))`) so pure helpers can be imported directly in Node tests.

- [ ] **Step 4: Run all tests and production build**

Run: `node --test tests/reels-quiz-v2-ui.test.mjs && npm test && npm run build`
Expected: All V2 tests PASS, all existing V1 tests PASS, and `dist/reels-quiz-v2/index.html` is generated cleanly.

- [ ] **Step 5: Commit**

```bash
git add reels-quiz-v2/quiz-v2.mjs tests/reels-quiz-v2-ui.test.mjs
git commit -m "feat(reels-quiz-v2): implement V2 state machine, soft-trimmed playback, Yes/No flow, and consent gate"
```
