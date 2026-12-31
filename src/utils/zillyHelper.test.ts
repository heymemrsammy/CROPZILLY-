import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSafeZillyPosition,
  isOfficialVisaOrPassportPreset,
  hasVeryHighSliders,
  matchToolHelp,
  selectNextZillyTip,
  type ZillyTipContext,
  type ZillyTipId
} from './zillyHelper';

function baseCtx(overrides: Partial<ZillyTipContext> = {}): ZillyTipContext {
  return {
    hasCutout: true,
    usedLocalFallback: false,
    qualityReport: null,
    faceMetrics: null,
    imageWidth: 1000,
    imageHeight: 1200,
    hairSettings: { edgeCleanupPx: 0, edgeSoftnessPx: 0, gapCleaner: 0, fineStrands: 0, colorSpillRemoval: 0 },
    bodySettings: { cleanupPx: 0, softnessPx: 0, spillFix: false },
    photoAdjust: { brightness: 0, contrast: 0, warmth: 0, sharpness: 0 },
    softLightEnabled: false,
    selectedPreset: 'original',
    activeCountryPath: null,
    ...overrides
  };
}

test('selectNextZillyTip returns one tip at a time with zero repeats across all 5 rules', () => {
  const ctx = baseCtx({
    usedLocalFallback: true,
    imageWidth: 250,
    imageHeight: 300,
    hairSettings: { edgeCleanupPx: 3, edgeSoftnessPx: 0, gapCleaner: 0, fineStrands: 0, colorSpillRemoval: 0 },
    qualityReport: {
      width: 250,
      height: 300,
      meanLuma: 60,
      laplacianVariance: 20,
      isTooDark: true,
      isBlurry: true,
      isLowResolution: true,
      warnings: ['Too dark']
    },
    selectedPreset: 'uk-passport'
  });

  const seen = new Set<ZillyTipId>();
  const order: ZillyTipId[] = [];
  for (let i = 0; i < 6; i++) {
    const tip = selectNextZillyTip(ctx, seen);
    if (!tip) break;
    assert.equal(seen.has(tip.id), false);
    if (tip.id === 'sliders-high') {
      assert.equal(tip.actionLabel, 'Reset to AI result');
    }
    seen.add(tip.id);
    order.push(tip.id);
  }
  assert.deepEqual(order, ['blurry-or-small', 'sliders-high', 'lighting-fix', 'official-preset', 'fallback-hair']);
  assert.equal(selectNextZillyTip(ctx, seen), null);
});

test('selectNextZillyTip returns null before background removal finishes', () => {
  assert.equal(selectNextZillyTip(baseCtx({ hasCutout: false }), new Set()), null);
});

test('hasVeryHighSliders and isOfficialVisaOrPassportPreset detect edge cases accurately', () => {
  assert.equal(hasVeryHighSliders(null, null, null), false);
  assert.equal(
    hasVeryHighSliders(
      { edgeCleanupPx: 0, edgeSoftnessPx: 0, gapCleaner: 85, fineStrands: 0, colorSpillRemoval: 0 },
      null,
      null
    ),
    true
  );
  assert.equal(isOfficialVisaOrPassportPreset('original'), false);
  assert.equal(isOfficialVisaOrPassportPreset('us-passport'), true);
  assert.equal(isOfficialVisaOrPassportPreset('custom', '/uk-photo'), false);
  assert.equal(isOfficialVisaOrPassportPreset('uk-visa', '/uk-photo'), true);
});

test('matchToolHelp maps UI tool and slider labels cleanly', () => {
  assert.equal(matchToolHelp('Erase gap brush')?.key, 'erase');
  assert.equal(matchToolHelp('Restore strand')?.key, 'restore');
  assert.equal(matchToolHelp('Soft Light Fix')?.key, 'soft-light');
  assert.equal(matchToolHelp('Hair Edge Cleanup')?.key, 'slider-hair');
  assert.equal(matchToolHelp('Download PNG')?.key, 'download');
  assert.equal(matchToolHelp(''), null);
});

test('computeSafeZillyPosition hugs left or right outer rail without covering center face', () => {
  const left = computeSafeZillyPosition(20, 200, 1000, 700, 58, 58);
  assert.equal(left.x, 10);
  const right = computeSafeZillyPosition(920, 200, 1000, 700, 58, 58);
  assert.equal(right.x, 932);
});
