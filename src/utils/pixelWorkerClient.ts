import {
  WORKING_COPY_MAX_SIDE,
  computeConstrainedDimensions,
  releaseCanvas,
  yieldNextFrame
} from './mobilePerf.ts';
import type { PixelWorkerResponse } from '../workers/pixelWorker.ts';

export interface WorkingCopyPixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/**
 * Pure main-thread sigmoid logits -> RGBA mask conversion matching the worker math 1:1.
 * Exported for unit tests and automatic fallback when Web Workers are unavailable.
 */
export function convertLogitsToRgbaMaskSync(
  raw: ArrayLike<number>,
  plane: number,
  options: { applySigmoid?: boolean; detectSigmoid?: boolean } = {}
): Uint8ClampedArray {
  let needsSigmoid = options.applySigmoid ?? true;
  if (options.detectSigmoid) {
    needsSigmoid = false;
    for (let i = 0; i < plane; i++) {
      const v = Number(raw[i]);
      if (v < -0.01 || v > 1.01) {
        needsSigmoid = true;
        break;
      }
    }
  }

  const out = new Uint8ClampedArray(plane * 4);
  for (let i = 0; i < plane; i++) {
    const v = Number(raw[i]);
    const prob = needsSigmoid
      ? v >= 0
        ? 1 / (1 + Math.exp(-v))
        : Math.exp(v) / (1 + Math.exp(v))
      : v < 0
      ? 0
      : v > 1
      ? 1
      : v;
    const b = Math.max(0, Math.min(255, Math.round(prob * 255)));
    const p = i * 4;
    out[p] = b;
    out[p + 1] = b;
    out[p + 2] = b;
    out[p + 3] = 255;
  }
  return out;
}

interface PendingJob {
  resolve: (msg: PixelWorkerResponse) => void;
  reject: (err: Error) => void;
}

let sharedWorker: Worker | null = null;
let workerFailed = false;
let nextJobId = 1;
const pendingJobs = new Map<number, PendingJob>();

function getPixelWorker(): Worker | null {
  if (workerFailed) return null;
  if (sharedWorker) return sharedWorker;
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    workerFailed = true;
    return null;
  }
  try {
    const w = new Worker(new URL('../workers/pixelWorker.ts', import.meta.url), {
      type: 'module'
    });
    w.onmessage = (ev: MessageEvent<PixelWorkerResponse>) => {
      const data = ev.data;
      if (!data) return;
      const pending = pendingJobs.get(data.id);
      if (!pending) return;
      pendingJobs.delete(data.id);
      pending.resolve(data);
    };
    w.onerror = () => {
      workerFailed = true;
      sharedWorker = null;
      for (const [, job] of pendingJobs) {
        job.reject(new Error('Pixel worker encountered an error.'));
      }
      pendingJobs.clear();
      try {
        w.terminate();
      } catch {
        /* ignore */
      }
    };
    sharedWorker = w;
    return w;
  } catch {
    workerFailed = true;
    return null;
  }
}

function dispatchWorkerJob(
  payload: Record<string, unknown>,
  transfer: Transferable[] = []
): Promise<PixelWorkerResponse> {
  const worker = getPixelWorker();
  if (!worker) {
    return Promise.reject(new Error('Pixel worker unavailable.'));
  }
  const id = nextJobId++;
  return new Promise<PixelWorkerResponse>((resolve, reject) => {
    pendingJobs.set(id, { resolve, reject });
    try {
      worker.postMessage({ ...payload, id }, transfer);
    } catch (err) {
      pendingJobs.delete(id);
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}

/**
 * Extracts a constrained working copy (max 1600px long side by default) for on-screen
 * analysis/preview without blocking the main thread on full 12MP+ getImageData calls.
 * Always leaves the original uploaded HTMLImageElement untouched for full-res export.
 */
export async function extractWorkingCopyPixels(
  imgEl: HTMLImageElement,
  fileBlob: Blob | null,
  maxSide: number = WORKING_COPY_MAX_SIDE
): Promise<WorkingCopyPixels | null> {
  if (fileBlob && getPixelWorker() && typeof createImageBitmap === 'function') {
    try {
      const res = await dispatchWorkerJob({
        type: 'extractWorkingCopy',
        blob: fileBlob,
        maxSide
      });
      if (res.ok && res.type === 'extractWorkingCopy') {
        return {
          data: new Uint8ClampedArray(res.buffer),
          width: res.width,
          height: res.height
        };
      }
    } catch {
      /* fallback cleanly to main-thread constrained canvas */
    }
  }

  // Fallback: yield a painted frame first, then decode a <= maxSide working copy and immediately release canvas.
  await yieldNextFrame();
  const srcW = imgEl.naturalWidth || imgEl.width;
  const srcH = imgEl.naturalHeight || imgEl.height;
  if (!srcW || !srcH) return null;
  const target = computeConstrainedDimensions(srcW, srcH, maxSide);
  const c = document.createElement('canvas');
  try {
    c.width = target.width;
    c.height = target.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imgEl, 0, 0, target.width, target.height);
    const data = ctx.getImageData(0, 0, target.width, target.height).data;
    return { data, width: target.width, height: target.height };
  } catch {
    return null;
  } finally {
    releaseCanvas(c);
  }
}

/**
 * Offloads BiRefNet logit -> RGBA grayscale mask conversion to the Web Worker when available,
 * keeping exact numerical parity with the main-thread fallback.
 */
export async function sigmoidLogitsToMaskViaWorker(
  raw: ArrayLike<number>,
  plane: number,
  options: { applySigmoid?: boolean; detectSigmoid?: boolean } = {}
): Promise<Uint8ClampedArray> {
  const worker = getPixelWorker();
  if (worker && plane >= 65536) {
    try {
      const floatCopy = new Float32Array(plane);
      for (let i = 0; i < plane; i++) {
        floatCopy[i] = Number(raw[i]);
      }
      const res = await dispatchWorkerJob(
        {
          type: 'sigmoidLogitsToMask',
          rawBuffer: floatCopy.buffer,
          plane,
          applySigmoid: options.applySigmoid ?? true,
          detectSigmoid: options.detectSigmoid ?? false
        },
        [floatCopy.buffer]
      );
      if (res.ok && res.type === 'sigmoidLogitsToMask') {
        return new Uint8ClampedArray(res.buffer);
      }
    } catch {
      /* fallback cleanly to synchronous math */
    }
  }
  return convertLogitsToRgbaMaskSync(raw, plane, options);
}
