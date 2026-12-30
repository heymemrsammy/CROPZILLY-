import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_BODY_SETTINGS,
  DEFAULT_HAIR_SETTINGS,
  applyFineStrandsBoost,
  applyHairColorSpillRemoval,
  applyHairGapCleaner,
  applyManualHairBrushDab,
  buildStudioCutoutRgba,
  combineMasksByRegion,
  computeCropSourceRect,
  computeHairRegionMask,
  computePrintSheetLayout,
  computeSmartCropTransform,
  countSoftAlphaPixels
} from './maskProcessing.ts';

test('edge cleanup defaults are -3.0 while other post-processing defaults stay OFF', () => {
  assert.deepEqual(DEFAULT_HAIR_SETTINGS, {
    edgeCleanupPx: -3.0,
    edgeSoftnessPx: 0,
    gapCleaner: 0,
    fineStrands: 0,
    colorSpillRemoval: 0
  });
  assert.deepEqual(DEFAULT_BODY_SETTINGS, {
    cleanupPx: -3.0,
    softnessPx: 0,
    spillFix: false
  });
});

test('buildStudioCutoutRgba passes raw alpha and RGB through bit-for-bit when controls are 0/OFF', () => {
  const w = 4;
  const h = 4;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = (i * 17) % 255;
    rgba[i * 4 + 1] = (i * 31) % 255;
    rgba[i * 4 + 2] = (i * 47) % 255;
    alpha[i] = i * 16;
    rgba[i * 4 + 3] = alpha[i];
  }
  const hairMask = computeHairRegionMask(alpha, w, h);
  const out = buildStudioCutoutRgba(
    rgba,
    alpha,
    hairMask,
    null,
    w,
    h,
    { ...DEFAULT_HAIR_SETTINGS, edgeCleanupPx: 0 },
    { ...DEFAULT_BODY_SETTINGS, cleanupPx: 0 }
  );
  assert.deepEqual(out.refinedAlpha, alpha);
  assert.deepEqual(out.rgba, rgba);
});

test('buildStudioCutoutRgba automatically applies -3.0 default edge cleanup to cutout alpha', () => {
  const w = 15;
  const h = 15;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const alpha = new Uint8Array(w * h);
  for (let y = 3; y <= 11; y++) {
    for (let x = 3; x <= 11; x++) {
      const i = y * w + x;
      alpha[i] = 255;
      rgba[i * 4 + 3] = 255;
    }
  }
  const hairMask = computeHairRegionMask(alpha, w, h);
  const out = buildStudioCutoutRgba(rgba, alpha, hairMask, null, w, h, DEFAULT_HAIR_SETTINGS, DEFAULT_BODY_SETTINGS);
  // Outer edge pixels of the square must be eroded to 0 while the center remains opaque
  assert.equal(out.refinedAlpha[3 * w + 7], 0);
  assert.equal(out.refinedAlpha[7 * w + 3], 0);
  assert.equal(out.refinedAlpha[7 * w + 7], 255);
});

test('countSoftAlphaPixels counts pixels strictly between 10 and 245 around hair', () => {
  const w = 4;
  const h = 4;
  const hairMask = new Float32Array(w * h);
  hairMask.fill(1, 0, 8); // top 2 rows = hair
  const alpha = new Uint8Array([
    0, 9, 10, 128,
    245, 246, 255, 50,
    0, 120, 200, 255,
    0, 0, 255, 255
  ]);
  const counts = countSoftAlphaPixels(alpha, hairMask, w, h);
  assert.equal(counts.hairRegionPixels, 8);
  assert.equal(counts.hairSoftAlphaCount, 4); // 10, 128, 245, 50
  assert.equal(counts.fullSoftAlphaCount, 6); // + 120, 200
});

test('edge colour decontamination removes white rim from semi-transparent dark hair without shrinking alpha', () => {
  // 4x1 strip: solid dark hair (20,15,10,255), semi-transparent pixel mixed with white wall (50% alpha), pure white wall (255,255,255,0)
  // Mixed C = 0.5*(20,15,10) + 0.5*(255,255,255) = (138, 135, 133)
  const rgba = new Uint8ClampedArray([
    20, 15, 10, 255,
    138, 135, 133, 128,
    255, 255, 255, 0,
    255, 255, 255, 0
  ]);
  const alpha = new Uint8Array([255, 128, 0, 0]);
  const hairMask = new Float32Array([1, 1, 1, 1]);
  const out = applyHairColorSpillRemoval(rgba, alpha, hairMask, 4, 1, 100, false);

  // Alpha MUST remain identical (no hair shrinkage)
  assert.equal(out[3], 255);
  assert.equal(out[7], 128);
  assert.equal(out[11], 0);
  // White rim completely removed -> RGB recovered back close to true dark hair (20, 15, 10)
  assert.ok(out[4] < 40, `Expected decontaminated R < 40, got ${out[4]}`);
  assert.ok(out[5] < 40, `Expected decontaminated G < 40, got ${out[5]}`);
  assert.ok(out[6] < 40, `Expected decontaminated B < 40, got ${out[6]}`);
  // Solid pixel untouched
  assert.deepEqual([out[0], out[1], out[2]], [20, 15, 10]);
});

test('combineMasksByRegion uses Matting-HR for hair, General HD for body, and NEVER fills hair gaps', () => {
  const w = 10;
  const h = 10;
  const n = w * h;
  const hairMask = new Float32Array(n);
  const matting = new Uint8Array(n);
  const general = new Uint8Array(n);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (y < 4) {
        hairMask[i] = 1.0;
        matting[i] = 40;
        general[i] = 240;
      } else if (y < 6) {
        hairMask[i] = 0.5;
        matting[i] = x < 5 ? 30 : 220;
        general[i] = x < 5 ? 250 : 120;
      } else {
        hairMask[i] = 0.0;
        matting[i] = 150;
        general[i] = 255;
      }
    }
  }

  const combined = combineMasksByRegion(matting, general, hairMask, w, h);
  assert.equal(combined[1 * w + 5], 40);
  assert.equal(combined[4 * w + 2], 30);
  assert.equal(combined[4 * w + 7], Math.round(220 * 0.5 + 120 * 0.5));
  assert.equal(combined[8 * w + 5], 255);
});

test('Hair Gap Cleaner lowers weak alpha between strands and preserves strong strands untouched', () => {
  const hairMask = new Float32Array([1, 1, 1, 1, 0]);
  const alpha = new Float32Array([0.15, 0.35, 0.78, 0.96, 0.2]);
  const cleaned = applyHairGapCleaner(alpha, hairMask, 80);
  assert.ok(cleaned[0] < alpha[0] * 0.5);
  assert.ok(cleaned[1] < alpha[1] * 0.7);
  assert.equal(cleaned[2], alpha[2]);
  assert.equal(cleaned[3], alpha[3]);
  assert.equal(cleaned[4], alpha[4]);
});

test('Fine Strands boosts faint hair ONLY next to solid hair, never isolated noise', () => {
  const w = 15;
  const hairMask = new Float32Array(w).fill(1);
  const alpha = new Float32Array(w);
  alpha[2] = 0.95;
  alpha[4] = 0.25;
  alpha[13] = 0.25;
  const boosted = applyFineStrandsBoost(alpha, hairMask, w, 1, 80);
  assert.ok(boosted[4] > alpha[4] + 0.05);
  assert.equal(boosted[13], alpha[13]);
});

test('Hair brushes support 1px fine strand erase-gap & restore-strand non-destructively', () => {
  const delta = new Int16Array(11 * 11);
  applyManualHairBrushDab(delta, 11, 11, 5, 5, 0.5, 0, 'erase-gap', 1.0);
  assert.ok(delta[5 * 11 + 5] < 0);
  assert.equal(delta[5 * 11 + 8], 0);
  applyManualHairBrushDab(delta, 11, 11, 5, 5, 0.5, 100, 'restore-strand', 1.0);
  assert.equal(delta[5 * 11 + 5], 0);
});

test('crop zoom and print sheet 8/12/24 layout geometry remain exact', () => {
  const r1 = computeCropSourceRect(1000, 1200, 236, 295, { centerX: 0.5, centerY: 0.5, zoom: 1.0, rotation: 0 });
  const r2 = computeCropSourceRect(1000, 1200, 236, 295, { centerX: 0.5, centerY: 0.5, zoom: 2.0, rotation: 0 });
  assert.ok(Math.abs(r2.sw - r1.sw / 2) < 1e-3);
  const smart = computeSmartCropTransform(new Uint8Array(400 * 500).fill(255), 400, 500, 236, 295, false);
  assert.ok(smart.centerX >= 0 && smart.centerX <= 1);
  for (const sheetSize of ['4x6', 'a4'] as const) {
    for (const copies of [8, 12, 24] as const) {
      assert.equal(computePrintSheetLayout(sheetSize, copies, 236, 295).cells.length, copies);
    }
  }
});
