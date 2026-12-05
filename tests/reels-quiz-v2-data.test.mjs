import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AXES_META, CLIP_TRIM_SECONDS, DISTRICTS, YES_NO_GROUPS, Q7_GOAL,
  evaluateAxesV2, hasRedFlagsV2, computeBMI, buildBookingDates,
} from "../reels-quiz-v2/quiz-v2-data.mjs";

test("Q2-Q6 has exactly 18 high-signal items (4-4-3-4-3 with standalone blood thinner) and correct clip trim points", () => {
  const counts = Object.fromEntries(
    Object.entries(YES_NO_GROUPS).map(([k, g]) => [k, g.items.length]),
  );
  assert.deepEqual(counts, { q2: 4, q3: 4, q4: 3, q5: 4, q6: 3 });
  assert.match(YES_NO_GROUPS.q5.items[2].text, /薄血藥/);
  assert.equal(CLIP_TRIM_SECONDS["03-q2-metabolic"], 4.7);
  assert.equal(CLIP_TRIM_SECONDS["04-q3-mito"], 7.5);
  assert.equal(CLIP_TRIM_SECONDS["05-q4-gut"], 7.1);
  assert.equal(CLIP_TRIM_SECONDS["06-q5-meds"], 7.8);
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

test("evaluateAxesV2 normalizes 3-item vs 4-item axes fairly and prevents entry bias override", () => {
  // User entered via metabolic (Q1 answered), answered NO to all Q2 metabolic items,
  // but answered YES to 2/3 gut items -> gut (1+8=9) must beat metabolic (1+2+2=5)
  const res1 = evaluateAxesV2("metabolic", {
    q1: AXES_META.metabolic.q1Opts[0].val,
    yesNo: { q4_1: true, q4_2: true },
  });
  assert.equal(res1.winnerId, "gut");
  assert.equal(res1.isLowSignal, false);

  // User with 0 confirmed signals and 2 unsure blindspots
  const resUnsure = evaluateAxesV2("metabolic", {
    q1: "唔肯定",
    yesNo: { q2_2: "unsure", q5_2: "unsure", q6_1: "unsure" },
  });
  assert.equal(resUnsure.confirmedCount, 0);
  assert.equal(resUnsure.unsureCount, 2);
  assert.equal(resUnsure.isLowSignal, true);
  assert.equal(hasRedFlagsV2({ yesNo: { q6_1: "unsure" } }), false);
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
