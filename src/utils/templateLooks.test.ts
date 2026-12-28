import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTemplateLookToRgba,
  createTemplateLookStateFromPreset,
  DEFAULT_TEMPLATE_LOOK_STATE,
  hasActiveTemplateLook,
  PHOTO_LOOK_PRESETS,
  toggleTemplateFavouriteList
} from './templateLooks';

describe('Photo Looks template engine', () => {
  it('PHOTO_LOOK_PRESETS exposes all 10 required Photo Looks', () => {
    const names = PHOTO_LOOK_PRESETS.map((p) => p.name);
    assert.deepEqual(names, [
      'Natural',
      'Bright',
      'Soft Light',
      'Studio',
      'Warm',
      'Cool',
      'Crisp',
      'Matte',
      'Black and White',
      'Vintage'
    ]);
  });

  it('hasActiveTemplateLook is false for defaults and strength 0', () => {
    assert.equal(hasActiveTemplateLook(DEFAULT_TEMPLATE_LOOK_STATE), false);
    const zeroStrength = createTemplateLookStateFromPreset('warm', 0);
    assert.equal(hasActiveTemplateLook(zeroStrength), false);
    const activeWarm = createTemplateLookStateFromPreset('warm', 60);
    assert.equal(hasActiveTemplateLook(activeWarm), true);
  });

  it('applyTemplateLookToRgba renders Black and White as neutral monochrome at strength 100 and preserves alpha', () => {
    const w = 3;
    const h = 3;
    const src = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      src[i * 4] = 200;
      src[i * 4 + 1] = 110;
      src[i * 4 + 2] = 60;
      src[i * 4 + 3] = i === 0 ? 0 : 210;
    }

    const bwState = createTemplateLookStateFromPreset('bw', 100);
    const out = applyTemplateLookToRgba(src, w, h, bwState);

    // Transparent pixel remains strictly transparent
    assert.equal(out[3], 0);
    // Opaque pixel retains exact alpha and has R == G == B
    const p = 4;
    assert.equal(out[p + 3], 210);
    assert.equal(out[p], out[p + 1]);
    assert.equal(out[p + 1], out[p + 2]);
  });

  it('Strength slider scales Bright preset smoothly and keeps alpha untouched', () => {
    const src = new Uint8ClampedArray([
      120, 110, 100, 255,
      120, 110, 100, 180
    ]);
    const low = applyTemplateLookToRgba(src, 2, 1, createTemplateLookStateFromPreset('bright', 25));
    const high = applyTemplateLookToRgba(src, 2, 1, createTemplateLookStateFromPreset('bright', 100));

    assert.ok(high[0] > low[0]);
    assert.ok(low[0] > src[0]);
    assert.equal(low[3], 255);
    assert.equal(low[7], 180);
    assert.equal(high[7], 180);
  });

  it('Warm vs Cool shifts red/blue balance appropriately', () => {
    const src = new Uint8ClampedArray([140, 140, 140, 255]);
    const warmOut = applyTemplateLookToRgba(src, 1, 1, createTemplateLookStateFromPreset('warm', 100));
    const coolOut = applyTemplateLookToRgba(src, 1, 1, createTemplateLookStateFromPreset('cool', 100));

    assert.ok(warmOut[0] > warmOut[2], 'Warm should boost red relative to blue');
    assert.ok(coolOut[2] > coolOut[0], 'Cool should boost blue relative to red');
  });

  it('toggleTemplateFavouriteList adds and removes template IDs cleanly', () => {
    const added = toggleTemplateFavouriteList([], 'studio');
    assert.deepEqual(added, ['studio']);
    const addedTwo = toggleTemplateFavouriteList(added, 'bw');
    assert.deepEqual(addedTwo, ['studio', 'bw']);
    const removed = toggleTemplateFavouriteList(addedTwo, 'studio');
    assert.deepEqual(removed, ['bw']);
  });
});
