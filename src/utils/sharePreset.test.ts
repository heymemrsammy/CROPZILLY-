import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SHARE_PRESET_QUERY_PARAM,
  buildSharePresetUrl,
  buildSharedPresetPayload,
  decodeSharedPreset,
  describeSharedPreset,
  encodeSharedPreset,
  readSharedPresetFromSearch
} from './sharePreset';

describe('sharePreset', () => {
  it('round-trips size, KB, format, and custom colour without storing image data', () => {
    const payload = buildSharedPresetPayload({
      selectedPreset: 'custom',
      customWidth: 35,
      customHeight: 45,
      customUnit: 'mm',
      exportFormat: 'jpg',
      downloadPreset: 'custom_kb',
      customTargetKb: 30,
      bgColor: 'custom',
      customColor: '#1e3a8a'
    });

    const encoded = encodeSharedPreset(payload);
    const decoded = decodeSharedPreset(encoded);
    assert.ok(decoded);
    assert.equal(decoded.p, 'custom');
    assert.equal(decoded.w, 35);
    assert.equal(decoded.h, 45);
    assert.equal(decoded.u, 'mm');
    assert.equal(decoded.f, 'jpg');
    assert.equal(decoded.kb, 30);
    assert.equal(decoded.bg, 'custom');
    assert.equal(decoded.hex, '#1E3A8A');

    // Ensure no unexpected keys sneak through
    assert.deepEqual(Object.keys(decoded).sort(), ['bg', 'f', 'h', 'hex', 'kb', 'p', 'u', 'v', 'w']);
  });

  it('builds a clean URL query string and reads it back safely', () => {
    const payload = buildSharedPresetPayload({
      selectedPreset: 'passport',
      customWidth: 35,
      customHeight: 45,
      customUnit: 'mm',
      exportFormat: 'jpg',
      downloadPreset: 'under_50kb',
      customTargetKb: 80,
      bgColor: 'lightblue',
      customColor: '#FFFFFF'
    });
    const url = buildSharePresetUrl('https://cropzilly.example/', payload);
    assert.ok(url.includes(`${SHARE_PRESET_QUERY_PARAM}=`));
    const parsed = readSharedPresetFromSearch(new URL(url).search);
    assert.ok(parsed);
    assert.equal(parsed.p, 'passport');
    assert.equal(parsed.kb, 50);
    assert.equal(parsed.bg, 'lightblue');
    const summary = describeSharedPreset(parsed);
    assert.equal(summary.kb, 'Max 50 KB');
    assert.equal(summary.background, 'Light Blue');
  });

  it('rejects malformed, oversized, or wrong-version payloads', () => {
    assert.equal(decodeSharedPreset(''), null);
    assert.equal(decodeSharedPreset('not-valid-base64!!!'), null);
    assert.equal(decodeSharedPreset('a'.repeat(500)), null);
    const badVersion = btoa(JSON.stringify({ v: 2, p: 'passport' })).replace(/=+$/, '');
    assert.equal(decodeSharedPreset(badVersion), null);
    const badSize = btoa(JSON.stringify({ v: 1, p: 'custom', w: -5, h: 45, u: 'mm' })).replace(/=+$/, '');
    assert.equal(decodeSharedPreset(badSize), null);
  });
});
