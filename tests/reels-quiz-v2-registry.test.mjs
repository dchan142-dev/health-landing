import { test } from "node:test";
import assert from "node:assert/strict";
import { REELS_REGISTRY, resolveEntry } from "../reels-quiz/reels-registry.mjs";

test("registry maps all 30 new Reels and 19 Live clips to valid axes", () => {
  const validAxes = new Set(["metabolic", "mito", "gut", "dual"]);
  const reels = REELS_REGISTRY.filter(r => /^r\d{2}$/.test(r.id));
  const lives = REELS_REGISTRY.filter(r => /^live\d{2}$/.test(r.id));
  assert.equal(reels.length, 30);
  assert.equal(lives.length, 19);
  assert.ok(REELS_REGISTRY.every(r => validAxes.has(r.axis) && r.title && r.hookHint));
});

test("resolveEntry aligns new 30 Reels axes while keeping V1 ?day= legacy mapping intact", () => {
  assert.equal(resolveEntry("?reel=r01").axis, "metabolic");
  assert.equal(resolveEntry("?reel=r10").axis, "dual");
  assert.equal(resolveEntry("?reel=r17").axis, "mito");
  assert.equal(resolveEntry("?reel=r26").axis, "mito");
  assert.equal(resolveEntry("?reel=r28").axis, "mito");
  assert.equal(resolveEntry("?reel=r29").axis, "mito");
  // Legacy ?day= preserves V1 DAY_TO_AXIS so old ManyChat flows never break
  assert.equal(resolveEntry("?day=10").axis, "gut");
  assert.equal(resolveEntry("?day=10").sourceType, "legacy");
  assert.equal(resolveEntry("?day=12").axis, "dual");
  assert.equal(resolveEntry("?day=12&axis=gut&src=manychat-ig").axis, "gut");
  assert.equal(resolveEntry("?day=12&axis=gut&src=manychat-ig").src, "manychat-ig");
  assert.equal(resolveEntry("?reel=live03").sourceType, "live");
  assert.equal(resolveEntry("?reel=live09").axis, "metabolic");
  assert.equal(resolveEntry("?reel=live10").axis, "metabolic");
  assert.equal(resolveEntry("?reel=live13").axis, "gut");
  assert.equal(resolveEntry("?reel=live16").axis, "mito");
  assert.equal(resolveEntry("?reel=live18").axis, "metabolic");
  assert.equal(resolveEntry("?reel=live19").axis, "metabolic");
  // 7 legacy symptom bridge entries
  assert.equal(resolveEntry("?reel=s_nocturia").axis, "mito");
  assert.equal(resolveEntry("?reel=s_foodcoma").axis, "metabolic");
});

test("resolveEntry falls back safely on unknown or malformed params", () => {
  const fallback = resolveEntry("?reel=nonexistent&day=99&axis=bogus");
  assert.equal(fallback.reelId, "r01");
  assert.equal(fallback.axis, "metabolic");
  assert.equal(fallback.sourceType, "default");
});
