/**
 * Dedicated Web Worker for heavy pixel processing using OffscreenCanvas:
 * 1) `extractWorkingCopy` — downscales an uploaded photo blob to <= maxSide (1600px)
 *    off the main thread and transfers the RGBA buffer zero-copy.
 * 2) `sigmoidLogitsToMask` — converts raw BiRefNet logit floats into an RGBA grayscale
 *    mask buffer off the main thread using identical sigmoid math.
 */

export interface ExtractWorkingCopyRequest {
  id: number;
  type: 'extractWorkingCopy';
  blob: Blob;
  maxSide: number;
}

export interface SigmoidLogitsRequest {
  id: number;
  type: 'sigmoidLogitsToMask';
  rawBuffer: ArrayBuffer;
  plane: number;
  applySigmoid: boolean;
  detectSigmoid?: boolean;
}

export type PixelWorkerRequest = ExtractWorkingCopyRequest | SigmoidLogitsRequest;

export interface ExtractWorkingCopyResponse {
  id: number;
  ok: true;
  type: 'extractWorkingCopy';
  width: number;
  height: number;
  naturalWidth: number;
  naturalHeight: number;
  buffer: ArrayBuffer;
}

export interface SigmoidLogitsResponse {
  id: number;
  ok: true;
  type: 'sigmoidLogitsToMask';
  buffer: ArrayBuffer;
}

export interface PixelWorkerErrorResponse {
  id: number;
  ok: false;
  error: string;
}

export type PixelWorkerResponse =
  | ExtractWorkingCopyResponse
  | SigmoidLogitsResponse
  | PixelWorkerErrorResponse;

function computeScaledSize(
  width: number,
  height: number,
  maxSide: number
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const longest = Math.max(safeW, safeH);
  if (!Number.isFinite(maxSide) || maxSide <= 0 || longest <= maxSide) {
    return { width: safeW, height: safeH };
  }
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale))
  };
}

function logitsToRgbaMask(
  raw: Float32Array,
  plane: number,
  applySigmoid: boolean,
  detectSigmoid: boolean
): Uint8ClampedArray {
  let needsSigmoid = applySigmoid;
  if (detectSigmoid) {
    needsSigmoid = false;
    for (let i = 0; i < plane; i++) {
      const v = raw[i];
      if (v < -0.01 || v > 1.01) {
        needsSigmoid = true;
        break;
      }
    }
  }
  const out = new Uint8ClampedArray(plane * 4);
  for (let i = 0; i < plane; i++) {
    const v = raw[i];
    let prob: number;
    if (needsSigmoid) {
      prob = v >= 0 ? 1 / (1 + Math.exp(-v)) : Math.exp(v) / (1 + Math.exp(v));
    } else {
      prob = v < 0 ? 0 : v > 1 ? 1 : v;
    }
    const b = Math.max(0, Math.min(255, Math.round(prob * 255)));
    const p = i * 4;
    out[p] = b;
    out[p + 1] = b;
    out[p + 2] = b;
    out[p + 3] = 255;
  }
  return out;
}

const workerScope = self as unknown as {
  onmessage: ((ev: MessageEvent<PixelWorkerRequest>) => void) | null;
  postMessage: (msg: PixelWorkerResponse, transfer?: Transferable[]) => void;
};

workerScope.onmessage = async (ev: MessageEvent<PixelWorkerRequest>) => {
  const req = ev.data;
  if (!req) return;

  try {
    if (req.type === 'extractWorkingCopy') {
      if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
        throw new Error('OffscreenCanvas or createImageBitmap unavailable in worker.');
      }
      const bitmap = await createImageBitmap(req.blob);
      try {
        const naturalWidth = bitmap.width;
        const naturalHeight = bitmap.height;
        const target = computeScaledSize(naturalWidth, naturalHeight, req.maxSide);
        const canvas = new OffscreenCanvas(target.width, target.height);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable.');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap, 0, 0, target.width, target.height);
        const imgData = ctx.getImageData(0, 0, target.width, target.height);
        // Release backing store immediately
        canvas.width = 0;
        canvas.height = 0;
        const copyBuffer = imgData.data.buffer;
        workerScope.postMessage(
          {
            id: req.id,
            ok: true,
            type: 'extractWorkingCopy',
            width: target.width,
            height: target.height,
            naturalWidth,
            naturalHeight,
            buffer: copyBuffer
          },
          [copyBuffer]
        );
      } finally {
        bitmap.close();
      }
      return;
    }

    if (req.type === 'sigmoidLogitsToMask') {
      const raw = new Float32Array(req.rawBuffer);
      const mask = logitsToRgbaMask(raw, req.plane, req.applySigmoid, Boolean(req.detectSigmoid));
      const buffer = mask.buffer as ArrayBuffer;
      workerScope.postMessage(
        {
          id: req.id,
          ok: true,
          type: 'sigmoidLogitsToMask',
          buffer
        },
        [buffer]
      );
      return;
    }
  } catch (err) {
    workerScope.postMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err)
    });
  }
};
