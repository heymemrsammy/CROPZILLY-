import type { StudioProgress } from '../types';

export interface PreviewBoxDimensions {
  width: number;
  height: number;
}

export function computeFittedPreviewBox(
  availWidth: number,
  availHeight: number,
  aspectRatio: number,
  heightFillRatio = 0.94
): PreviewBoxDimensions {
  const safeRatio = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 4 / 5;
  const fill = Math.min(1, Math.max(0.5, heightFillRatio));
  const maxW = Math.max(120, Math.floor(availWidth * fill));
  const maxH = Math.max(120, Math.floor(availHeight * fill));

  let height = maxH;
  let width = Math.round(height * safeRatio);

  if (width > maxW) {
    width = maxW;
    height = Math.max(120, Math.round(width / safeRatio));
  }

  return { width, height };
}

export type ProcessingStepKey = 'prepare' | 'remove' | 'hair' | 'render';

export const PROCESSING_STEPPER_ITEMS: { key: ProcessingStepKey; label: string }[] = [
  { key: 'prepare', label: 'Prepare' },
  { key: 'remove', label: 'Remove background' },
  { key: 'hair', label: 'Refine hair' },
  { key: 'render', label: 'Render' }
];

export const PROCESSING_ROTATING_MESSAGES = [
  'Studying your photo...',
  'Finding the person...',
  'Tracing every strand...',
  'Cleaning the edges...',
  'Mixing the perfect background...',
  'Polishing the details...',
  'Still working, hang tight...'
] as const;

export const PROCESSING_CANCEL_DELAY_MS = 4000;

export const HD_LIMIT_MESSAGE =
  'HD limit reached for today. Your Standard photo is ready. Try HD again later.';

export function isQuotaOrRateLimitError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  if (!msg) return false;
  return (
    msg.includes('zerogpu') ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('rate-limit') ||
    msg.includes('too many requests') ||
    msg.includes('gpu runs limit') ||
    msg.includes('daily limit') ||
    msg.includes('limit reached') ||
    msg.includes('authenticate with a hugging face token') ||
    msg.includes('hf_token') ||
    /\b429\b/.test(msg)
  );
}

export function shouldShowProcessingCancel(elapsedMs: number): boolean {
  return Number.isFinite(elapsedMs) && elapsedMs >= PROCESSING_CANCEL_DELAY_MS;
}

export function getRotatingProcessingMessage(elapsedMs: number, _isNearEnd = false): string {
  const safeElapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const stepIndex = Math.floor(safeElapsed / 2000);
  if (stepIndex >= PROCESSING_ROTATING_MESSAGES.length - 1) {
    return PROCESSING_ROTATING_MESSAGES[PROCESSING_ROTATING_MESSAGES.length - 1];
  }
  return PROCESSING_ROTATING_MESSAGES[stepIndex];
}

export function sanitizeUserDisplayText(raw: string | null | undefined): string {
  if (!raw) return '';
  let text = String(raw);
  text = text.replace(/https?:\/\/\S+/gi, '');
  text = text.replace(/authenticate with a .*?token.*?(\.|$)/gi, '');
  text = text.replace(/\bhf_token\b/gi, '');
  text = text.replace(/zerogpu(?:\s+runs\s+limit)?/gi, 'daily limit');
  text = text.replace(/zhengpeng7\/birefnet[_a-z0-9-]*/gi, 'cloud server');
  text = text.replace(/camclo\/birefnet[_a-z0-9-]*/gi, 'on-device mode');
  text = text.replace(/birefnet[\s_-]*512/gi, 'Standard (on-device)');
  text = text.replace(/birefnet[\s_-]*lite[\s_-]*512/gi, 'Standard (on-device)');
  text = text.replace(/birefnet(?:[\s_-]*hd)?/gi, 'HD');
  text = text.replace(/matting[\s_-]*hr/gi, 'Standard');
  text = text.replace(/general[\s_-]*hd/gi, 'HD');
  text = text.replace(/hugging\s*face(?:\s+spaces?)?/gi, 'third-party cloud server');
  text = text.replace(/hf\.space/gi, 'cloud server');
  text = text.replace(/gradio(?:\s*client)?/gi, 'cloud service');
  text = text.replace(/onnx(?:\s*runtime)?|webgpu|wasm|tensorflow(?:\.js)?|tfjs|esrgan|upscaler(?:js)?|mediapipe|blazeface|modnet|rembg/gi, 'processing');
  text = text.replace(/cloud\s+gpu[s]?/gi, 'cloud server');
  text = text.replace(/raw\s+model\s+png/gi, 'cutout image');
  text = text.replace(/\bspace\b(?=\s+(?:failed|unavailable|error|busy|rate))/gi, 'cloud server');
  text = text.replace(/\s{2,}/g, ' ').trim();
  return text;
}

export interface ProcessingOverlayState {
  isFallback: boolean;
  isNearEnd: boolean;
  headline: string;
  detail: string | null;
  hairLabel: string;
  activeStepIndex: number;
  percent: number | null;
}

export function isFallbackProgress(progress: StudioProgress | null): boolean {
  if (!progress) return false;
  const combined = `${progress.label ?? ''} ${progress.detail ?? ''}`.toLowerCase();
  return (
    combined.includes('fallback') ||
    combined.includes('on-device') ||
    combined.includes('birefnet 512') ||
    combined.includes('local 512')
  );
}

export function deriveProcessingOverlayState(
  progress: StudioProgress | null,
  isRunningMaxQuality: boolean
): ProcessingOverlayState {
  const fallback = isFallbackProgress(progress);
  const rawPercent =
    typeof progress?.percent === 'number' && Number.isFinite(progress.percent)
      ? Math.max(0, Math.min(100, Math.round(progress.percent)))
      : null;

  const isNearEnd =
    progress?.stage === 'rendering' || (rawPercent !== null && rawPercent >= 80);

  if (fallback) {
    const activeIdx =
      progress?.stage === 'rendering'
        ? 3
        : progress?.detail?.toLowerCase().includes('refine')
        ? 2
        : 1;
    return {
      isFallback: true,
      isNearEnd,
      headline: 'Standard (on-device)',
      detail: 'Processing right in your browser',
      hairLabel: 'Checking the edges...',
      activeStepIndex: activeIdx,
      percent: rawPercent
    };
  }

  if (!progress || progress.stage === 'uploading') {
    return {
      isFallback: false,
      isNearEnd: false,
      headline: isRunningMaxQuality ? 'Preparing HD...' : 'Preparing Standard...',
      detail: isRunningMaxQuality
        ? 'Photo goes to a third-party cloud server'
        : sanitizeUserDisplayText(progress?.detail) || null,
      hairLabel: 'Finding the person...',
      activeStepIndex: 0,
      percent: rawPercent
    };
  }

  if (progress.stage === 'extracting') {
    const isCombinedOrHair =
      isRunningMaxQuality ||
      progress.label.toLowerCase().includes('combin') ||
      progress.label.toLowerCase().includes('hair');
    return {
      isFallback: false,
      isNearEnd,
      headline: sanitizeUserDisplayText(progress.label) || 'Finding the person...',
      detail: isRunningMaxQuality
        ? 'HD uses a third-party cloud server'
        : sanitizeUserDisplayText(progress.detail) || null,
      hairLabel: 'Checking the edges...',
      activeStepIndex: isCombinedOrHair ? 2 : 1,
      percent: rawPercent
    };
  }

  return {
    isFallback: false,
    isNearEnd: true,
    headline: sanitizeUserDisplayText(progress.label) || 'Almost there...',
    detail: sanitizeUserDisplayText(progress.detail) || null,
    hairLabel: 'Almost there...',
    activeStepIndex: 3,
    percent: rawPercent
  };
}

export interface EngineBadgeState {
  tone: 'idle' | 'active' | 'fallback' | 'success' | 'error';
  text: string;
}

export function formatEngineBadgeState(params: {
  isProcessing: boolean;
  isRunningMaxQuality: boolean;
  progress: StudioProgress | null;
  cutoutEngineLabel: string | null;
  usedLocalFallback: boolean;
  maskView: 'matting' | 'general' | 'combined';
  cloudError: string | null;
}): EngineBadgeState {
  const {
    isProcessing,
    isRunningMaxQuality,
    progress,
    cutoutEngineLabel,
    usedLocalFallback,
    maskView,
    cloudError
  } = params;

  if (isProcessing || isRunningMaxQuality) {
    if (isFallbackProgress(progress)) {
      return { tone: 'fallback', text: 'Standard (on-device)' };
    }
    return {
      tone: 'active',
      text: isRunningMaxQuality ? 'HD (cloud)...' : 'Standard...'
    };
  }

  if (cutoutEngineLabel) {
    if (usedLocalFallback && maskView === 'matting') {
      return { tone: 'fallback', text: 'Standard (on-device)' };
    }
    const clean = sanitizeUserDisplayText(cutoutEngineLabel);
    if (maskView === 'general') {
      return { tone: 'success', text: 'HD (third-party cloud server)' };
    }
    if (maskView === 'combined') {
      return { tone: 'success', text: 'Combined (Standard + HD)' };
    }
    return { tone: 'success', text: clean || 'Standard' };
  }

  if (cloudError) {
    return { tone: 'error', text: 'Cutout failed' };
  }

  return { tone: 'idle', text: 'Standard • HD (cloud)' };
}

export interface UnsavedEditsCheckInput {
  hasPhoto: boolean;
  savedAfterLastEdit: boolean;
  hasCutout: boolean;
  hasManualBrushStrokes: boolean;
  hasEditsApplied: boolean;
  cropMoved: boolean;
  hasRotateOrStraighten: boolean;
}

export function hasStudioUnsavedEdits(input: UnsavedEditsCheckInput): boolean {
  if (!input.hasPhoto || input.savedAfterLastEdit) return false;
  return (
    input.hasCutout ||
    input.hasManualBrushStrokes ||
    input.hasEditsApplied ||
    input.cropMoved ||
    input.hasRotateOrStraighten
  );
}
