import { test } from "node:test";
import assert from "node:assert/strict";
import { DAY_TO_AXIS, REEL_TO_AXIS, AXES_META, QUESTIONS, evaluateAxes, computeBMI, buildBookingDates, hasRedFlags, resolveQuizEntry } from "../reels-quiz/quiz-data.mjs";

test("all 30 reels use the four filmed entry variants and resolveQuizEntry supports ?reel, ?day, and ?axis", () => {
  assert.equal(Object.keys(DAY_TO_AXIS).length, 30);
  assert.deepEqual([...new Set(Object.values(DAY_TO_AXIS))].sort(), Object.keys(AXES_META).sort());
  assert.equal(DAY_TO_AXIS["05"], "dual");
  assert.equal(DAY_TO_AXIS["16"], "mito");
  assert.equal(REEL_TO_AXIS.r10, "dual");
  assert.equal(REEL_TO_AXIS.s_nocturia, "mito");
  assert.equal(resolveQuizEntry(new URLSearchParams("day=10")).axis, "gut");
  assert.equal(resolveQuizEntry(new URLSearchParams("reel=r10")).axis, "dual");
  assert.equal(resolveQuizEntry(new URLSearchParams("reel=s_nocturia")).axis, "mito");
  assert.equal(resolveQuizEntry(new URLSearchParams("reel=r10&axis=metabolic")).axis, "metabolic");
});

test("evaluateAxes uses fair 4-axis base weights, prevents entry bias override, and flags zero-signal", () => {
  const answers = { q1: AXES_META.gut.q1Opts[0].val, q2: [QUESTIONS.q2.opts[0].val] };
  const result = evaluateAxes("gut", answers);
  assert.equal(result.winnerId, "gut");
  assert.equal(result.confirmedCount, 1);
  assert.equal(result.isLowSignal, false);
  assert.equal(Object.values(result.ratios).reduce((a, b) => a + b, 0), 100);

  // Entry via metabolic with 0 metabolic symptoms vs 3 gut symptoms -> gut must win
  const overrideRes = evaluateAxes("metabolic", {
    q1: AXES_META.metabolic.q1Opts[0].val,
    q2: ["以上皆無"],
    q4: [QUESTIONS.q4.opts[0].val, QUESTIONS.q4.opts[1].val, QUESTIONS.q4.opts[2].val],
  });
  assert.equal(overrideRes.winnerId, "gut");

  // All-none answers trigger isLowSignal protection
  const lowRes = evaluateAxes("metabolic", {
    q1: "唔肯定",
    q2: ["以上皆無"],
    q3: ["以上皆無"],
    q4: ["以上皆無"],
    q5: ["沒有食長期處方西藥"],
  });
  assert.equal(lowRes.confirmedCount, 0);
  assert.equal(lowRes.isLowSignal, true);

  assert.equal(computeBMI(170, 70).bmi, 24.2);
  assert.equal(computeBMI(95, 70), null);
});

test("red flags are detected independently of the current step", () => {
  assert.equal(hasRedFlags({ q6: [QUESTIONS.q6.opts[0].val] }), true);
  assert.equal(hasRedFlags({ q6: [QUESTIONS.q6.opts.at(-1).val] }), false);
});

test("booking is based on Hong Kong time with 36 hours lead and no Sundays", () => {
  const dates = buildBookingDates(new Date("2026-11-19T20:30:00.000Z"));
  assert.equal(dates.length, 9);
  assert.equal(dates[0].iso, "2026-11-23");
  assert.ok(dates.every(({ weekday }) => weekday !== "星期日"));
});
