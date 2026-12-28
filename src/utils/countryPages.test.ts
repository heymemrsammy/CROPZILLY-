import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COUNTRY_PAGES,
  INDIA_PHOTO_PAGE_CONFIG,
  PAKISTAN_PHOTO_PAGE_CONFIG,
  SAUDI_EVISA_PAGE_CONFIG,
  SAUDI_IQAMA_PAGE_CONFIG,
  SAUDI_PHOTO_PAGE_CONFIG,
  UK_PHOTO_PAGE_CONFIG,
  UK_VISA_PAGE_CONFIG,
  US_PHOTO_PAGE_CONFIG,
  US_UK_REJECTION_WARNING,
  US_VISA_PAGE_CONFIG,
  evaluateCountryRequirements,
  findForbiddenWords,
  getCountryPageByPath,
  getRedirectPath,
  normalizeRoutePath
} from './countryPages.ts';
import {
  DEFAULT_SAUDI_PRESET_ID,
  SAUDI_PHOTO_PRESETS,
  SAUDI_REJECTION_WARNING,
  evaluateNusukTargetReachability,
  getSaudiPhotoPresetById,
  isSaudiExportFormatAllowed,
  resolveSaudiPresetWithVariants
} from './saudiPhotoPresets.ts';
import {
  crc32,
  createZipArchive,
  sanitizeArchiveFilename
} from './saudiDocumentTools.ts';
import {
  DEFAULT_US_PRESET_ID,
  US_PHOTO_PRESETS,
  buildFaqSchemaJson,
  getUsPhotoPresetById,
  isExportFormatAllowed
} from './usPhotoPresets.ts';
import {
  DEFAULT_UK_PRESET_ID,
  UK_PHOTO_PRESETS,
  UK_REJECTION_WARNING,
  getUkPhotoPresetById,
  isUkExportFormatAllowed
} from './ukPhotoPresets.ts';
import {
  DEFAULT_PAKISTAN_PRESET_ID,
  PAKISTAN_PHOTO_PRESETS,
  PAKISTAN_REJECTION_WARNING,
  getPakistanPhotoPresetById,
  isPakistanExportFormatAllowed
} from './pakistanPhotoPresets.ts';
import {
  DEFAULT_INDIA_PRESET_ID,
  INDIA_PHOTO_PRESETS,
  INDIA_REJECTION_WARNING,
  getIndiaPhotoPresetById,
  isIndiaExportFormatAllowed
} from './indiaPhotoPresets.ts';

function collectStrings(obj: unknown, out: string[] = []): string[] {
  if (typeof obj === 'string') {
    out.push(obj);
  } else if (Array.isArray(obj)) {
    for (const item of obj) collectStrings(item, out);
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (k === 'sourceUrl' || k === 'url' || k === 'path') continue;
      collectStrings(v, out);
    }
  }
  return out;
}

test('country page routing handles /us-photo, /uk-photo and redirects legacy visa routes', () => {
  assert.equal(normalizeRoutePath('/'), '/');
  assert.equal(normalizeRoutePath('/us-photo/'), '/us-photo');
  assert.equal(normalizeRoutePath('/uk-photo/'), '/uk-photo');
  assert.equal(getRedirectPath('/us-visa-photo'), '/us-photo');
  assert.equal(getRedirectPath('/US-VISA-PHOTO/'), '/us-photo');
  assert.equal(getRedirectPath('/uk-visa-photo'), '/uk-photo');
  assert.equal(getRedirectPath('/UK-VISA-PHOTO/'), '/uk-photo');
  assert.equal(getRedirectPath('/pakistan-job-photo'), '/pakistan-photo');
  assert.equal(getRedirectPath('/PAKISTAN-JOB-PHOTO/'), '/pakistan-photo');
  assert.equal(getRedirectPath('/us-photo'), null);
  assert.equal(getRedirectPath('/uk-photo'), null);
  assert.equal(getRedirectPath('/pakistan-photo'), null);
  assert.equal(getCountryPageByPath('/us-photo')?.id, 'us-visa');
  assert.equal(getCountryPageByPath('/us-visa-photo')?.path, '/us-photo');
  assert.equal(getCountryPageByPath('/uk-photo')?.id, 'uk-visa');
  assert.equal(getCountryPageByPath('/uk-visa-photo')?.path, '/uk-photo');
  assert.equal(getCountryPageByPath('/saudi-photo')?.id, 'saudi-photo');
  assert.equal(getCountryPageByPath('/saudi-evisa-photo')?.id, 'saudi-evisa');
  assert.equal(getCountryPageByPath('/saudi-iqama-photo')?.id, 'saudi-iqama');
  assert.equal(getCountryPageByPath('/pakistan-photo')?.id, 'pakistan-photo');
  assert.equal(getCountryPageByPath('/pakistan-job-photo')?.path, '/pakistan-photo');
  assert.equal(getCountryPageByPath('/india-photo')?.id, 'india-photo');
  assert.equal(getCountryPageByPath('/'), null);
});

test('/us-photo has 3 articles, 6 FAQs, common mistakes, links, and valid FAQPage schema', () => {
  assert.equal(US_PHOTO_PAGE_CONFIG.path, '/us-photo');
  assert.equal(US_PHOTO_PAGE_CONFIG.helpArticles?.length, 3);
  assert.equal(US_PHOTO_PAGE_CONFIG.faqs.length, 6);
  assert.ok((US_PHOTO_PAGE_CONFIG.commonMistakes?.length ?? 0) >= 4);
  assert.ok((US_PHOTO_PAGE_CONFIG.referenceLinks?.length ?? 0) >= 3);
  assert.equal(US_PHOTO_PAGE_CONFIG.lastChecked, '2026-12-26');

  const schemaJson = buildFaqSchemaJson(US_PHOTO_PAGE_CONFIG.faqs);
  const parsed = JSON.parse(schemaJson) as { '@type': string; mainEntity: unknown[] };
  assert.equal(parsed['@type'], 'FAQPage');
  assert.equal(parsed.mainEntity.length, 6);
});

test('/uk-photo has 4 British English articles, 6 FAQs, 7 presets with source links, and valid FAQPage schema', () => {
  assert.equal(UK_PHOTO_PAGE_CONFIG.path, '/uk-photo');
  assert.equal(UK_PHOTO_PAGE_CONFIG.helpArticles?.length, 4);
  assert.equal(UK_PHOTO_PAGE_CONFIG.faqs.length, 6);
  assert.ok((UK_PHOTO_PAGE_CONFIG.commonMistakes?.length ?? 0) >= 4);
  assert.ok((UK_PHOTO_PAGE_CONFIG.referenceLinks?.length ?? 0) >= 3);
  assert.equal(UK_PHOTO_PAGE_CONFIG.lastChecked, '2026-12-26');

  assert.equal(UK_PHOTO_PRESETS.length, 7);
  for (const preset of UK_PHOTO_PRESETS) {
    assert.ok(preset.sourceUrl.startsWith('https://'), `${preset.id} missing sourceUrl`);
    assert.ok(preset.sourceLabel.length > 3, `${preset.id} missing sourceLabel`);
    assert.equal(preset.lastChecked, '2026-12-26', `${preset.id} missing lastChecked`);
  }

  const schemaJson = buildFaqSchemaJson(UK_PHOTO_PAGE_CONFIG.faqs);
  const parsed = JSON.parse(schemaJson) as { '@type': string; mainEntity: unknown[] };
  assert.equal(parsed['@type'], 'FAQPage');
  assert.equal(parsed.mainEntity.length, 6);
});

test('US presets enforce editing defaults, pixel bounds, KB ranges, and allowed export formats', () => {
  assert.equal(DEFAULT_US_PRESET_ID, 'ds160');
  assert.equal(US_PHOTO_PRESETS.length, 5);

  const ds160 = getUsPhotoPresetById('ds160');
  assert.equal(ds160.editingOffByDefault, true);
  assert.deepEqual(ds160.allowedFormats, ['jpg']);
  assert.equal(ds160.maxKb, 240);
  assert.equal(evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 900, 900, 180 * 1024, 300, true, ds160, 'jpg').allPass, true);
  assert.equal(evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 900, 800, 180 * 1024, 300, true, ds160, 'jpg').allPass, false);
  assert.equal(evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 900, 900, 180 * 1024, 300, true, ds160, 'png').allPass, false);

  const dv = getUsPhotoPresetById('dv_lottery');
  assert.equal(dv.editingOffByDefault, true);
  assert.deepEqual(dv.allowedFormats, ['jpg']);
  assert.equal(evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 600, 600, 200 * 1024, 300, true, dv, 'jpg').allPass, true);
  assert.equal(evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 800, 800, 200 * 1024, 300, true, dv, 'jpg').allPass, false);

  const passport = getUsPhotoPresetById('us_passport');
  assert.equal(passport.editingOffByDefault, true);
  assert.equal(passport.minKb, 54);
  assert.equal(passport.maxKb, 10240);
  assert.equal(evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 1000, 1000, 40 * 1024, 300, true, passport, 'jpg').allPass, false);
  assert.equal(evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 1000, 1000, 500 * 1024, 300, true, passport, 'jpg').allPass, true);

  const usPrint = getUsPhotoPresetById('us_print');
  assert.equal(usPrint.editingOffByDefault, true);
  assert.equal(usPrint.highlightPrintStudio, true);
  assert.deepEqual(usPrint.allowedFormats, ['jpg', 'pdf']);
  assert.equal(isExportFormatAllowed(usPrint, 'pdf'), true);
  assert.equal(isExportFormatAllowed(usPrint, 'webp'), false);

  const student = getUsPhotoPresetById('student_linkedin');
  assert.equal(student.editingOffByDefault, false);
  assert.deepEqual(student.allowedFormats, ['jpg', 'png', 'webp', 'pdf']);
  assert.equal(evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 500, 700, 90 * 1024, 300, true, student, 'webp').allPass, true);
});

test('UK presets enforce editing defaults, no-manual-crop, pixels, KB bounds, format filtering, and Head Size check', () => {
  assert.equal(DEFAULT_UK_PRESET_ID, 'uk_passport_online');

  const online = getUkPhotoPresetById('uk_passport_online');
  assert.equal(online.editingOffByDefault, true);
  assert.equal(online.noManualCrop, true);
  assert.equal(online.isPassportPreset, true);
  assert.deepEqual(online.allowedFormats, ['jpg']);
  assert.equal(online.minKb, 50);
  assert.equal(online.maxKb, 10240);
  assert.equal(
    evaluateCountryRequirements(UK_PHOTO_PAGE_CONFIG, 750, 1000, 220 * 1024, 300, true, null, 'jpg', online, { cropZoom: 1, selectedPresetId: 'original' }).allPass,
    true
  );
  assert.equal(
    evaluateCountryRequirements(UK_PHOTO_PAGE_CONFIG, 500, 700, 220 * 1024, 300, true, null, 'jpg', online, { cropZoom: 1, selectedPresetId: 'original' }).allPass,
    false
  );
  assert.equal(
    evaluateCountryRequirements(UK_PHOTO_PAGE_CONFIG, 750, 1000, 30 * 1024, 300, true, null, 'jpg', online, { cropZoom: 1, selectedPresetId: 'original' }).allPass,
    false
  );
  // Manual crop / zoom fails Head Size check on UK Passport Online
  const croppedFail = evaluateCountryRequirements(UK_PHOTO_PAGE_CONFIG, 750, 1000, 220 * 1024, 300, true, null, 'jpg', online, { cropZoom: 1.5, selectedPresetId: 'original' });
  assert.equal(croppedFail.allPass, false);
  assert.equal(croppedFail.checks.find((c) => c.id === 'head')?.pass, false);

  const print = getUkPhotoPresetById('uk_passport_print');
  assert.equal(print.editingOffByDefault, true);
  assert.equal(print.isPassportPreset, true);
  assert.equal(print.highlightPrintStudio, true);
  assert.deepEqual(print.allowedFormats, ['jpg', 'pdf']);
  assert.equal(evaluateCountryRequirements(UK_PHOTO_PAGE_CONFIG, 413, 531, 180 * 1024, 300, true, null, 'jpg', print).allPass, true);

  const visa = getUkPhotoPresetById('uk_visa');
  assert.equal(visa.editingOffByDefault, true);
  assert.equal(visa.minKb, 50);
  assert.equal(visa.maxKb, 6144);
  assert.deepEqual(visa.allowedFormats, ['jpg']);
  assert.equal(evaluateCountryRequirements(UK_PHOTO_PAGE_CONFIG, 600, 750, 7 * 1024 * 1024, 300, true, null, 'jpg', visa).allPass, false);

  const railcard = getUkPhotoPresetById('railcard');
  assert.equal(railcard.editingOffByDefault, true);
  assert.equal(railcard.maxKb, 5120);
  assert.deepEqual(railcard.allowedFormats, ['jpg', 'png']);
  assert.equal(isUkExportFormatAllowed(railcard, 'png'), true);
  assert.equal(isUkExportFormatAllowed(railcard, 'pdf'), false);

  const provisional = getUkPhotoPresetById('provisional_licence');
  assert.equal(provisional.editingOffByDefault, true);
  assert.equal(provisional.highlightPrintStudio, true);
  assert.deepEqual(provisional.allowedFormats, ['jpg', 'pdf']);

  const uni = getUkPhotoPresetById('university_id');
  assert.equal(uni.editingOffByDefault, true);
  assert.deepEqual(uni.allowedFormats, ['jpg', 'png', 'webp', 'pdf']);

  const cv = getUkPhotoPresetById('cv_linkedin');
  assert.equal(cv.editingOffByDefault, false);
  assert.deepEqual(cv.allowedFormats, ['jpg', 'png', 'webp', 'pdf']);
  assert.equal(evaluateCountryRequirements(UK_PHOTO_PAGE_CONFIG, 800, 800, 120 * 1024, 300, true, null, 'webp', cv).allPass, true);
});

test('US and UK pages keep editing OFF by default with exact rejection warnings', () => {
  assert.equal(US_VISA_PAGE_CONFIG.editingOffByDefault, true);
  assert.equal(US_VISA_PAGE_CONFIG.expectedWidthPx, 600);
  assert.equal(US_VISA_PAGE_CONFIG.expectedHeightPx, 600);
  assert.equal(US_VISA_PAGE_CONFIG.maxKb, 240);
  assert.equal(
    US_VISA_PAGE_CONFIG.rejectionWarning,
    'Edited photos, including changed backgrounds, may be rejected for US and UK applications.'
  );
  assert.equal(US_VISA_PAGE_CONFIG.rejectionWarning, US_UK_REJECTION_WARNING);

  assert.equal(UK_VISA_PAGE_CONFIG.editingOffByDefault, true);
  assert.equal(UK_VISA_PAGE_CONFIG.defaultPreset, 'original');
  assert.equal(UK_VISA_PAGE_CONFIG.expectedWidthPx, 600);
  assert.equal(UK_VISA_PAGE_CONFIG.expectedHeightPx, 750);
  assert.equal(UK_VISA_PAGE_CONFIG.expectedDpi, 300);
  assert.equal(UK_VISA_PAGE_CONFIG.rejectionWarning, 'Software-altered photos may be rejected.');
  assert.equal(UK_VISA_PAGE_CONFIG.rejectionWarning, UK_REJECTION_WARNING);
});

test('Saudi eVisa keeps editing ON by default with 200x200 px, 5-100 KB, white background', () => {
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.editingOffByDefault, false);
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.rejectionWarning, undefined);
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.defaultBgColor, 'white');
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.defaultPreset, 'custom');
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.defaultCustomWidth, 200);
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.defaultCustomHeight, 200);
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.defaultCustomUnit, 'px');
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.minKb, 5);
  assert.equal(SAUDI_EVISA_PAGE_CONFIG.maxKb, 100);

  const pass = evaluateCountryRequirements(SAUDI_EVISA_PAGE_CONFIG, 200, 200, 25 * 1024, 300);
  assert.equal(pass.allPass, true);

  const tooSmall = evaluateCountryRequirements(SAUDI_EVISA_PAGE_CONFIG, 200, 200, 3 * 1024, 300);
  assert.equal(tooSmall.allPass, false);
  assert.equal(tooSmall.checks.find((c) => c.id === 'kb')?.pass, false);

  const tooLarge = evaluateCountryRequirements(SAUDI_EVISA_PAGE_CONFIG, 200, 200, 120 * 1024, 300);
  assert.equal(tooLarge.allPass, false);
  assert.equal(tooLarge.checks.find((c) => c.id === 'kb')?.pass, false);
});

test('country pages, US presets, and UK presets NEVER use forbidden words (official, accepted, guaranteed, compliant, approved)', () => {
  for (const page of COUNTRY_PAGES) {
    const strings = collectStrings(page);
    for (const str of strings) {
      const hits = findForbiddenWords(str);
      assert.deepEqual(
        hits,
        [],
        `Forbidden word(s) ${hits.join(', ')} found in ${page.path}: "${str}"`
      );
    }
  }
  for (const preset of US_PHOTO_PRESETS) {
    for (const str of collectStrings(preset)) {
      const hits = findForbiddenWords(str);
      assert.deepEqual(
        hits,
        [],
        `Forbidden word(s) ${hits.join(', ')} found in US preset ${preset.id}: "${str}"`
      );
    }
  }
  for (const preset of UK_PHOTO_PRESETS) {
    for (const str of collectStrings(preset)) {
      const hits = findForbiddenWords(str);
      assert.deepEqual(
        hits,
        [],
        `Forbidden word(s) ${hits.join(', ')} found in UK preset ${preset.id}: "${str}"`
      );
    }
  }
  for (const preset of SAUDI_PHOTO_PRESETS) {
    for (const str of collectStrings(preset)) {
      const hits = findForbiddenWords(str);
      assert.deepEqual(
        hits,
        [],
        `Forbidden word(s) ${hits.join(', ')} found in Saudi preset ${preset.id}: "${str}"`
      );
    }
  }
  for (const preset of PAKISTAN_PHOTO_PRESETS) {
    for (const str of collectStrings(preset)) {
      const hits = findForbiddenWords(str);
      assert.deepEqual(
        hits,
        [],
        `Forbidden word(s) ${hits.join(', ')} found in Pakistan preset ${preset.id}: "${str}"`
      );
    }
  }
  for (const preset of INDIA_PHOTO_PRESETS) {
    for (const str of collectStrings(preset)) {
      const hits = findForbiddenWords(str);
      assert.deepEqual(
        hits,
        [],
        `Forbidden word(s) ${hits.join(', ')} found in India preset ${preset.id}: "${str}"`
      );
    }
  }
});

test('/saudi-photo hub has 4 articles, 6 FAQs, 6 presets with source links, Iqama 40x60 mm page, and valid FAQ schema', () => {
  assert.equal(SAUDI_PHOTO_PAGE_CONFIG.path, '/saudi-photo');
  assert.equal(SAUDI_PHOTO_PAGE_CONFIG.helpArticles?.length, 4);
  assert.equal(SAUDI_PHOTO_PAGE_CONFIG.faqs.length, 6);
  assert.equal(SAUDI_PHOTO_PAGE_CONFIG.rejectionWarning, SAUDI_REJECTION_WARNING);
  assert.equal(SAUDI_PHOTO_PRESETS.length, 6);
  assert.equal(DEFAULT_SAUDI_PRESET_ID, 'saudi_evisa');

  for (const preset of SAUDI_PHOTO_PRESETS) {
    assert.ok(preset.sourceUrl.startsWith('https://'), `${preset.id} missing sourceUrl`);
    assert.ok(preset.sourceLabel.length > 3, `${preset.id} missing sourceLabel`);
    assert.equal(preset.lastChecked, '2026-12-26', `${preset.id} missing lastChecked`);
    assert.ok(preset.labelAr.length > 2, `${preset.id} missing Arabic label`);
  }

  assert.equal(SAUDI_IQAMA_PAGE_CONFIG.path, '/saudi-iqama-photo');
  assert.equal(SAUDI_IQAMA_PAGE_CONFIG.defaultCustomWidth, 40);
  assert.equal(SAUDI_IQAMA_PAGE_CONFIG.defaultCustomHeight, 60);
  assert.equal(SAUDI_IQAMA_PAGE_CONFIG.defaultCustomUnit, 'mm');
  assert.equal(SAUDI_IQAMA_PAGE_CONFIG.expectedWidthPx, 472);
  assert.equal(SAUDI_IQAMA_PAGE_CONFIG.expectedHeightPx, 709);

  const schemaJson = buildFaqSchemaJson(SAUDI_PHOTO_PAGE_CONFIG.faqs);
  const parsed = JSON.parse(schemaJson) as { '@type': string; mainEntity: unknown[] };
  assert.equal(parsed['@type'], 'FAQPage');
  assert.equal(parsed.mainEntity.length, 6);
});

test('Saudi presets enforce eVisa, Nusuk 200-300 KB warning + optional 200x200 <=18 KB, Iqama, Embassy choice, Study, and CV rules', () => {
  const evisa = getSaudiPhotoPresetById('saudi_evisa');
  assert.equal(evisa.editingOffByDefault, true);
  assert.equal(evisa.minKb, 5);
  assert.equal(evisa.maxKb, 100);
  assert.deepEqual(evisa.allowedFormats, ['jpg']);
  assert.equal(evaluateCountryRequirements(SAUDI_PHOTO_PAGE_CONFIG, 200, 200, 45 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, evisa).allPass, true);

  const nusukStd = resolveSaudiPresetWithVariants(getSaudiPhotoPresetById('nusuk_hajj_umrah'), 'standard');
  assert.equal(nusukStd.editingOffByDefault, true);
  assert.equal(nusukStd.minWidthPx, 480);
  assert.equal(nusukStd.minHeightPx, 640);
  assert.equal(nusukStd.maxKb, 1024);
  assert.equal(evaluateNusukTargetReachability(120 * 1024, 'standard').status, 'warn');
  assert.equal(evaluateNusukTargetReachability(250 * 1024, 'standard').status, 'ok');
  assert.equal(evaluateNusukTargetReachability(420 * 1024, 'standard').status, 'warn');

  const nusukLegacy = resolveSaudiPresetWithVariants(getSaudiPhotoPresetById('nusuk_hajj_umrah'), 'legacy_200');
  assert.equal(nusukLegacy.minWidthPx, 200);
  assert.equal(nusukLegacy.maxKb, 18);
  assert.equal(evaluateCountryRequirements(SAUDI_PHOTO_PAGE_CONFIG, 200, 200, 15 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, nusukLegacy).allPass, true);
  assert.equal(evaluateCountryRequirements(SAUDI_PHOTO_PAGE_CONFIG, 200, 200, 25 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, nusukLegacy).allPass, false);

  const embassy2x2 = resolveSaudiPresetWithVariants(getSaudiPhotoPresetById('embassy_visa_print'), 'standard', '2x2_in');
  assert.equal(embassy2x2.editingOffByDefault, true);
  assert.equal(embassy2x2.minWidthPx, 600);
  const embassy4x6 = resolveSaudiPresetWithVariants(getSaudiPhotoPresetById('embassy_visa_print'), 'standard', '4x6_cm');
  assert.equal(embassy4x6.minWidthPx, 472);
  assert.equal(embassy4x6.minHeightPx, 709);

  const study = getSaudiPhotoPresetById('study_saudi');
  assert.equal(study.maxKb, 100);
  assert.deepEqual(study.allowedFormats, ['jpg']);
  assert.equal(evaluateCountryRequirements(SAUDI_PHOTO_PAGE_CONFIG, 472, 709, 90 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, study).allPass, true);

  const cv = getSaudiPhotoPresetById('saudi_cv_jobs');
  assert.equal(cv.editingOffByDefault, false);
  assert.equal(isSaudiExportFormatAllowed(cv, 'webp'), true);
});

test('On-device Family ZIP builder produces valid local/central headers and sanitizes filenames', () => {
  assert.equal(sanitizeArchiveFilename('  Pilgrim #1 (Father)!  '), 'pilgrim-1-father');
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);

  const zip = createZipArchive([
    { filename: '01_ahmed_nusuk.jpg', data: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]) },
    { filename: '02_fatima_nusuk.jpg', data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) }
  ]);
  // Starts with ZIP local file header PK\x03\x04
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);
  // Ends with End of Central Directory PK\x05\x06 (22 bytes before EOF)
  const eocdOffset = zip.length - 22;
  assert.equal(zip[eocdOffset], 0x50);
  assert.equal(zip[eocdOffset + 1], 0x4b);
  assert.equal(zip[eocdOffset + 2], 0x05);
  assert.equal(zip[eocdOffset + 3], 0x06);
});

test('evaluateCountryRequirements checks dimensions, KB limit, and DPI accurately', () => {
  const ok = evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 600, 600, 120 * 1024, 300);
  assert.equal(ok.allPass, true);
  assert.ok(ok.checks.every((c) => c.pass));

  const badSize = evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 413, 531, 120 * 1024, 300);
  assert.equal(badSize.allPass, false);
  assert.equal(badSize.checks.find((c) => c.id === 'size')?.pass, false);

  const tooBig = evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 600, 600, 260 * 1024, 300);
  assert.equal(tooBig.allPass, false);
  assert.equal(tooBig.checks.find((c) => c.id === 'kb')?.pass, false);

  const lowDpi = evaluateCountryRequirements(US_VISA_PAGE_CONFIG, 600, 600, 100 * 1024, 150);
  assert.equal(lowDpi.allPass, false);
  assert.equal(lowDpi.checks.find((c) => c.id === 'dpi')?.pass, false);
});

test('/pakistan-photo has 4 articles, 6 FAQs, 8 presets with source links, and valid FAQPage schema', () => {
  assert.equal(PAKISTAN_PHOTO_PAGE_CONFIG.path, '/pakistan-photo');
  assert.equal(PAKISTAN_PHOTO_PAGE_CONFIG.helpArticles?.length, 4);
  assert.equal(PAKISTAN_PHOTO_PAGE_CONFIG.faqs.length, 6);
  assert.equal(PAKISTAN_PHOTO_PAGE_CONFIG.rejectionWarning, PAKISTAN_REJECTION_WARNING);
  assert.equal(PAKISTAN_PHOTO_PRESETS.length, 8);
  assert.equal(DEFAULT_PAKISTAN_PRESET_ID, 'fpsc_css');

  for (const preset of PAKISTAN_PHOTO_PRESETS) {
    assert.ok(preset.sourceUrl.startsWith('https://'), `${preset.id} missing sourceUrl`);
    assert.ok(preset.sourceLabel.length > 3, `${preset.id} missing sourceLabel`);
    assert.equal(preset.lastChecked, '2026-12-26', `${preset.id} missing lastChecked`);
  }

  const schemaJson = buildFaqSchemaJson(PAKISTAN_PHOTO_PAGE_CONFIG.faqs);
  const parsed = JSON.parse(schemaJson) as { '@type': string; mainEntity: unknown[] };
  assert.equal(parsed['@type'], 'FAQPage');
  assert.equal(parsed.mainEntity.length, 6);
});

test('Pakistan presets enforce FPSC/PPSC KB limits, passport editing-off default, DGIP 350x467, and CV multi-format', () => {
  const fpsc = getPakistanPhotoPresetById('fpsc_css');
  assert.equal(fpsc.maxKb, 30);
  assert.deepEqual(fpsc.allowedFormats, ['jpg']);
  assert.equal(evaluateCountryRequirements(PAKISTAN_PHOTO_PAGE_CONFIG, 300, 400, 26 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, fpsc).allPass, true);
  assert.equal(evaluateCountryRequirements(PAKISTAN_PHOTO_PAGE_CONFIG, 300, 400, 35 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, fpsc).allPass, false);

  const ppsc = getPakistanPhotoPresetById('ppsc');
  assert.equal(ppsc.maxKb, 25);
  assert.equal(ppsc.defaultBgColor, 'white');
  assert.equal(evaluateCountryRequirements(PAKISTAN_PHOTO_PAGE_CONFIG, 300, 400, 22 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, ppsc).allPass, true);
  assert.equal(evaluateCountryRequirements(PAKISTAN_PHOTO_PAGE_CONFIG, 300, 400, 28 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, ppsc).allPass, false);

  const dgip = getPakistanPhotoPresetById('dgip_passport');
  assert.equal(dgip.editingOffByDefault, true);
  assert.equal(dgip.minWidthPx, 350);
  assert.equal(dgip.minHeightPx, 467);
  assert.equal(dgip.maxKb, 3072);
  assert.equal(evaluateCountryRequirements(PAKISTAN_PHOTO_PAGE_CONFIG, 350, 467, 400 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, dgip).allPass, true);
  assert.equal(evaluateCountryRequirements(PAKISTAN_PHOTO_PAGE_CONFIG, 600, 600, 400 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, dgip).allPass, false);

  const pakPrint = getPakistanPhotoPresetById('pak_passport_print');
  assert.equal(pakPrint.editingOffByDefault, true);
  assert.equal(pakPrint.highlightPrintStudio, true);
  assert.equal(isPakistanExportFormatAllowed(pakPrint, 'pdf'), true);
  assert.equal(isPakistanExportFormatAllowed(pakPrint, 'png'), false);

  const cv = getPakistanPhotoPresetById('pak_cv');
  assert.equal(cv.editingOffByDefault, false);
  assert.deepEqual(cv.allowedFormats, ['jpg', 'png', 'webp', 'pdf']);
  assert.equal(evaluateCountryRequirements(PAKISTAN_PHOTO_PAGE_CONFIG, 600, 750, 120 * 1024, 300, true, null, 'webp', null, { cropZoom: 1 }, null, cv).allPass, true);
});

test('/india-photo has 4 articles, 6 FAQs, 5 presets with source links, and valid FAQPage schema', () => {
  assert.equal(INDIA_PHOTO_PAGE_CONFIG.path, '/india-photo');
  assert.equal(INDIA_PHOTO_PAGE_CONFIG.helpArticles?.length, 4);
  assert.equal(INDIA_PHOTO_PAGE_CONFIG.faqs.length, 6);
  assert.equal(INDIA_PHOTO_PAGE_CONFIG.rejectionWarning, INDIA_REJECTION_WARNING);
  assert.equal(INDIA_PHOTO_PRESETS.length, 5);
  assert.equal(DEFAULT_INDIA_PRESET_ID, 'ibps');

  for (const preset of INDIA_PHOTO_PRESETS) {
    assert.ok(preset.sourceUrl.startsWith('https://'), `${preset.id} missing sourceUrl`);
    assert.ok(preset.sourceLabel.length > 3, `${preset.id} missing sourceLabel`);
    assert.equal(preset.lastChecked, '2026-12-26', `${preset.id} missing lastChecked`);
  }

  const schemaJson = buildFaqSchemaJson(INDIA_PHOTO_PAGE_CONFIG.faqs);
  const parsed = JSON.parse(schemaJson) as { '@type': string; mainEntity: unknown[] };
  assert.equal(parsed['@type'], 'FAQPage');
  assert.equal(parsed.mainEntity.length, 6);
});

test('India presets enforce IBPS, SSC signature-only, UPSC, NEET/JEE, and Passport Seva rules', () => {
  const ibps = getIndiaPhotoPresetById('ibps');
  assert.equal(ibps.minWidthPx, 200);
  assert.equal(ibps.minHeightPx, 230);
  assert.equal(ibps.minKb, 20);
  assert.equal(ibps.maxKb, 50);
  assert.equal(ibps.signatureSpec?.widthPx, 140);
  assert.equal(ibps.signatureSpec?.heightPx, 60);
  assert.equal(ibps.signatureSpec?.minKb, 10);
  assert.equal(ibps.signatureSpec?.maxKb, 20);
  assert.equal(evaluateCountryRequirements(INDIA_PHOTO_PAGE_CONFIG, 200, 230, 35 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, null, ibps).allPass, true);
  assert.equal(evaluateCountryRequirements(INDIA_PHOTO_PAGE_CONFIG, 200, 230, 12 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, null, ibps).allPass, false);

  const ssc = getIndiaPhotoPresetById('ssc');
  assert.equal(ssc.signatureOnly, true);
  assert.equal(ssc.minKb, 10);
  assert.equal(ssc.maxKb, 20);
  assert.deepEqual(ssc.allowedFormats, ['jpg']);
  assert.equal(isIndiaExportFormatAllowed(ssc, 'png'), false);

  const upsc = getIndiaPhotoPresetById('upsc');
  assert.equal(upsc.minKb, 20);
  assert.equal(upsc.maxKb, 200);
  assert.equal(upsc.signatureSpec?.minKb, 20);
  assert.equal(upsc.signatureSpec?.maxKb, 100);
  assert.equal(evaluateCountryRequirements(INDIA_PHOTO_PAGE_CONFIG, 350, 450, 120 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, null, upsc).allPass, true);

  const neet = getIndiaPhotoPresetById('neet_jee');
  assert.equal(neet.minKb, 10);
  assert.equal(neet.maxKb, 200);
  assert.equal(evaluateCountryRequirements(INDIA_PHOTO_PAGE_CONFIG, 413, 531, 90 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, null, neet).allPass, true);

  const passport = getIndiaPhotoPresetById('passport_seva');
  assert.equal(passport.editingOffByDefault, true);
  assert.equal(passport.minWidthPx, 630);
  assert.equal(passport.minHeightPx, 810);
  assert.equal(passport.minKb, 10);
  assert.equal(passport.maxKb, 250);
  assert.equal(passport.defaultBgColor, 'white');
  assert.equal(evaluateCountryRequirements(INDIA_PHOTO_PAGE_CONFIG, 630, 810, 160 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, null, passport).allPass, true);
  assert.equal(evaluateCountryRequirements(INDIA_PHOTO_PAGE_CONFIG, 600, 600, 160 * 1024, 300, true, null, 'jpg', null, { cropZoom: 1 }, null, null, passport).allPass, false);
});



