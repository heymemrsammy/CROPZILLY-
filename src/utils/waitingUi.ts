import type { StudioProgress } from '../types';
import { sanitizeUserDisplayText } from './processingUi';

export const WAITING_MESSAGE_INTERVAL_MS = 4000;
export const APPROX_MAX_PERCENT = 95;
export const ALMOST_DONE_THRESHOLD = 85;
export const ALMOST_DONE_MESSAGE = 'Almost done.';

export const WAITING_MESSAGES = [
  'Good things take a little time...',
  "Hang tight, we're working on your photo.",
  'Tracing your hair carefully...',
  'Quality work needs patience.',
  'Cleaning the edges for you...',
  'Still here, still working!',
  'Thanks for waiting...'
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
 * Pick the waiting strip message changing every 4 seconds.
 * "Almost done." is returned ONLY when progress is strictly above 85%.
 */
export function getWaitingMessage(elapsedMs: number, percent: number): string {
  const safePercent = Number.isFinite(percent) ? percent : 0;
  if (safePercent > ALMOST_DONE_THRESHOLD) {
    return ALMOST_DONE_MESSAGE;
  }
  const safeElapsed = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
  const idx = Math.floor(safeElapsed / WAITING_MESSAGE_INTERVAL_MS) % WAITING_MESSAGES.length;
  return WAITING_MESSAGES[idx];
}
