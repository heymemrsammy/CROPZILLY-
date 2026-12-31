import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALMOST_DONE_MESSAGE,
  APPROX_MAX_PERCENT,
  WAITING_MESSAGES,
  WAITING_MESSAGE_INTERVAL_MS,
  computeProgressMeterState,
  getWaitingMessage
} from './waitingUi';

test('WAITING_MESSAGES contains all 7 requested phrases verbatim and changes every 4s', () => {
  assert.equal(WAITING_MESSAGE_INTERVAL_MS, 4000);
  assert.deepEqual([...WAITING_MESSAGES], [
    'Good things take a little time...',
    "Hang tight, we're working on your photo.",
    'Tracing your hair carefully...',
    'Quality work needs patience.',
    'Cleaning the edges for you...',
    'Still here, still working!',
    'Thanks for waiting...'
  ]);
  assert.equal(getWaitingMessage(0, 20), WAITING_MESSAGES[0]);
  assert.equal(getWaitingMessage(3999, 20), WAITING_MESSAGES[0]);
  assert.equal(getWaitingMessage(4000, 20), WAITING_MESSAGES[1]);
  assert.equal(getWaitingMessage(28000, 50), WAITING_MESSAGES[0]);
});

test('getWaitingMessage shows "Almost done." strictly above 85%', () => {
  assert.notEqual(getWaitingMessage(12000, 85), ALMOST_DONE_MESSAGE);
  assert.equal(getWaitingMessage(0, 86), ALMOST_DONE_MESSAGE);
  assert.equal(getWaitingMessage(16000, 95), ALMOST_DONE_MESSAGE);
});

test('computeProgressMeterState uses real progress when available and caps approx strictly at 95%', () => {
  const real = computeProgressMeterState({ stage: 'extracting', label: 'Downloading HD hair model', percent: 42 }, 5000, false);
  assert.equal(real.percent, 42);
  assert.equal(real.isApprox, false);
  assert.equal(real.isNearDone, false);

  const approxLate = computeProgressMeterState({ stage: 'extracting', label: 'Running Standard (Cloud)' }, 600000, false);
  assert.equal(approxLate.isApprox, true);
  assert.equal(approxLate.percent, APPROX_MAX_PERCENT);
  assert.equal(approxLate.percent, 95);
  assert.equal(approxLate.isNearDone, true);
});
