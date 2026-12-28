import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_NAME_DATE_STRIP,
  DEFAULT_PHOTO_ADJUST,
  analyzePhotoQuality,
  applyPhotoAdjustmentsToRgba,
  computeNameStripHeight,
  hasActiveAdjustments
} from './photoEffects.ts';
import { PREFS_STORAGE_KEY, loadStudioPreferences, saveStudioPreferences } from './preferences.ts';

test('photo adjust defaults are neutral and preserve alpha untouched', () => {
  assert.equal(hasActiveAdjustments(DEFAULT_PHOTO_ADJUST), false);
  const src = new Uint8ClampedArray([100, 100, 100, 123, 50, 80, 120, 255]);
  const same = applyPhotoAdjustmentsToRgba(src, 2, 1, DEFAULT_PHOTO_ADJUST);
  assert.deepEqual(same, src);

  const brighter = applyPhotoAdjustmentsToRgba(src, 2, 1, {
    brightness: 25,
    contrast: 0,
    warmth: 20,
    sharpness: 0
  });
  assert.ok(brighter[0] > src[0]); // R boosted by brightness + warmth
  assert.ok(brighter[0] > brighter[2]); // warmer => R > B
  assert.equal(brighter[3], 123); // alpha preserved
  assert.equal(brighter[7], 255); // alpha preserved
});

test('sharpness increases local edge contrast without changing alpha', () => {
  const w = 5;
  const h = 5;
  const src = new Uint8ClampedArray(w * h * 4).fill(100);
  const centerIdx = (2 * w + 2) * 4;
  src[centerIdx] = 160;
  src[centerIdx + 1] = 160;
  src[centerIdx + 2] = 160;
  src[centerIdx + 3] = 200;

  const sharp = applyPhotoAdjustmentsToRgba(src, w, h, {
    brightness: 0,
    contrast: 0,
    warmth: 0,
    sharpness: 80
  });
  assert.ok(sharp[centerIdx] > 160);
  assert.equal(sharp[centerIdx + 3], 200);
});

test('photo quality checker flags dark, blurry, and low-resolution images', () => {
  // 200x200 flat dark image => low res + too dark + blurry
  const w = 200;
  const h = 200;
  const darkFlat = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    darkFlat[i * 4] = 20;
    darkFlat[i * 4 + 1] = 20;
    darkFlat[i * 4 + 2] = 20;
    darkFlat[i * 4 + 3] = 255;
  }
  const bad = analyzePhotoQuality(darkFlat, w, h, 413, 531);
  assert.equal(bad.isLowResolution, true);
  assert.equal(bad.isTooDark, true);
  assert.equal(bad.isBlurry, true);
  assert.equal(bad.warnings.length, 3);

  // High-res bright sharp checkerboard
  const sw = 500;
  const sh = 600;
  const sharpBright = new Uint8ClampedArray(sw * sh * 4);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const val = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0) ? 210 : 120;
      const p = (y * sw + x) * 4;
      sharpBright[p] = val;
      sharpBright[p + 1] = val;
      sharpBright[p + 2] = val;
      sharpBright[p + 3] = 255;
    }
  }
  const good = analyzePhotoQuality(sharpBright, sw, sh, 413, 531);
  assert.equal(good.isLowResolution, false);
  assert.equal(good.isTooDark, false);
  assert.equal(good.isBlurry, false);
  assert.equal(good.warnings.length, 0);
});

test('name and date strip height calculation stays 0 when off or blank', () => {
  assert.equal(computeNameStripHeight(531, DEFAULT_NAME_DATE_STRIP), 0);
  assert.equal(computeNameStripHeight(531, { enabled: true, name: '   ', date: '' }), 0);
  assert.ok(computeNameStripHeight(531, { enabled: true, name: 'Ali Raza', date: '26 Dec 2026' }) >= 60);
});

test('preferences helper persists ONLY colour, size, and KB choice (never photos)', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); }
    }
  };
  try {
    saveStudioPreferences({
      bgColor: 'blue',
      customColor: '#123456',
      selectedPreset: 'stamp',
      customWidth: 20,
      customHeight: 25,
      customUnit: 'mm',
      downloadPreset: 'custom_kb',
      customTargetKb: 35
    });
    const raw = store.get(PREFS_STORAGE_KEY) || '';
    assert.ok(!raw.includes('data:image'));
    const loaded = loadStudioPreferences();
    assert.equal(loaded.bgColor, 'blue');
    assert.equal(loaded.selectedPreset, 'stamp');
    assert.equal(loaded.customTargetKb, 35);
    assert.equal(loaded.downloadPreset, 'custom_kb');
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});
