import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAutoEnhanceAndHdrRgba,
  computeEsrganInputSize,
  computeTargetDimensions,
  computeTileGrid,
  getFallbackModelChain
} from './hdEnhance.ts';

test('computeTargetDimensions preserves exact crop ratio for 2K and 4K portrait & landscape', () => {
  const portrait2k = computeTargetDimensions(413, 531, '2k');
  assert.equal(portrait2k.height, 2048);
  assert.ok(Math.abs(portrait2k.width / portrait2k.height - 413 / 531) < 0.002);

  const portrait4k = computeTargetDimensions(413, 531, '4k');
  assert.equal(portrait4k.height, 4096);
  assert.ok(Math.abs(portrait4k.width / portrait4k.height - 413 / 531) < 0.002);

  const landscape2k = computeTargetDimensions(800, 600, '2k');
  assert.equal(landscape2k.width, 2048);
  assert.equal(landscape2k.height, 1536);

  const square4k = computeTargetDimensions(600, 600, '4k');
  assert.equal(square4k.width, 4096);
  assert.equal(square4k.height, 4096);
});

test('getFallbackModelChain steps down toward lighter ESRGAN models', () => {
  assert.deepEqual(getFallbackModelChain('thick'), ['thick', 'medium', 'slim']);
  assert.deepEqual(getFallbackModelChain('medium'), ['medium', 'slim']);
  assert.deepEqual(getFallbackModelChain('slim'), ['slim']);
});

test('computeEsrganInputSize caps neural input safely while keeping ratio', () => {
  const in2k = computeEsrganInputSize(413, 531, 2048, 2);
  assert.ok(in2k.height <= 1024 && in2k.height >= 64);
  assert.ok(Math.abs(in2k.width / in2k.height - 413 / 531) < 0.01);

  const in4k = computeEsrganInputSize(400, 400, 4096, 4);
  assert.ok(in4k.width <= 512 && in4k.height <= 512);
});

test('computeTileGrid calculates expected tile count', () => {
  const grid = computeTileGrid(200, 128, 64);
  assert.equal(grid.cols, 4);
  assert.equal(grid.rows, 2);
  assert.equal(grid.total, 8);
});

test('applyAutoEnhanceAndHdrRgba is bit-for-bit passthrough when OFF and preserves alpha when ON', () => {
  const w = 16;
  const h = 16;
  const src = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const v = 70 + (i % 16) * 6; // low-contrast range 70..160
    src[p] = v;
    src[p + 1] = v;
    src[p + 2] = v;
    src[p + 3] = (i * 17) % 256;
  }

  const unchanged = applyAutoEnhanceAndHdrRgba(src, w, h, false, 0);
  assert.deepEqual(unchanged, src);

  const enhanced = applyAutoEnhanceAndHdrRgba(src, w, h, true, 65);
  let minR = 255;
  let maxR = 0;
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    assert.equal(enhanced[p + 3], src[p + 3], 'Alpha must remain untouched');
    if (enhanced[p] < minR) minR = enhanced[p];
    if (enhanced[p] > maxR) maxR = enhanced[p];
  }
  assert.ok(maxR - minR > 160 - 70, 'Auto Enhance + HDR should widen tonal dynamic range');
});
