import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HUB_TOOL_NAV,
  LIVE_STUDENT_COUNTRY_CONFIGS,
  STUDENT_COUNTRY_ROLLOUT,
  buildHubCountryFaqSchemaJson,
  evaluateHubPresetPhoto,
  getStudentCountryConfig
} from './studentHubConfigs.ts';

const FORBIDDEN_WORDS = ['official', 'guaranteed', 'approved', 'compliant', 'accepted'];

test('Shared Student Hub enables all 6 countries with 7 identical tools', () => {
  assert.deepEqual(Object.keys(LIVE_STUDENT_COUNTRY_CONFIGS), [
    'usa',
    'uk',
    'saudi-arabia',
    'india',
    'pakistan',
    'uae'
  ]);
  assert.equal(HUB_TOOL_NAV.length, 7);
  assert.equal(STUDENT_COUNTRY_ROLLOUT.length, 6);
  for (const entry of STUDENT_COUNTRY_ROLLOUT) {
    assert.ok(getStudentCountryConfig(entry.slug), `Expected ${entry.slug} to be live`);
  }
});

test('USA presets keep SAT unknown limits custom, enforce ACT & DS-160 rules, and default editing OFF', () => {
  const usa = getStudentCountryConfig('usa');
  assert.ok(usa);
  const byId = new Map(usa.presets.map((p) => [p.id, p]));

  const sat = byId.get('usa-sat')!;
  assert.equal(sat.editingOffByDefault, true);
  assert.ok(sat.rejectionWarning.length > 10);
  assert.equal(sat.minLongSidePx, null);
  assert.equal(sat.maxKb, null);

  const act = byId.get('usa-act')!;
  assert.equal(act.editingOffByDefault, true);
  assert.equal(act.minLongSidePx, 640);
  assert.equal(act.minShortSidePx, 480);
  assert.equal(act.maxKb, 5120);
  assert.equal(act.requirePortrait, true);

  const ds = byId.get('usa-ds160')!;
  assert.equal(ds.editingOffByDefault, true);
  assert.equal(ds.requireSquare, true);
  assert.equal(ds.minLongSidePx, 600);
  assert.equal(ds.maxSidePx, 1200);
  assert.equal(ds.maxKb, 240);
});

test('evaluateHubPresetPhoto marks unknown limits custom and validates ACT & DS-160 strictly', () => {
  const usa = getStudentCountryConfig('usa')!;
  const sat = usa.presets.find((p) => p.id === 'usa-sat')!;
  const act = usa.presets.find((p) => p.id === 'usa-act')!;
  const ds = usa.presets.find((p) => p.id === 'usa-ds160')!;

  const satRes = evaluateHubPresetPhoto(sat, {
    fileName: 'sat.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 300 * 1024,
    width: 800,
    height: 1000
  });
  assert.equal(satRes.overallPass, true);
  assert.ok(satRes.rows.every((r) => r.status === 'custom'));

  const actBad = evaluateHubPresetPhoto(act, {
    fileName: 'bad.webp',
    mimeType: 'image/webp',
    sizeBytes: 6 * 1024 * 1024,
    width: 500,
    height: 400
  });
  assert.equal(actBad.overallPass, false);
  assert.ok(actBad.rows.every((r) => r.status === 'fail'));

  const dsOk = evaluateHubPresetPhoto(ds, {
    fileName: 'visa.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 180 * 1024,
    width: 800,
    height: 800
  });
  assert.equal(dsOk.overallPass, true);

  const dsBad = evaluateHubPresetPhoto(ds, {
    fileName: 'visa.png',
    mimeType: 'image/png',
    sizeBytes: 300 * 1024,
    width: 800,
    height: 1000
  });
  assert.equal(dsBad.overallPass, false);
});

test('USA config has 5 FAQs, valid FAQPage JSON-LD, and zero forbidden words', () => {
  const usa = getStudentCountryConfig('usa')!;
  assert.equal(usa.faqs.length, 5);

  const allText = [
    usa.seo.title,
    usa.seo.description,
    usa.seo.h1,
    usa.guideTitle,
    usa.guideIntro,
    ...usa.guideSteps,
    ...usa.presets.flatMap((p) => [p.label, p.shortSpec, p.rejectionWarning, ...p.notes]),
    ...usa.faqs.flatMap((f) => [f.question, f.answer])
  ]
    .join(' ')
    .toLowerCase();

  for (const word of FORBIDDEN_WORDS) {
    assert.ok(
      !new RegExp(`\\b${word}\\b`, 'i').test(allText),
      `Forbidden word "${word}" appeared in USA hub config`
    );
  }

  const schema = JSON.parse(buildHubCountryFaqSchemaJson(usa));
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, 5);
});

test('UK presets enforce Student Visa & Railcard rules, keep University ID custom, and avoid forbidden words', () => {
  const uk = getStudentCountryConfig('uk');
  assert.ok(uk);
  assert.equal(uk.isoCode, 'gb');
  assert.equal(uk.faqs.length, 5);

  const byId = new Map(uk.presets.map((p) => [p.id, p]));
  const visa = byId.get('uk-student-visa')!;
  assert.equal(visa.editingOffByDefault, true);
  assert.equal(visa.requirePortrait, true);
  assert.equal(visa.minShortSidePx, 600);
  assert.equal(visa.minLongSidePx, 750);
  assert.equal(visa.minKb, 50);
  assert.equal(visa.maxKb, 6144);

  const uni = byId.get('uk-university-id')!;
  assert.equal(uni.editingOffByDefault, true);
  assert.equal(uni.minLongSidePx, null);
  assert.equal(uni.maxKb, null);
  assert.deepEqual(uni.allowedFormats, []);

  const rail = byId.get('uk-railcard')!;
  assert.equal(rail.editingOffByDefault, true);
  assert.equal(rail.maxKb, 5120);
  assert.deepEqual(rail.allowedFormats, ['jpg', 'jpeg', 'png']);

  const visaOk = evaluateHubPresetPhoto(visa, {
    fileName: 'uk-visa.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 350 * 1024,
    width: 600,
    height: 750
  });
  assert.equal(visaOk.overallPass, true);

  const visaSmallKb = evaluateHubPresetPhoto(visa, {
    fileName: 'uk-visa.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 25 * 1024,
    width: 600,
    height: 750
  });
  assert.equal(visaSmallKb.overallPass, false);

  const allText = [
    uk.seo.title,
    uk.seo.description,
    uk.seo.h1,
    uk.guideTitle,
    uk.guideIntro,
    ...uk.guideSteps,
    ...uk.presets.flatMap((p) => [p.label, p.shortSpec, p.rejectionWarning, ...p.notes]),
    ...uk.faqs.flatMap((f) => [f.question, f.answer])
  ]
    .join(' ')
    .toLowerCase();

  for (const word of FORBIDDEN_WORDS) {
    assert.ok(
      !new RegExp(`\\b${word}\\b`, 'i').test(allText),
      `Forbidden word "${word}" appeared in UK hub config`
    );
  }

  const schema = JSON.parse(buildHubCountryFaqSchemaJson(uk));
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, 5);
});

test('Saudi Arabia config preserves flag text ratio, enforces Study in Saudi under 100 KB, and avoids forbidden words', () => {
  const sa = getStudentCountryConfig('saudi-arabia');
  assert.ok(sa);
  assert.equal(sa.isoCode, 'sa');
  assert.equal(sa.preserveTextRatio, true);
  assert.equal(sa.faqs.length, 5);

  const study = sa.presets.find((p) => p.id === 'sa-study-in-saudi')!;
  assert.equal(study.editingOffByDefault, true);
  assert.equal(study.requirePortrait, true);
  assert.equal(study.maxKb, 100);
  assert.deepEqual(study.allowedFormats, ['jpg', 'jpeg']);

  const ok = evaluateHubPresetPhoto(study, {
    fileName: 'study.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 85 * 1024,
    width: 472,
    height: 709
  });
  assert.equal(ok.overallPass, true);

  const tooBig = evaluateHubPresetPhoto(study, {
    fileName: 'study.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 150 * 1024,
    width: 472,
    height: 709
  });
  assert.equal(tooBig.overallPass, false);

  const allText = [
    sa.seo.title,
    sa.seo.description,
    sa.seo.h1,
    sa.guideTitle,
    sa.guideIntro,
    ...sa.guideSteps,
    ...sa.presets.flatMap((p) => [p.label, p.shortSpec, p.rejectionWarning, ...p.notes]),
    ...sa.faqs.flatMap((f) => [f.question, f.answer])
  ]
    .join(' ')
    .toLowerCase();

  for (const word of FORBIDDEN_WORDS) {
    assert.ok(
      !new RegExp(`\\b${word}\\b`, 'i').test(allText),
      `Forbidden word "${word}" appeared in Saudi Arabia hub config`
    );
  }

  const schema = JSON.parse(buildHubCountryFaqSchemaJson(sa));
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, 5);
});

test('India config validates IBPS, SSC signature, UPSC, and NEET/JEE rules, keeps unknown px custom, and avoids forbidden words', () => {
  const india = getStudentCountryConfig('india');
  assert.ok(india);
  assert.equal(india.isoCode, 'in');
  assert.equal(india.preserveTextRatio, false);
  assert.equal(india.faqs.length, 5);
  assert.equal(india.signatureDefaults.widthPx, 140);
  assert.equal(india.signatureDefaults.heightPx, 60);
  assert.equal(india.signatureDefaults.minKb, 10);
  assert.equal(india.signatureDefaults.maxKb, 20);

  const byId = new Map(india.presets.map((p) => [p.id, p]));
  const ibps = byId.get('in-ibps')!;
  assert.equal(ibps.editingOffByDefault, true);
  assert.equal(ibps.requirePortrait, true);
  assert.equal(ibps.minShortSidePx, 200);
  assert.equal(ibps.minLongSidePx, 230);
  assert.equal(ibps.maxSidePx, 230);
  assert.equal(ibps.minKb, 20);
  assert.equal(ibps.maxKb, 50);

  const ssc = byId.get('in-ssc')!;
  assert.equal(ssc.editingOffByDefault, true);
  assert.equal(ssc.minLongSidePx, null);
  assert.equal(ssc.minKb, 10);
  assert.equal(ssc.maxKb, 20);

  const upsc = byId.get('in-upsc')!;
  assert.equal(upsc.editingOffByDefault, true);
  assert.equal(upsc.minLongSidePx, null);
  assert.equal(upsc.minKb, 20);
  assert.equal(upsc.maxKb, 200);

  const neet = byId.get('in-neet-jee')!;
  assert.equal(neet.editingOffByDefault, true);
  assert.equal(neet.minLongSidePx, null);
  assert.equal(neet.minKb, 10);
  assert.equal(neet.maxKb, 200);

  const ibpsOk = evaluateHubPresetPhoto(ibps, {
    fileName: 'ibps.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 35 * 1024,
    width: 200,
    height: 230
  });
  assert.equal(ibpsOk.overallPass, true);

  const ibpsTooSmall = evaluateHubPresetPhoto(ibps, {
    fileName: 'ibps.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 15 * 1024,
    width: 200,
    height: 230
  });
  assert.equal(ibpsTooSmall.overallPass, false);

  const sscOk = evaluateHubPresetPhoto(ssc, {
    fileName: 'ssc-sig.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 14 * 1024,
    width: 300,
    height: 100
  });
  assert.equal(sscOk.overallPass, true);

  const upscTooBig = evaluateHubPresetPhoto(upsc, {
    fileName: 'upsc.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 240 * 1024,
    width: 400,
    height: 500
  });
  assert.equal(upscTooBig.overallPass, false);

  const neetOk = evaluateHubPresetPhoto(neet, {
    fileName: 'neet.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 90 * 1024,
    width: 400,
    height: 500
  });
  assert.equal(neetOk.overallPass, true);

  const allText = [
    india.seo.title,
    india.seo.description,
    india.seo.h1,
    india.guideTitle,
    india.guideIntro,
    india.signatureDefaults.note,
    ...india.guideSteps,
    ...india.presets.flatMap((p) => [p.label, p.shortSpec, p.rejectionWarning, ...p.notes]),
    ...india.faqs.flatMap((f) => [f.question, f.answer])
  ]
    .join(' ')
    .toLowerCase();

  for (const word of FORBIDDEN_WORDS) {
    assert.ok(
      !new RegExp(`\\b${word}\\b`, 'i').test(allText),
      `Forbidden word "${word}" appeared in India hub config`
    );
  }

  const schema = JSON.parse(buildHubCountryFaqSchemaJson(india));
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, 5);
});

test('Pakistan config validates FPSC/CSS under 30 KB, PPSC under 25 KB, keeps NTS & University custom, and avoids forbidden words', () => {
  const pk = getStudentCountryConfig('pakistan');
  assert.ok(pk);
  assert.equal(pk.isoCode, 'pk');
  assert.equal(pk.preserveTextRatio, false);
  assert.equal(pk.faqs.length, 5);

  const byId = new Map(pk.presets.map((p) => [p.id, p]));
  const fpsc = byId.get('pk-fpsc-css')!;
  assert.equal(fpsc.editingOffByDefault, true);
  assert.equal(fpsc.maxKb, 30);
  assert.equal(fpsc.minLongSidePx, null);

  const ppsc = byId.get('pk-ppsc')!;
  assert.equal(ppsc.editingOffByDefault, true);
  assert.equal(ppsc.maxKb, 25);
  assert.equal(ppsc.minLongSidePx, null);

  const nts = byId.get('pk-nts')!;
  assert.equal(nts.editingOffByDefault, true);
  assert.equal(nts.maxKb, null);
  assert.deepEqual(nts.allowedFormats, []);

  const uni = byId.get('pk-university')!;
  assert.equal(uni.editingOffByDefault, true);
  assert.equal(uni.maxKb, null);
  assert.deepEqual(uni.allowedFormats, []);

  assert.equal(
    evaluateHubPresetPhoto(fpsc, {
      fileName: 'fpsc.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 28 * 1024,
      width: 300,
      height: 400
    }).overallPass,
    true
  );

  assert.equal(
    evaluateHubPresetPhoto(fpsc, {
      fileName: 'fpsc.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 35 * 1024,
      width: 300,
      height: 400
    }).overallPass,
    false
  );

  assert.equal(
    evaluateHubPresetPhoto(ppsc, {
      fileName: 'ppsc.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 27 * 1024,
      width: 300,
      height: 400
    }).overallPass,
    false
  );

  const ntsRes = evaluateHubPresetPhoto(nts, {
    fileName: 'nts.png',
    mimeType: 'image/png',
    sizeBytes: 90 * 1024,
    width: 400,
    height: 500
  });
  assert.equal(ntsRes.overallPass, true);
  assert.ok(ntsRes.rows.every((r) => r.status === 'custom'));

  const allText = [
    pk.seo.title,
    pk.seo.description,
    pk.seo.h1,
    pk.guideTitle,
    pk.guideIntro,
    pk.signatureDefaults.note,
    ...pk.guideSteps,
    ...pk.presets.flatMap((p) => [p.label, p.shortSpec, p.rejectionWarning, ...p.notes]),
    ...pk.faqs.flatMap((f) => [f.question, f.answer])
  ]
    .join(' ')
    .toLowerCase();

  for (const word of FORBIDDEN_WORDS) {
    assert.ok(
      !new RegExp(`\\b${word}\\b`, 'i').test(allText),
      `Forbidden word "${word}" appeared in Pakistan hub config`
    );
  }

  const schema = JSON.parse(buildHubCountryFaqSchemaJson(pk));
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, 5);
});

test('UAE config validates Student Residence Visa portrait & custom bounds, University ID custom, and avoids forbidden words', () => {
  const uae = getStudentCountryConfig('uae');
  assert.ok(uae);
  assert.equal(uae.isoCode, 'ae');
  assert.equal(uae.preserveTextRatio, false);
  assert.equal(uae.faqs.length, 5);

  const byId = new Map(uae.presets.map((p) => [p.id, p]));
  const visa = byId.get('ae-student-visa')!;
  assert.equal(visa.editingOffByDefault, true);
  assert.equal(visa.requirePortrait, true);
  assert.equal(visa.minLongSidePx, null);
  assert.equal(visa.maxKb, null);
  assert.deepEqual(visa.allowedFormats, []);

  const uni = byId.get('ae-university-id')!;
  assert.equal(uni.editingOffByDefault, true);
  assert.equal(uni.requirePortrait, false);
  assert.equal(uni.maxKb, null);
  assert.deepEqual(uni.allowedFormats, []);

  assert.equal(
    evaluateHubPresetPhoto(visa, {
      fileName: 'uae-visa.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 180 * 1024,
      width: 508,
      height: 650
    }).overallPass,
    true
  );

  assert.equal(
    evaluateHubPresetPhoto(visa, {
      fileName: 'uae-visa.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 180 * 1024,
      width: 650,
      height: 508
    }).overallPass,
    false
  );

  const allText = [
    uae.seo.title,
    uae.seo.description,
    uae.seo.h1,
    uae.guideTitle,
    uae.guideIntro,
    uae.signatureDefaults.note,
    ...uae.guideSteps,
    ...uae.presets.flatMap((p) => [p.label, p.shortSpec, p.rejectionWarning, ...p.notes]),
    ...uae.faqs.flatMap((f) => [f.question, f.answer])
  ]
    .join(' ')
    .toLowerCase();

  for (const word of FORBIDDEN_WORDS) {
    assert.ok(
      !new RegExp(`\\b${word}\\b`, 'i').test(allText),
      `Forbidden word "${word}" appeared in UAE hub config`
    );
  }

  const schema = JSON.parse(buildHubCountryFaqSchemaJson(uae));
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, 5);
});
