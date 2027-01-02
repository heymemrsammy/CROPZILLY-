import assert from 'node:assert/strict';
import test from 'node:test';
import { WORKING_COPY_MAX_SIDE, computeConstrainedDimensions } from './mobilePerf.ts';
import { convertLogitsToRgbaMaskSync } from './pixelWorkerClient.ts';

test('WORKING_COPY_MAX_SIDE caps 3000x4000 preview working copy to 1200x1600 without upscaling small photos', () => {
  assert.equal(WORKING_COPY_MAX_SIDE, 1600);
  assert.deepEqual(computeConstrainedDimensions(3000, 4000, WORKING_COPY_MAX_SIDE), {
    width: 1200,
    height: 1600,
    scaled: true
  });
  assert.deepEqual(computeConstrainedDimensions(800, 1000, WORKING_COPY_MAX_SIDE), {
    width: 800,
    height: 1000,
    scaled: false
  });
});

test('convertLogitsToRgbaMaskSync applies exact numerically stable sigmoid math', () => {
  const logits = new Float32Array([-10, 0, 10, -2]);
  const rgba = convertLogitsToRgbaMaskSync(logits, 4, { applySigmoid: true });

  // -10 -> ~0, 0 -> 128, 10 -> ~255, -2 -> round(0.1192 * 255) = 30
  assert.equal(rgba[0], 0);
  assert.equal(rgba[3], 255);
  assert.equal(rgba[4], 128);
  assert.equal(rgba[5], 128);
  assert.equal(rgba[6], 128);
  assert.equal(rgba[7], 255);
  assert.equal(rgba[8], 255);
  assert.equal(rgba[12], 30);
});

test('convertLogitsToRgbaMaskSync supports detectSigmoid auto-detection for probability outputs', () => {
  const probs = new Float32Array([0, 0.5, 1.0, 0.2]);
  const rgba = convertLogitsToRgbaMaskSync(probs, 4, { detectSigmoid: true });
  assert.equal(rgba[0], 0);
  assert.equal(rgba[4], 128);
  assert.equal(rgba[8], 255);
  assert.equal(rgba[12], 51);

  const logits = new Float32Array([-5, 0, 5, 0.5]);
  const rgbaLogits = convertLogitsToRgbaMaskSync(logits, 4, { detectSigmoid: true });
  assert.ok(rgbaLogits[0] <= 2);
  assert.equal(rgbaLogits[4], 128);
  assert.ok(rgbaLogits[8] >= 253);
});
