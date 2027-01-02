import type { StudioProgress } from '../types';
import { sanitizeUserDisplayText } from './processingUi';

export const WAITING_MESSAGE_INTERVAL_MS = 3000;
export const SHORT_WORDS_INTERVAL_MS = 2000;
export const APPROX_MAX_PERCENT = 95;
export const ALMOST_DONE_THRESHOLD = 85;
export const ALMOST_DONE_MESSAGE = 'Almost done.';

export const WAITING_MESSAGES = [
  'Good things take a little time, thank you for waiting...',
  'We are carefully separating you from the background...',
  'Every strand of hair gets our full attention...',
  'Your studio-style photo is slowly coming together...',
  'The first run can take longer while tools load...',
  'Sit back for a moment, the edges are being cleaned...',
  'Patience now, a neat photo for your form soon...',
  'Still working for you, please keep this tab open...'
] as const;

export const SHORT_WAITING_WORDS = [
  'Working on hair...',
  'Finding edges...',
  'Doing magic...',
  'Cleaning corners...',
  'Almost shaping...',
  'Polishing photo...'
] as const;

export interface ProgressMeterState {
  percent: number;
  isApprox: boolean;
  stageName: string;
  isNearDone: boolean;
}

/**
 * Resolve a clean, user-facing stage name from StudioProgress without exposing model jargon.
 */
export function resolveProgressStageName(
  progress: StudioProgress | null,
  isRunningMaxQuality: boolean
): string {
  if (!progress) {
    return isRunningMaxQuality ? 'Enhancing HD' : 'Preparing photo';
  }
  const raw = `${progress.label ?? ''} ${progress.detail ?? ''}`.toLowerCase();
  if (raw.includes('1024') || raw.includes('better hair')) {
    return raw.includes('download') ? 'Downloading HD hair model' : 'Refining fine hair';
  }
  if (raw.includes('combin')) {
    return 'Combining cutouts';
  }
  if (raw.includes('fallback') || raw.includes('on-device') || raw.includes('birefnet 512')) {
    return 'On-device cutout';
  }
  if (progress.stage === 'uploading') {
    return isRunningMaxQuality ? 'Preparing HD' : 'Preparing photo';
  }
  if (progress.stage === 'rendering') {
    return 'Rendering cutout';
  }
  const clean = sanitizeUserDisplayText(progress.label);
  if (clean && clean.length <= 28) {
    return clean.replace(/\.+$/, '');
  }
  return isRunningMaxQuality ? 'Enhancing HD' : 'Removing background';
}

/**
 * Compute progress ring state:
 * - Uses real `progress.percent` when provided (0..100, isApprox = false).
 * - Otherwise estimates smoothly and stops strictly at 95% until done (isApprox = true).
 */
export function computeProgressMeterState(
  progress: StudioProgress | null,
  elapsedMs: number,
  isRunningMaxQuality = false
): ProgressMeterState {
  const safeElapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const stageName = resolveProgressStageName(progress, isRunningMaxQuality);

  if (typeof progress?.percent === 'number' && Number.isFinite(progress.percent)) {
    const pct = Math.max(0, Math.min(100, Math.round(progress.percent)));
    return {
      percent: pct,
      isApprox: false,
      stageName,
      isNearDone: pct > ALMOST_DONE_THRESHOLD
    };
  }

  // Smooth asymptotic estimate starting at 8%, capping strictly at 95% until completion
  const est = Math.round(8 + (APPROX_MAX_PERCENT - 8) * (1 - Math.exp(-safeElapsed / 14000)));
  const percent = Math.max(8, Math.min(APPROX_MAX_PERCENT, est));

  return {
    percent,
    isApprox: true,
    stageName,
    isNearDone: percent > ALMOST_DONE_THRESHOLD
  };
}

/**
 * Shuffle an array using Fisher-Yates (with optional injected PRNG for deterministic tests).
 */
export function createShuffledDeck<T>(
  items: readonly T[],
  randomFn: () => number = Math.random,
  avoidFirst?: T
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (avoidFirst !== undefined && copy.length > 1 && copy[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * (copy.length - 1));
    [copy[0], copy[swapIdx]] = [copy[swapIdx], copy[0]];
  }
  return copy;
}

/**
 * Extend a shuffled message sequence by appending fresh non-repeating decks
 * so no message repeats within a cycle and consecutive cycles avoid immediate back-to-back repeats.
 */
export function ensureShuffledSequenceLength(
  sequence: readonly string[],
  requiredIndex: number,
  items: readonly string[] = WAITING_MESSAGES,
  randomFn: () => number = Math.random
): string[] {
  const next = [...sequence];
  while (next.length <= requiredIndex) {
    const last = next.length > 0 ? next[next.length - 1] : undefined;
    next.push(...createShuffledDeck(items, randomFn, last));
  }
  return next;
}

export function getWaitingMessage(elapsedMs: number): string {
  const safeElapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const idx = Math.floor(safeElapsed / WAITING_MESSAGE_INTERVAL_MS) % WAITING_MESSAGES.length;
  return WAITING_MESSAGES[idx];
}

export function getShortWaitingWord(elapsedMs: number): string {
  const safeElapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const idx = Math.floor(safeElapsed / SHORT_WORDS_INTERVAL_MS) % SHORT_WAITING_WORDS.length;
  return SHORT_WAITING_WORDS[idx];
}

/**
 * Compute processing preview box fitted to the photo's own natural aspect ratio,
 * as large as available stage height allows without side boxes or cropping.
 */
export function computeProcessingFrameBox(
  stageWidth: number,
  stageHeight: number,
  isMobileViewport: boolean,
  photoAspectRatio = 4 / 5
): { width: number; height: number } {
  const safeW = Number.isFinite(stageWidth) && stageWidth > 0 ? stageWidth : 800;
  const safeH = Number.isFinite(stageHeight) && stageHeight > 0 ? stageHeight : 600;
  const safeRatio =
    Number.isFinite(photoAspectRatio) && photoAspectRatio > 0 ? photoAspectRatio : 4 / 5;
  const fill = isMobileViewport ? 0.92 : 0.94;
  const maxW = Math.max(120, Math.floor(safeW * fill));
  const maxH = Math.max(120, Math.floor(safeH * fill));

  let height = maxH;
  let width = Math.round(height * safeRatio);

  if (width > maxW) {
    width = maxW;
    height = Math.max(120, Math.round(width / safeRatio));
  }

  return { width, height };
}

/**
 * Compute desktop (>=1024px) canvas column and editing panel widths:
 * - Canvas column fits the photo width needed at current height + ~24px each side (min 420px).
 * - Editing panel takes remaining width clamped strictly between 420px and 640px.
 * - Together they can be centered on ultra-wide viewports without large gaps around the photo.
 */
export function computeDesktopStudioLayout(
  availableWidth: number,
  availableStageHeight: number,
  aspectRatio: number
): { canvasWidth: number; panelWidth: number } {
  const MIN_CANVAS = 420;
  const MIN_PANEL = 420;
  const MAX_PANEL = 640;
  const SIDE_PADDING_TOTAL = 48; // ~24px each side

  const safeAvailW = Number.isFinite(availableWidth) && availableWidth > 0 ? availableWidth : 1200;
  const safeStageH =
    Number.isFinite(availableStageHeight) && availableStageHeight > 0 ? availableStageHeight : 600;
  const safeRatio = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 4 / 5;

  const photoNeededW = Math.round(safeStageH * safeRatio);
  const idealCanvasW = Math.max(MIN_CANVAS, photoNeededW + SIDE_PADDING_TOTAL);
  const maxCanvasForMinPanel = Math.max(MIN_CANVAS, safeAvailW - MIN_PANEL);
  const canvasWidth = Math.min(idealCanvasW, maxCanvasForMinPanel);

  const remaining = Math.floor(safeAvailW - canvasWidth);
  const panelWidth = Math.min(MAX_PANEL, Math.max(MIN_PANEL, remaining));

  return { canvasWidth, panelWidth };
}
