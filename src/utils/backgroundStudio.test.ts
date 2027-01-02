import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBackgroundPreviewOptions,
  clampSplitPercent,
  isHexAllowedByPolicy,
  normalizeHexColor,
  pushRecentColorList,
  resolvePresetBackgroundPolicy,
  toggleSavedColorList
} from './backgroundStudio';

test('normalizeHexColor handles 3-digit, 6-digit, lowercase, and rejects invalid strings', () => {
  assert.equal(normalizeHexColor('fff'), '#FFFFFF');
  assert.equal(normalizeHexColor('#d6eaf8'), '#D6EAF8');
  assert.equal(normalizeHexColor(' #1e3a8a '), '#1E3A8A');
  assert.equal(normalizeHexColor('#xyz'), null);
  assert.equal(normalizeHexColor('12345'), null);
});

test('clampSplitPercent stays bounded cleanly between 5 and 95', () => {
  assert.equal(clampSplitPercent(-10), 5);
  assert.equal(clampSplitPercent(50.4), 50);
  assert.equal(clampSplitPercent(120), 95);
  assert.equal(clampSplitPercent(Number.NaN), 50);
});

test('resolvePresetBackgroundPolicy restricts visa/passport presets without saying approved', () => {
  const usVisa = resolvePresetBackgroundPolicy({
    countryPageId: 'us-visa',
    usPresetId: 'ds160',
    effectiveEditingOffDefault: true
  });
  assert.equal(usVisa.isStrictOfficial, true);
  assert.equal(usVisa.allowCustomSolidColor, false);
  assert.equal(usVisa.allowGradient, false);
  assert.equal(usVisa.allowCustomImage, false);
  assert.equal(isHexAllowedByPolicy('#FFFFFF', usVisa), true);
  assert.equal(isHexAllowedByPolicy('#2563EB', usVisa), false);
  assert.ok(usVisa.warningText);
  assert.equal(/\b(approved|compliant)\b/i.test(usVisa.warningText!), false);

  const ukPassport = resolvePresetBackgroundPolicy({
    countryPageId: 'uk-visa',
    ukPresetId: 'uk_passport_online',
    effectiveEditingOffDefault: true
  });
  assert.equal(ukPassport.isStrictOfficial, true);
  assert.equal(isHexAllowedByPolicy('#F5F1E6', ukPassport), true);
  assert.equal(isHexAllowedByPolicy('#EDEDED', ukPassport), true);
  assert.equal(isHexAllowedByPolicy('#FFFFFF', ukPassport), true);
  assert.equal(isHexAllowedByPolicy('#DC2626', ukPassport), false);

  const saudiCv = resolvePresetBackgroundPolicy({
    countryPageId: 'saudi-photo',
    saudiPresetId: 'saudi_cv_jobs',
    effectiveEditingOffDefault: false
  });
  assert.equal(saudiCv.isStrictOfficial, false);
  assert.equal(saudiCv.allowGradient, true);
  assert.equal(saudiCv.allowCustomImage, true);
});

test('buildBackgroundPreviewOptions shows 4, 6, or 8 options starting with White, Light Blue, Dark Blue, Grey', () => {
  const relaxed = resolvePresetBackgroundPolicy({ countryPageId: null });

  const opts4 = buildBackgroundPreviewOptions({
    policy: relaxed,
    previewCount: 4,
    savedColors: [],
    recentColors: []
  });
  assert.equal(opts4.length, 4);
  assert.deepEqual(
    opts4.map((o) => o.label),
    ['White', 'Light Blue', 'Dark Blue', 'Grey']
  );

  const opts6 = buildBackgroundPreviewOptions({
    policy: relaxed,
    previewCount: 6,
    savedColors: [],
    recentColors: []
  });
  assert.equal(opts6.length, 6);

  const opts8 = buildBackgroundPreviewOptions({
    policy: relaxed,
    previewCount: 8,
    savedColors: [],
    recentColors: []
  });
  assert.equal(opts8.length, 8);
});

test('pushRecentColorList and toggleSavedColorList deduplicate and toggle cleanly', () => {
  let recent = pushRecentColorList([], '#d6eaf8');
  recent = pushRecentColorList(recent, '#1e3a8a');
  recent = pushRecentColorList(recent, '#D6EAF8');
  assert.deepEqual(recent, ['#D6EAF8', '#1E3A8A']);

  let saved = toggleSavedColorList([], '#abc');
  assert.deepEqual(saved, ['#AABBCC']);
  saved = toggleSavedColorList(saved, '#aabbcc');
  assert.deepEqual(saved, []);
});

test('MORE_BACKGROUND_OPTIONS defines exactly 14 solid colours and 6 soft studio gradients', async () => {
  const mod = await import('./backgroundStudio');
  assert.equal(mod.MORE_SOLID_BACKGROUND_OPTIONS.length, 14);
  assert.equal(mod.MORE_GRADIENT_BACKGROUND_OPTIONS.length, 6);
  assert.equal(mod.MORE_BACKGROUND_OPTIONS.length, 20);

  const ids = new Set(mod.MORE_BACKGROUND_OPTIONS.map((o) => o.id));
  assert.equal(ids.size, 20);

  assert.deepEqual(
    mod.MORE_SOLID_BACKGROUND_OPTIONS.map((o) => o.label),
    [
      'Off White',
      'Cream',
      'Sky Blue',
      'Royal Blue',
      'Navy',
      'Mint',
      'Sage',
      'Peach',
      'Pink',
      'Lavender',
      'Maroon',
      'Red',
      'Charcoal',
      'Black'
    ]
  );

  for (const solid of mod.MORE_SOLID_BACKGROUND_OPTIONS) {
    assert.equal(solid.mode, 'solid');
    assert.ok(solid.hex && normalizeHexColor(solid.hex), `invalid hex for ${solid.label}`);
  }
  for (const grad of mod.MORE_GRADIENT_BACKGROUND_OPTIONS) {
    assert.equal(grad.mode, 'gradient');
    assert.ok(grad.gradient);
    assert.ok(normalizeHexColor(grad.gradient!.innerHex));
    assert.ok(normalizeHexColor(grad.gradient!.outerHex));
  }
});
