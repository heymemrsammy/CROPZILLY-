export interface DeviceEnv {
  viewportWidth?: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}

export interface ConstrainedDimensions {
  width: number;
  height: number;
  scaled: boolean;
}

export const DESKTOP_INFERENCE_MAX_SIDE = 1200;
export const MOBILE_INFERENCE_MAX_SIDE = 1024;
export const MOBILE_OUTPUT_MAX_SIDE = 1600;
export const WORKING_COPY_MAX_SIDE = 1600;
export const MOBILE_BREAKPOINT_PX = 768;

/**
 * Snapshot current browser viewport and hardware hints without throwing on
 * browsers that omit `deviceMemory` or `hardwareConcurrency` (e.g. Safari).
 */
export function readCurrentDeviceEnv(): DeviceEnv {
  if (typeof window === 'undefined' && typeof navigator === 'undefined') {
    return {};
  }
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number })
      : undefined;
  return {
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : undefined,
    deviceMemory: typeof nav?.deviceMemory === 'number' ? nav.deviceMemory : undefined,
    hardwareConcurrency:
      typeof nav?.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : undefined
  };
}

/**
 * Returns true for mobile viewports (< 768px) or memory/CPU-constrained devices
 * (`deviceMemory <= 4` or `hardwareConcurrency <= 4`).
 */
export function shouldUseMobileBudget(env: DeviceEnv = readCurrentDeviceEnv()): boolean {
  if (typeof env.viewportWidth === 'number' && env.viewportWidth > 0 && env.viewportWidth < MOBILE_BREAKPOINT_PX) {
    return true;
  }
  if (typeof env.deviceMemory === 'number' && env.deviceMemory > 0 && env.deviceMemory <= 4) {
    return true;
  }
  if (
    typeof env.hardwareConcurrency === 'number' &&
    env.hardwareConcurrency > 0 &&
    env.hardwareConcurrency <= 4
  ) {
    return true;
  }
  return false;
}

/** Max side sent to the background removal model before inference. */
export function getInferenceMaxSide(env: DeviceEnv = readCurrentDeviceEnv()): number {
  return shouldUseMobileBudget(env) ? MOBILE_INFERENCE_MAX_SIDE : DESKTOP_INFERENCE_MAX_SIDE;
}

/**
 * Max side retained for the interactive preview cutout on device.
 * Desktop keeps full original resolution (`Infinity`); mobile caps preview at 1600px
 * to prevent RAM throttling while full-resolution exports composite onto the original image.
 */
export function getOutputMaxSide(env: DeviceEnv = readCurrentDeviceEnv()): number {
  return shouldUseMobileBudget(env) ? MOBILE_OUTPUT_MAX_SIDE : Infinity;
}

/** High-bitrate JPEG/WebP export quality used when no smaller KB limit is active. */
export const HIGH_QUALITY_LOSSY_EXPORT = 0.98;

/**
 * Resolve canvas encoder quality for a download preset.
 * Returns `undefined` for lossless PNG, `0.98` for standard JPG/WebP, and `0.92`
 * as the initial quality step for strict KB-capped portal exports.
 */
export function resolveExportQuality(
  preset: 'high_png' | 'std_jpg' | 'std_webp' | 'under_50kb' | 'custom_kb'
): number | undefined {
  if (preset === 'high_png') return undefined;
  if (preset === 'std_jpg' || preset === 'std_webp') return HIGH_QUALITY_LOSSY_EXPORT;
  return 0.92;
}

/**
 * Always prefer the untouched original uploaded image's `naturalWidth × naturalHeight`
 * when resolving output dimensions so capped mobile preview buffers never downgrade exports.
 */
export function resolveSourceDimensionsForOutput(
  originalImage: { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number } | null | undefined,
  cutout: { width: number; height: number } | null | undefined
): { width: number; height: number } {
  const origW = originalImage?.naturalWidth || originalImage?.width || 0;
  const origH = originalImage?.naturalHeight || originalImage?.height || 0;
  if (origW > 0 && origH > 0) {
    return { width: origW, height: origH };
  }
  if (cutout && cutout.width > 0 && cutout.height > 0) {
    return { width: cutout.width, height: cutout.height };
  }
  return { width: 413, height: 531 };
}

/**
 * Compute proportional dimensions constrained to `maxSide` without ever upscaling.
 */
export function computeConstrainedDimensions(
  width: number,
  height: number,
  maxSide: number
): ConstrainedDimensions {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const longest = Math.max(safeW, safeH);

  if (!Number.isFinite(maxSide) || maxSide <= 0 || longest <= maxSide) {
    return { width: safeW, height: safeH, scaled: false };
  }

  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
    scaled: true
  };
}

/**
 * Release a temporary HTMLCanvasElement's backing store immediately so mobile
 * browsers reclaim GPU/RAM buffers without waiting for GC.
 */
export function releaseCanvas(canvas: { width: number; height: number } | null | undefined): void {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    /* ignore detached canvas errors */
  }
}

/**
 * Yield a painted animation frame before heavy inference so loading spinners
 * and status text start animating immediately instead of freezing the UI.
 */
export function yieldNextFrame(): Promise<void> {
  return new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        setTimeout(resolve, 0);
      });
    } else {
      setTimeout(resolve, 0);
    }
  });
}

export interface IdleSchedulerEnv {
  requestIdleCallback?: (cb: () => void, options?: { timeout?: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
  setTimeout: (cb: () => void, ms: number) => number;
  clearTimeout: (handle: number) => void;
}

/**
 * Schedule a quiet idle task after initial render using `requestIdleCallback`
 * with a `setTimeout` fallback. Returns a cleanup function.
 */
export function scheduleIdleTask(
  task: () => void,
  options: { idleTimeoutMs?: number; fallbackDelayMs?: number } = {},
  env?: IdleSchedulerEnv
): () => void {
  const idleTimeoutMs = options.idleTimeoutMs ?? 4000;
  const fallbackDelayMs = options.fallbackDelayMs ?? 1500;
  const win =
    env ??
    (typeof window !== 'undefined'
      ? (window as unknown as IdleSchedulerEnv)
      : undefined);

  if (!win) return () => {};

  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(task, { timeout: idleTimeoutMs });
    return () => {
      if (typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(id);
      }
    };
  }

  const timer = win.setTimeout(task, fallbackDelayMs);
  return () => {
    win.clearTimeout(timer);
  };
}

export interface NetworkPreloadEnv {
  viewportWidth?: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  connectionType?: string;
  effectiveType?: string;
  saveData?: boolean;
}

export function readCurrentNetworkPreloadEnv(): NetworkPreloadEnv {
  if (typeof window === 'undefined' && typeof navigator === 'undefined') return {};
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & {
          deviceMemory?: number;
          connection?: { type?: string; effectiveType?: string; saveData?: boolean };
        })
      : undefined;
  return {
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : undefined,
    deviceMemory: nav?.deviceMemory,
    hardwareConcurrency: nav?.hardwareConcurrency,
    connectionType: nav?.connection?.type,
    effectiveType: nav?.connection?.effectiveType,
    saveData: nav?.connection?.saveData
  };
}

/**
 * Only preload the on-device model when on desktop OR explicitly on Wi-Fi/ethernet,
 * and never when Data Saver is enabled.
 */
export function shouldPreloadOnDeviceModel(env: NetworkPreloadEnv = readCurrentNetworkPreloadEnv()): boolean {
  if (env.saveData === true) return false;
  const connType = (env.connectionType || '').toLowerCase();
  if (connType === 'wifi' || connType === 'ethernet') {
    return true;
  }
  const isMobile = shouldUseMobileBudget({
    viewportWidth: env.viewportWidth,
    deviceMemory: env.deviceMemory,
    hardwareConcurrency: env.hardwareConcurrency
  });
  return !isMobile;
}

/**
 * Format duration in milliseconds cleanly for Details drawer and timing logs.
 */
export function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0 ms';
  const rounded = Math.round(ms);
  if (rounded < 1000) return `${rounded} ms`;
  return `${(rounded / 1000).toFixed(2)} s`;
}
