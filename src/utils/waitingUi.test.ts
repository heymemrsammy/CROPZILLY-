import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPROX_MAX_PERCENT,
  SHORT_WAITING_WORDS,
  SHORT_WORDS_INTERVAL_MS,
  WAITING_MESSAGES,
  WAITING_MESSAGE_INTERVAL_MS,
  computeDesktopStudioLayout,
  computeProcessingFrameBox,
  computeProgressMeterState,
  createShuffledDeck,
  ensureShuffledSequenceLength,
  getShortWaitingWord
} from './waitingUi';

test('WAITING_MESSAGES contains all 8 requested long messages verbatim and changes every 3s', () => {
  assert.equal(WAITING_MESSAGE_INTERVAL_MS, 3000);
  assert.deepEqual([...WAITING_MESSAGES], [
    'Good things take a little time, thank you for waiting...',
    'We are carefully separating you from the background...',
    'Every strand of hair gets our full attention...',
    'Your studio-style photo is slowly coming together...',
    'The first run can take longer while tools load...',
    'Sit back for a moment, the edges are being cleaned...',
    'Patience now, a neat photo for your form soon...',
    'Still working for you, please keep this tab open...'
  ]);
});

test('createShuffledDeck & ensureShuffledSequenceLength show every long message without repeats until all are shown', () => {
  let seed = 0.37;
  const rng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const deck = createShuffledDeck(WAITING_MESSAGES, rng);
  assert.equal(deck.length, WAITING_MESSAGES.length);
  assert.equal(new Set(deck).size, WAITING_MESSAGES.length);

  const extended = ensureShuffledSequenceLength([], 11, WAITING_MESSAGES, rng);
  assert.equal(extended.length, 16);
  assert.equal(new Set(extended.slice(0, 8)).size, 8);
  assert.equal(new Set(extended.slice(8, 16)).size, 8);
  assert.notEqual(extended[7], extended[8]);
});

test('SHORT_WAITING_WORDS contains all 6 exact phrases and cycles every 2s', () => {
  assert.equal(SHORT_WORDS_INTERVAL_MS, 2000);
  assert.deepEqual([...SHORT_WAITING_WORDS], [
    'Working on hair...',
    'Finding edges...',
    'Doing magic...',
    'Cleaning corners...',
    'Almost shaping...',
    'Polishing photo...'
  ]);
  assert.equal(getShortWaitingWord(0), SHORT_WAITING_WORDS[0]);
  assert.equal(getShortWaitingWord(1999), SHORT_WAITING_WORDS[0]);
  assert.equal(getShortWaitingWord(2000), SHORT_WAITING_WORDS[1]);
  assert.equal(getShortWaitingWord(10000), SHORT_WAITING_WORDS[5]);
  assert.equal(getShortWaitingWord(12000), SHORT_WAITING_WORDS[0]);
});

test('computeProcessingFrameBox fits the photo own natural aspect ratio as large as height allows', () => {
  // Tall portrait (2:3) on desktop stage
  const tallDesktop = computeProcessingFrameBox(1000, 700, false, 2 / 3);
  assert.equal(tallDesktop.height, 658);
  assert.equal(tallDesktop.width, Math.round(658 * (2 / 3)));

  // Wide landscape (16:9) capped by stage width so it never clips
  const wideDesktop = computeProcessingFrameBox(800, 700, false, 16 / 9);
  assert.equal(wideDesktop.width, 752);
  assert.equal(wideDesktop.height, Math.round(752 / (16 / 9)));

  // Mobile portrait
  const mobile = computeProcessingFrameBox(360, 500, true, 4 / 5);
  assert.ok(mobile.width <= Math.floor(360 * 0.92));
  assert.ok(mobile.height <= Math.floor(500 * 0.92));
  assert.ok(Math.abs(mobile.width / mobile.height - 4 / 5) < 0.02);
});

test('computeDesktopStudioLayout sizes canvas to photo + ~24px each side and panel 420-640px', () => {
  // Tall photo at 1366x768 (availW=1310, stageH=574)
  const tall1366 = computeDesktopStudioLayout(1310, 574, 2 / 3);
  assert.ok(tall1366.canvasWidth >= 420);
  assert.equal(tall1366.canvasWidth, Math.round(574 * (2 / 3)) + 48);
  assert.equal(tall1366.panelWidth, 640);

  // Tall photo at 1920x1080 (availW=1864, stageH=886)
  const tall1920 = computeDesktopStudioLayout(1864, 886, 2 / 3);
  assert.equal(tall1920.canvasWidth, Math.round(886 * (2 / 3)) + 48);
  assert.equal(tall1920.panelWidth, 640);
  assert.ok(tall1920.canvasWidth + tall1920.panelWidth < 1864);

  // Wide photo at 1366x768 keeps panel >= 420px
  const wide1366 = computeDesktopStudioLayout(1310, 574, 16 / 9);
  assert.equal(wide1366.panelWidth, 420);
  assert.equal(wide1366.canvasWidth, 1310 - 420);

  // Narrow desktop 1024px (availW=968) stays within bounds
  const narrow1024 = computeDesktopStudioLayout(968, 574, 4 / 5);
  assert.ok(narrow1024.canvasWidth >= 420);
  assert.ok(narrow1024.panelWidth >= 420 && narrow1024.panelWidth <= 640);
});

test('computeProgressMeterState uses real progress when available and caps approx strictly at 95%', () => {
  const real = computeProgressMeterState(
    { stage: 'extracting', label: 'Downloading HD hair model', percent: 42 },
    5000,
    false
  );
  assert.equal(real.percent, 42);
  assert.equal(real.isApprox, false);
  assert.equal(real.isNearDone, false);

  const approxLate = computeProgressMeterState(
    { stage: 'extracting', label: 'Running Standard (Cloud)' },
    600000,
    false
  );
  assert.equal(approxLate.isApprox, true);
  assert.equal(approxLate.percent, APPROX_MAX_PERCENT);
  assert.equal(approxLate.percent, 95);
  assert.equal(approxLate.isNearDone, true);
});
