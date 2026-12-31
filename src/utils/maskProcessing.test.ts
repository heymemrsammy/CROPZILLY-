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
  computeAdaptiveMaskSmoothingParams,
  computeCropSourceRect,
  computeHairRegionMask,
  computePrintSheetLayout,
  computeSmartCropTransform,
  countSoftAlphaPixels,
  shiftAlphaMask,
  smoothAndSharpenAlphaMask
} from './maskProcessing.ts';

test('edge cleanup defaults are 0 while other post-processing defaults stay OFF', () => {
  assert.deepEqual(DEFAULT_HAIR_SETTINGS, {
    edgeCleanupPx: 0,
    edgeSoftnessPx: 0,
    gapCleaner: 0,
    fineStrands: 0,
    colorSpillRemoval: 0
  });
  assert.deepEqual(DEFAULT_BODY_SETTINGS, {
    cleanupPx: 0,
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

test('buildStudioCutoutRgba applies -3.0 edge cleanup cleanly to cutout alpha when requested', () => {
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
  const out = buildStudioCutoutRgba(
    rgba,
    alpha,
    hairMask,
    null,
    w,
    h,
    { ...DEFAULT_HAIR_SETTINGS, edgeCleanupPx: -3.0 },
    { ...DEFAULT_BODY_SETTINGS, cleanupPx: -3.0 }
  );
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

test('computeAdaptiveMaskSmoothingParams skips native 1:1 masks and scales smoothly for upscaled masks', () => {
  assert.deepEqual(computeAdaptiveMaskSmoothingParams(1024, 1024, 1024, 1024), {
    blurSigmaPx: 0,
    contrastStrength: 0
  });
  const mp = computeAdaptiveMaskSmoothingParams(256, 256, 896, 1200);
  assert.ok(mp.blurSigmaPx >= 1.5 && mp.blurSigmaPx <= 3.2, `Expected 1.5..3.2, got ${mp.blurSigmaPx}`);
  assert.ok(mp.contrastStrength >= 7.5);
  const b512 = computeAdaptiveMaskSmoothingParams(512, 512, 896, 1200);
  assert.ok(b512.blurSigmaPx >= 1.5 && b512.blurSigmaPx <= 3.2, `Expected 1.5..3.2, got ${b512.blurSigmaPx}`);
  assert.ok(mp.blurSigmaPx > b512.blurSigmaPx);
});

test('smoothAndSharpenAlphaMask turns blocky staircase diagonal into crisp anti-aliased edge', () => {
  const w = 64;
  const h = 64;
  const raw = new Uint8Array(w * h);
  // Create a blocky 4x4 staircase diagonal
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const bx = Math.floor(x / 4);
      const by = Math.floor(y / 4);
      raw[y * w + x] = bx >= by ? 255 : 0;
    }
  }
  const smoothed = smoothAndSharpenAlphaMask(raw, w, h, 2.2, 9.0);
  // Far corners remain pure 0 and pure 255
  assert.equal(smoothed[4 * w + 58], 255);
  assert.equal(smoothed[58 * w + 4], 0);
  // Anti-aliased transition pixels must exist along the diagonal (no longer binary 0/255)
  let softCount = 0;
  for (let i = 0; i < smoothed.length; i++) {
    if (smoothed[i] >= 15 && smoothed[i] <= 240) softCount++;
  }
  assert.ok(softCount > 40, `Expected smooth anti-aliased diagonal pixels, got ${softCount}`);
});

test('shiftAlphaMask at -3.0 erodes circular curve smoothly and anti-aliases edges without square jumps', () => {
  const w = 96;
  const h = 96;
  const mask = new Float32Array(w * h);
  const cx = 48;
  const cy = 48;
  const radius = 32;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - cx, y - cy);
      mask[y * w + x] = d <= radius ? 1 : 0;
    }
  }
  const eroded = shiftAlphaMask(mask, w, h, -3.0);
  // Center remains solid foreground
  assert.equal(Math.round(eroded[cy * w + cx] * 255), 255);
  // Original outer circle rim (distance = 32) is eroded cleanly to 0
  assert.equal(Math.round(eroded[cy * w + (cx + radius)] * 255), 0);
  // Isotropic symmetry check: cardinal vs 45-degree diagonal at distance 29 (exact eroded radius)
  const cardinalAt29 = eroded[cy * w + (cx + 29)];
  const diagOffset = Math.round(29 / Math.SQRT2);
  const diagAt29 = eroded[(cy + diagOffset) * w + (cx + diagOffset)];
  assert.ok(
    Math.abs(cardinalAt29 - diagAt29) < 0.28,
    `Expected circular isotropic erosion, got cardinal=${cardinalAt29.toFixed(3)} diag=${diagAt29.toFixed(3)}`
  );
  // Anti-aliased transition band must exist
  let softCount = 0;
  for (let i = 0; i < eroded.length; i++) {
    if (eroded[i] > 0.05 && eroded[i] < 0.95) softCount++;
  }
  assert.ok(softCount > 100, `Expected anti-aliased curve pixels, got ${softCount}`);
});

