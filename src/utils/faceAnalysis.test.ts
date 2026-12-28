import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySoftLightFixToRgba,
  computeAutoCenterTransform,
  computeFaceMetrics,
  DEFAULT_SOFT_LIGHT,
  evaluateCameraCoachTips,
  evaluateFullPhotoReport,
  isSensitivePhotoPreset,
  type DetectedFaceData,
  type NormalizedLandmarkPoint
} from './faceAnalysis.ts';

function makeMockFace(opts?: {
  tiltY?: number;
  offsetX?: number;
  offsetY?: number;
  scale?: number;
  yawOffset?: number;
  blinkL?: number;
  blinkR?: number;
  jawOpen?: number;
  smile?: number;
}): DetectedFaceData {
  const tiltY = opts?.tiltY ?? 0;
  const ox = opts?.offsetX ?? 0;
  const oy = opts?.offsetY ?? 0;
  const s = opts?.scale ?? 1;
  const yaw = opts?.yawOffset ?? 0;

  const lm: NormalizedLandmarkPoint[] = Array.from({ length: 468 }, () => ({
    x: 0.5 + ox,
    y: 0.45 + oy,
    z: 0
  }));

  // Key indices used by computeFaceMetrics
  lm[10] = { x: 0.5 + ox, y: 0.45 + oy - 0.16 * s }; // forehead
  lm[152] = { x: 0.5 + ox, y: 0.45 + oy + 0.18 * s }; // chin
  lm[234] = { x: 0.5 + ox - 0.11 * s, y: 0.45 + oy }; // left cheek
  lm[454] = { x: 0.5 + ox + 0.11 * s, y: 0.45 + oy }; // right cheek
  lm[1] = { x: 0.5 + ox + yaw, y: 0.45 + oy + 0.045 * s }; // nose tip

  // Viewer-left eye
  lm[33] = { x: 0.5 + ox - 0.07 * s, y: 0.45 + oy - 0.05 * s - tiltY };
  lm[133] = { x: 0.5 + ox - 0.03 * s, y: 0.45 + oy - 0.05 * s - tiltY };
  lm[159] = { x: 0.5 + ox - 0.05 * s, y: 0.45 + oy - 0.06 * s - tiltY };
  lm[145] = { x: 0.5 + ox - 0.05 * s, y: 0.45 + oy - 0.04 * s - tiltY };

  // Viewer-right eye
  lm[362] = { x: 0.5 + ox + 0.03 * s, y: 0.45 + oy - 0.05 * s + tiltY };
  lm[263] = { x: 0.5 + ox + 0.07 * s, y: 0.45 + oy - 0.05 * s + tiltY };
  lm[386] = { x: 0.5 + ox + 0.05 * s, y: 0.45 + oy - 0.06 * s + tiltY };
  lm[374] = { x: 0.5 + ox + 0.05 * s, y: 0.45 + oy - 0.04 * s + tiltY };

  // Mouth
  lm[13] = { x: 0.5 + ox, y: 0.45 + oy + 0.1 * s };
  lm[14] = { x: 0.5 + ox, y: 0.45 + oy + 0.105 * s };
  lm[61] = { x: 0.5 + ox - 0.04 * s, y: 0.45 + oy + 0.102 * s };
  lm[291] = { x: 0.5 + ox + 0.04 * s, y: 0.45 + oy + 0.102 * s };

  return {
    landmarks: lm,
    blendshapes: [
      { categoryName: 'eyeBlinkLeft', score: opts?.blinkL ?? 0.05 },
      { categoryName: 'eyeBlinkRight', score: opts?.blinkR ?? 0.05 },
      { categoryName: 'jawOpen', score: opts?.jawOpen ?? 0.02 },
      { categoryName: 'mouthSmileLeft', score: opts?.smile ?? 0.05 },
      { categoryName: 'mouthSmileRight', score: opts?.smile ?? 0.05 }
    ]
  };
}

test('DEFAULT_SOFT_LIGHT defaults to strength 30 and off', () => {
  assert.equal(DEFAULT_SOFT_LIGHT.strength, 30);
  assert.equal(DEFAULT_SOFT_LIGHT.enabled, false);
});

test('isSensitivePhotoPreset flags visa, passport, and test presets', () => {
  assert.equal(isSensitivePhotoPreset({ presetId: 'ds160' }), true);
  assert.equal(isSensitivePhotoPreset({ presetId: 'uk_passport' }), true);
  assert.equal(isSensitivePhotoPreset({ presetId: 'ibps_photo' }), true);
  assert.equal(isSensitivePhotoPreset({ effectiveEditingOffDefault: true }), true);
  assert.equal(isSensitivePhotoPreset({ countryPageId: 'us-visa', presetId: 'linkedin' }), false);
});

test('computeAutoCenterTransform levels tilted eyes and keeps valid non-stretched crop bounds', () => {
  const face = makeMockFace({ tiltY: 0.012, offsetX: 0.12, offsetY: -0.05, scale: 0.85 });
  const metrics = computeFaceMetrics(face, 1000, 1200);
  assert.ok(metrics);
  assert.ok(metrics.eyeTiltDeg > 8);

  const res = computeAutoCenterTransform(metrics, 1000, 1200, 600, 600);
  assert.ok(res.straightenDeg < -5, `Expected negative straightenDeg, got ${res.straightenDeg}`);
  assert.ok(res.crop.zoom >= 1.0 && res.crop.zoom <= 3.0);
  assert.ok(res.crop.centerX >= 0 && res.crop.centerX <= 1);
  assert.ok(res.crop.centerY >= 0 && res.crop.centerY <= 1);
});

test('applySoftLightFixToRgba is a no-op at strength 0 or disabled and preserves alpha', () => {
  const w = 16;
  const h = 16;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      // Left side bright (180), right side in shadow (90)
      const val = x < w / 2 ? 180 : 90;
      rgba[i] = val;
      rgba[i + 1] = val - 10;
      rgba[i + 2] = val - 20;
      rgba[i + 3] = x === 0 ? 0 : 255;
    }
  }

  assert.equal(applySoftLightFixToRgba(rgba, w, h, { enabled: false, strength: 30 }, null), rgba);
  assert.equal(applySoftLightFixToRgba(rgba, w, h, { enabled: true, strength: 0 }, null), rgba);

  const fixed = applySoftLightFixToRgba(rgba, w, h, { enabled: true, strength: 60 }, null);
  const leftBefore = rgba[(8 * w + 3) * 4];
  const leftAfter = fixed[(8 * w + 3) * 4];
  const rightBefore = rgba[(8 * w + 13) * 4];
  const rightAfter = fixed[(8 * w + 13) * 4];

  assert.equal(fixed[3], 0, 'Alpha=0 pixel must remain transparent');
  assert.ok(
    rightAfter - rightBefore > leftAfter - leftBefore,
    `Expected darker right side to lift more than left side (right: ${rightBefore}->${rightAfter}, left: ${leftBefore}->${leftAfter})`
  );
});

test('evaluateFullPhotoReport checks all 11 items + ears and avoids forbidden words', () => {
  const face = makeMockFace({ blinkL: 0.9, blinkR: 0.85, jawOpen: 0.5 });
  const metrics = computeFaceMetrics(face, 1000, 1000);
  const report = evaluateFullPhotoReport({
    sourceWidth: 1000,
    sourceHeight: 1000,
    targetWidth: 600,
    targetHeight: 600,
    faces: [face],
    faceMetrics: metrics,
    qualityReport: {
      width: 1000,
      height: 1000,
      meanLuma: 70,
      laplacianVariance: 40,
      isBlurry: true,
      isTooDark: true,
      isLowResolution: false,
      warnings: ['Blurry photo']
    },
    lighting: {
      faceMeanLuma: 70,
      sideShadowDiff: 45,
      sideBias: 45,
      faceMeanRgb: [75, 68, 62],
      bgStdDev: 8,
      bgMeanLuma: 235
    },
    crop: { centerX: 0.5, centerY: 0.45, zoom: 1.0, rotation: 0 },
    straightenDeg: 0,
    earsRequired: true,
    earsConfirmed: false,
    modelStatus: 'ready'
  });

  assert.equal(report.items.length, 12); // 11 core checks + ears confirmation
  assert.equal(report.needsRetake, true);
  assert.equal(report.canAutoFixLight, true);

  const combinedText = [
    report.summaryTitle,
    report.summaryNote,
    ...report.items.flatMap((i) => [i.label, i.detail, i.fix])
  ]
    .join(' ')
    .toLowerCase();

  assert.ok(!combinedText.includes('compliant'), 'Must not contain the word "compliant"');
  assert.ok(!combinedText.includes('approved'), 'Must not contain the word "approved"');
});

test('evaluateCameraCoachTips prioritizes live tips accurately', () => {
  const darkRes = evaluateCameraCoachTips({
    faces: [makeMockFace({ scale: 0.5 })],
    brightness: 40,
    sideShadowDiff: 5,
    frameWidth: 640,
    frameHeight: 480,
    modelReady: true
  });
  assert.equal(darkRes.primaryTip.id, 'too_dark');

  const closeRes = evaluateCameraCoachTips({
    faces: [makeMockFace({ scale: 0.5 })],
    brightness: 150,
    sideShadowDiff: 5,
    frameWidth: 640,
    frameHeight: 480,
    modelReady: true
  });
  assert.equal(closeRes.primaryTip.id, 'move_closer');

  const levelRes = evaluateCameraCoachTips({
    faces: [makeMockFace({ scale: 1.25, tiltY: 0.02 })],
    brightness: 150,
    sideShadowDiff: 5,
    frameWidth: 640,
    frameHeight: 480,
    modelReady: true
  });
  assert.equal(levelRes.primaryTip.id, 'hold_level');

  const goodRes = evaluateCameraCoachTips({
    faces: [makeMockFace({ scale: 1.25 })],
    brightness: 150,
    sideShadowDiff: 6,
    frameWidth: 640,
    frameHeight: 480,
    modelReady: true
  });
  assert.equal(goodRes.readyToCapture, true);
});
