import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildApplyPatchFromParsedRules,
  parseFormRulesText
} from './formRulesParser';
import type { PresetBackgroundPolicy } from './backgroundStudio';

const openPolicy: PresetBackgroundPolicy = {
  isStrictOfficial: false,
  allowedCoreIds: ['white', 'lightblue', 'darkblue', 'grey'],
  allowedSolidHexes: null,
  allowCustomSolidColor: true,
  allowGradient: true,
  allowCustomImage: true,
  warningText: null
};

const strictPolicy: PresetBackgroundPolicy = {
  isStrictOfficial: true,
  allowedCoreIds: ['white'],
  allowedSolidHexes: ['#FFFFFF'],
  allowCustomSolidColor: false,
  allowGradient: false,
  allowCustomImage: false,
  warningText: 'Official white background required.'
};

describe('formRulesParser', () => {
  it('parses passport rules cleanly with no unrecognized clauses', () => {
    const res = parseFormRulesText('JPG, 35x45 mm, under 30 KB, white background');
    assert.equal(res.hasAnyMatch, true);
    assert.equal(res.size?.presetId, 'passport');
    assert.equal(res.size?.width, 35);
    assert.equal(res.size?.height, 45);
    assert.equal(res.fileSize?.maxKb, 30);
    assert.equal(res.fileSize?.minKb, null);
    assert.equal(res.format?.format, 'jpg');
    assert.equal(res.background?.bgColorType, 'white');
    assert.equal(res.background?.hex, '#FFFFFF');
    assert.deepEqual(res.unrecognized, []);
  });

  it('parses pixel range, JPEG alias, and multi-word light blue colour', () => {
    const res = parseFormRulesText('JPEG, 200×230 px, 20-50 KB, light blue background');
    assert.equal(res.size?.presetId, 'custom');
    assert.equal(res.size?.width, 200);
    assert.equal(res.size?.height, 230);
    assert.equal(res.size?.unit, 'px');
    assert.equal(res.fileSize?.minKb, 20);
    assert.equal(res.fileSize?.maxKb, 50);
    assert.equal(res.format?.format, 'jpg');
    assert.equal(res.background?.bgColorType, 'lightblue');
    assert.deepEqual(res.unrecognized, []);
  });

  it('surfaces unrecognized clauses honestly', () => {
    const res = parseFormRulesText(
      'JPG, 35x45 mm, under 30 KB, light blue background, no glasses, taken within 6 months'
    );
    assert.equal(res.background?.bgColorType, 'lightblue');
    assert.ok(res.unrecognized.some((u) => /no glasses/i.test(u)));
    assert.ok(res.unrecognized.some((u) => /taken within 6 months/i.test(u)));
  });

  it('handles MB limits, hex colours, and named presets', () => {
    const res = parseFormRulesText('Stamp size, 1 MB max, PNG, #D6EAF8');
    assert.equal(res.size?.presetId, 'stamp');
    assert.equal(res.fileSize?.maxKb, 1024);
    assert.equal(res.format?.format, 'png');
    assert.equal(res.background?.hex, '#D6EAF8');
  });

  it('returns empty state on blank input', () => {
    const res = parseFormRulesText('   ');
    assert.equal(res.hasAnyMatch, false);
    assert.deepEqual(res.unrecognized, []);
  });

  it('respects strict official background policy when building apply patch', () => {
    const res = parseFormRulesText('2x2 inch, max 240 KB, JPEG, blue background');
    const openPatch = buildApplyPatchFromParsedRules(res, openPolicy);
    assert.equal(openPatch.selectedPreset, 'us_visa');
    assert.equal(openPatch.customTargetKb, 240);
    assert.equal(openPatch.bgColor, 'blue');
    assert.equal(openPatch.backgroundBlockedByPolicy, undefined);

    const strictPatch = buildApplyPatchFromParsedRules(res, strictPolicy);
    assert.equal(strictPatch.selectedPreset, 'us_visa');
    assert.equal(strictPatch.bgColor, undefined);
    assert.equal(strictPatch.backgroundBlockedByPolicy, true);
    assert.ok(strictPatch.skippedNotes.length > 0);
  });
});
