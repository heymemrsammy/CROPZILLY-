import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HD_LIMIT_MESSAGE,
  PROCESSING_STEPPER_ITEMS,
  computeFittedPreviewBox,
  deriveProcessingOverlayState,
  formatEngineBadgeState,
  getRotatingProcessingMessage,
  hasStudioUnsavedEdits,
  isQuotaOrRateLimitError,
  sanitizeUserDisplayText,
  shouldShowProcessingCancel
} from './processingUi';

test('computeFittedPreviewBox targets >=90% of free width or height while preserving aspect ratio without overflow', () => {
  const box = computeFittedPreviewBox(920, 720, 35 / 45, 0.94);
  assert.equal(box.height, Math.floor(720 * 0.94));
  assert.equal(Math.round((box.width / box.height) * 100), Math.round((35 / 45) * 100));
  assert.ok(box.width <= 920);
  assert.ok(box.height <= 720);

  const mobile = computeFittedPreviewBox(342, 600, 1, 0.94);
  assert.equal(mobile.width, Math.floor(342 * 0.94));
  assert.equal(mobile.height, Math.floor(342 * 0.94));

  const passportMobile = computeFittedPreviewBox(359, 440, 35 / 45, 0.94);
  assert.ok(passportMobile.height >= 440 * 0.9 || passportMobile.width >= 359 * 0.9);
  assert.ok(passportMobile.width <= 359 && passportMobile.height <= 440);
});

test('getRotatingProcessingMessage cycles exact 7 phrases every 2s and holds on final message', () => {
  assert.equal(getRotatingProcessingMessage(0, false), 'Studying your photo...');
  assert.equal(getRotatingProcessingMessage(1999, false), 'Studying your photo...');
  assert.equal(getRotatingProcessingMessage(2000, false), 'Finding the person...');
  assert.equal(getRotatingProcessingMessage(4000, false), 'Tracing every strand...');
  assert.equal(getRotatingProcessingMessage(6000, false), 'Cleaning the edges...');
  assert.equal(getRotatingProcessingMessage(8000, false), 'Mixing the perfect background...');
  assert.equal(getRotatingProcessingMessage(10000, false), 'Polishing the details...');
  assert.equal(getRotatingProcessingMessage(12000, false), 'Still working, hang tight...');
  assert.equal(getRotatingProcessingMessage(60000, false), 'Still working, hang tight...');
  assert.equal(getRotatingProcessingMessage(8000, true), 'Mixing the perfect background...');

  assert.equal(shouldShowProcessingCancel(0), false);
  assert.equal(shouldShowProcessingCancel(3999), false);
  assert.equal(shouldShowProcessingCancel(4000), true);
  assert.equal(shouldShowProcessingCancel(15000), true);
});

test('sanitizeUserDisplayText removes all model, engine, and provider names', () => {
  const messy = 'Matting-HR on Hugging Face Spaces (ZhengPeng7/BiRefNet_demo) with BiRefNet 512 & ESRGAN ONNX fallback';
  const clean = sanitizeUserDisplayText(messy);
  assert.equal(/birefnet|matting|general hd|hugging|zhengpeng|esrgan|onnx/i.test(clean), false);
  assert.ok(clean.includes('Standard'));
});

test('deriveProcessingOverlayState exposes 4-step stepper, hides technical names, and sets isNearEnd honestly', () => {
  assert.deepEqual(
    PROCESSING_STEPPER_ITEMS.map((s) => s.label),
    ['Prepare', 'Remove background', 'Refine hair', 'Render']
  );

  const fallbackState = deriveProcessingOverlayState(
    {
      stage: 'extracting',
      label: 'Cloud unavailable — loading BiRefNet 512 fallback...',
      detail: 'camclo/birefnet-lite-512 (local 512×512)'
    },
    false
  );
  assert.equal(fallbackState.isFallback, true);
  assert.equal(fallbackState.isNearEnd, false);
  assert.equal(fallbackState.headline, 'Standard (on-device)');
  assert.equal(fallbackState.headline.toLowerCase().includes('uploading'), false);
  assert.equal(/birefnet|camclo|lite/i.test(fallbackState.detail ?? ''), false);
  assert.equal(fallbackState.percent, null);
  assert.equal(fallbackState.activeStepIndex, 1);

  const knownPctState = deriveProcessingOverlayState(
    {
      stage: 'rendering',
      label: 'Reading raw model PNG...',
      percent: 88
    },
    false
  );
  assert.equal(knownPctState.percent, 88);
  assert.equal(knownPctState.isNearEnd, true);
  assert.equal(knownPctState.activeStepIndex, 3);
  assert.equal(/model/i.test(knownPctState.headline), false);
});

test('formatEngineBadgeState uses Standard and HD wording without technical names', () => {
  const duringFallback = formatEngineBadgeState({
    isProcessing: true,
    isRunningMaxQuality: false,
    progress: {
      stage: 'extracting',
      label: 'Cloud unavailable — loading BiRefNet 512 fallback...'
    },
    cutoutEngineLabel: null,
    usedLocalFallback: false,
    maskView: 'matting',
    cloudError: null
  });
  assert.equal(duringFallback.tone, 'fallback');
  assert.equal(duringFallback.text, 'Standard (on-device)');

  const afterFallback = formatEngineBadgeState({
    isProcessing: false,
    isRunningMaxQuality: false,
    progress: null,
    cutoutEngineLabel: 'BiRefNet 512 (Fallback)',
    usedLocalFallback: true,
    maskView: 'matting',
    cloudError: null
  });
  assert.equal(afterFallback.tone, 'fallback');
  assert.equal(afterFallback.text, 'Standard (on-device)');

  const generalHd = formatEngineBadgeState({
    isProcessing: false,
    isRunningMaxQuality: false,
    progress: null,
    cutoutEngineLabel: 'General HD',
    usedLocalFallback: false,
    maskView: 'general',
    cloudError: null
  });
  assert.equal(generalHd.tone, 'success');
  assert.equal(generalHd.text, 'HD (third-party cloud server)');

  const idle = formatEngineBadgeState({
    isProcessing: false,
    isRunningMaxQuality: false,
    progress: null,
    cutoutEngineLabel: null,
    usedLocalFallback: false,
    maskView: 'matting',
    cloudError: null
  });
  assert.equal(idle.text, 'Standard • HD (cloud)');
});

test('hasStudioUnsavedEdits warns only when photo has unsaved edits and clears after download', () => {
  assert.equal(
    hasStudioUnsavedEdits({
      hasPhoto: false,
      savedAfterLastEdit: false,
      hasCutout: true,
      hasManualBrushStrokes: false,
      hasEditsApplied: true,
      cropMoved: false,
      hasRotateOrStraighten: false
    }),
    false
  );

  assert.equal(
    hasStudioUnsavedEdits({
      hasPhoto: true,
      savedAfterLastEdit: false,
      hasCutout: true,
      hasManualBrushStrokes: false,
      hasEditsApplied: true,
      cropMoved: false,
      hasRotateOrStraighten: false
    }),
    true
  );

  assert.equal(
    hasStudioUnsavedEdits({
      hasPhoto: true,
      savedAfterLastEdit: true,
      hasCutout: true,
      hasManualBrushStrokes: true,
      hasEditsApplied: true,
      cropMoved: true,
      hasRotateOrStraighten: true
    }),
    false
  );
});

test('isQuotaOrRateLimitError catches ZeroGPU/quota/429 errors and ignores normal network errors', () => {
  assert.equal(
    HD_LIMIT_MESSAGE,
    'HD limit reached for today. Your Standard photo is ready. Try HD again later.'
  );
  assert.equal(
    isQuotaOrRateLimitError(
      new Error('You have exceeded your ZeroGPU runs limit. Authenticate with a Hugging Face token for more quota - https://huggingface.co/settings/tokens')
    ),
    true
  );
  assert.equal(isQuotaOrRateLimitError('HTTP 429 Too Many Requests'), true);
  assert.equal(isQuotaOrRateLimitError('Rate limit exceeded'), true);
  assert.equal(isQuotaOrRateLimitError('Network timeout connecting to server'), false);
  assert.equal(isQuotaOrRateLimitError(''), false);

  const stripped = sanitizeUserDisplayText(
    'You have exceeded your ZeroGPU runs limit. Authenticate with a Hugging Face token - https://huggingface.co/settings/tokens'
  );
  assert.equal(/https?:\/\/|huggingface|zerogpu|token/i.test(stripped), false);
});

