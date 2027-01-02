import { Client } from '@gradio/client';
import type { CutoutData, CutoutDebugInfo, CutoutStageTiming, StudioProgress } from '../types';
import {
  computeAdaptiveMaskSmoothingParams,
  computeHairRegionMask,
  countSoftAlphaPixels,
  smoothAndSharpenAlphaMask
} from '../utils/maskProcessing';
import {
  WORKING_COPY_MAX_SIDE,
  computeConstrainedDimensions,
  formatDurationMs,
  getInferenceMaxSide,
  releaseCanvas,
  scheduleIdleTask,
  shouldPreloadOnDeviceModel,
  shouldUseMobileBudget,
  yieldNextFrame
} from '../utils/mobilePerf';
import { sigmoidLogitsToMaskViaWorker } from '../utils/pixelWorkerClient';
import { isQuotaOrRateLimitError } from '../utils/processingUi';

declare const __ORT_VERSION__: string | undefined;
declare const __MEDIAPIPE_VERSION__: string | undefined;

const BIREFNET_SPACE = 'ZhengPeng7/BiRefNet_demo';
const BIREFNET_SPACE_URL = `https://huggingface.co/spaces/${BIREFNET_SPACE}`;
const MATTING_HR_WEIGHTS = ['BiRefNet_HR-matting', 'BiRefNet-matting', 'BiRefNet-portrait'];
const GENERAL_HD_WEIGHTS = ['BiRefNet_HR', 'BiRefNet', 'BiRefNet-V2-DIS5K'];

const BIREFNET_1024_REPO = 'namiklee/birefnet-lite-1024-webgpu';
const BIREFNET_1024_URL = `https://huggingface.co/${BIREFNET_1024_REPO}`;
const BIREFNET_1024_SIZE = 1024;
const BIREFNET_1024_MIN_STORAGE_BUFFERS = 8;
const BIREFNET_1024_LOAD_TIMEOUT_MS = 90000;
const BIREFNET_1024_INFERENCE_TIMEOUT_MS = 45000;
const BIREFNET_512_LOAD_TIMEOUT_MS = 45000;
const BIREFNET_512_INFERENCE_TIMEOUT_MS = 35000;
const MEDIAPIPE_LOAD_TIMEOUT_MS = 20000;
const MEDIAPIPE_INFERENCE_TIMEOUT_MS = 20000;

export interface WebGpu1024ProbeResult {
  supported: boolean;
  reason: string;
  maxStorageBuffersPerShaderStage?: number;
}

export interface RunMattingOptions {
  signal?: AbortSignal;
  force1024?: boolean;
  skipCloud?: boolean;
}

const ORT_VERSION =
  typeof __ORT_VERSION__ !== 'undefined' && __ORT_VERSION__
    ? __ORT_VERSION__
    : '1.31.0-dev.20260914-8d85527a0';
const ORT_WASM_CDN_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;

const MEDIAPIPE_VERSION =
  typeof __MEDIAPIPE_VERSION__ !== 'undefined' && __MEDIAPIPE_VERSION__
    ? __MEDIAPIPE_VERSION__
    : '1.5.0';
const MEDIAPIPE_WASM_BASE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const SELFIE_SEGMENTER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

const IS_PROD =
  typeof import.meta !== 'undefined' &&
  Boolean((import.meta as { env?: { PROD?: boolean } }).env?.PROD);

const CLOUD_CONNECT_TIMEOUT_MS = IS_PROD ? 20000 : 22000;
const CLOUD_API_TIMEOUT_MS = IS_PROD ? 20000 : 15000;
const CLOUD_PREDICT_TIMEOUT_MS = IS_PROD ? 30000 : 65000;

let cloudQuotaExhausted = false;

function logAiDebugError(stage: string, err: unknown, failingUrl?: string): void {
  console.error('[Cropzilly AI Debug]', {
    stage,
    ...(failingUrl ? { failingUrl } : {}),
    message: formatErrorMessage(err),
    error: err
  });
}

// Known native default resolutions from ZhengPeng7/BiRefNet_demo app.py
const KNOWN_DEFAULT_RESOLUTIONS: Record<string, string> = {
  'BiRefNet_HR-matting': '2048x2048',
  BiRefNet_HR: '2048x2048',
  'BiRefNet-matting': '1024x1024',
  'BiRefNet-portrait': '1024x1024',
  BiRefNet: '1024x1024',
  'BiRefNet-V2-DIS5K': '1024x1024',
  'BiRefNet_512x512': '512x512'
};

interface ApiEndpointParam {
  parameter_name?: string;
  parameter_has_default?: boolean;
  parameter_default?: unknown;
  type?: string;
  component?: string;
  python_type?: { type?: string };
}

interface ApiEndpointMeta {
  parameters?: ApiEndpointParam[];
}

interface CloudCallResult {
  blob: Blob;
  weightUsed: string;
  endpointName: string;
  resolutionRequested: string;
  resolutionEffective: string;
  chosenUrl: string;
  allUrls: string[];
  chosenIndex: number;
  hasTransparency: boolean;
  rawResponseJson: string;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s.`));
    }, ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function formatErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message || err.name;
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err);
  } catch {
    return 'Unknown error';
  }
}

function collectImageUrls(data: unknown): string[] {
  const urls: string[] = [];
  const visit = (node: unknown) => {
    if (!node) return;
    if (typeof node === 'string') {
      if (node.startsWith('http://') || node.startsWith('https://') || node.startsWith('data:image/')) {
        urls.push(node);
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      if (typeof obj.url === 'string' && obj.url.length > 0) {
        urls.push(obj.url);
      } else if (typeof obj.path === 'string' && /^https?:\/\//.test(obj.path)) {
        urls.push(obj.path);
      }
    }
  };
  visit(data);
  return urls;
}

function noReferrerFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetch(input, { ...init, referrerPolicy: 'no-referrer' });
}

async function fetchUrlAsBlob(url: string): Promise<Blob> {
  try {
    const response = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' });
    if (!response.ok) {
      throw new Error(`Failed to fetch cutout image (HTTP ${response.status}) from ${url}.`);
    }
    return response.blob();
  } catch (err) {
    logAiDebugError('fetch-cutout-blob', err, url);
    throw err;
  }
}

function loadBlobAsImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode cutout image.'));
    };
    img.src = url;
  });
}

/** Check transparency at FULL native image resolution and release temp canvas immediately. */
function hasAnyTransparentPixel(img: HTMLImageElement): boolean {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return false;
  const canvas = document.createElement('canvas');
  try {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < px.length; i += 4) {
      if (px[i] < 250) return true;
    }
    return false;
  } finally {
    releaseCanvas(canvas);
  }
}

function extractImagePixels(img: HTMLImageElement, targetW: number, targetH: number): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  try {
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return ctx.getImageData(0, 0, targetW, targetH).data;
  } finally {
    releaseCanvas(canvas);
  }
}

/**
 * Downscale oversized images before AI inference only, keeping aspect ratio intact
 * and immediately freeing the temporary canvas.
 */
async function resizeImageForInference(
  img: HTMLImageElement,
  originalFile: File | Blob,
  maxSide: number
): Promise<{ blob: Blob; width: number; height: number; wasDownscaled: boolean }> {
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;
  const fallbackBlob =
    originalFile.type && originalFile.type.startsWith('image/')
      ? originalFile
      : new Blob([originalFile], { type: 'image/png' });

  const target = computeConstrainedDimensions(origW, origH, maxSide);
  if (!target.scaled) {
    return { blob: fallbackBlob, width: origW, height: origH, wasDownscaled: false };
  }

  const canvas = document.createElement('canvas');
  try {
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob: fallbackBlob, width: origW, height: origH, wasDownscaled: false };
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, target.width, target.height);

    const outMime = fallbackBlob.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const quality = outMime === 'image/jpeg' ? 0.92 : undefined;
    const resizedBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), outMime, quality)
    );
    if (!resizedBlob) {
      return { blob: fallbackBlob, width: origW, height: origH, wasDownscaled: false };
    }
    return {
      blob: resizedBlob,
      width: target.width,
      height: target.height,
      wasDownscaled: true
    };
  } finally {
    releaseCanvas(canvas);
  }
}

/** Losslessly encode an alpha array as a grayscale RGBA PNG Blob (never JPEG, never resized). */
async function encodeAlphaAsLosslessPng(alpha: Uint8Array, width: number, height: number): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  try {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const imgData = ctx.createImageData(width, height);
    const d = imgData.data;
    for (let i = 0; i < width * height; i++) {
      const a = alpha[i];
      const p = i * 4;
      d[p] = a;
      d[p + 1] = a;
      d[p + 2] = a;
      d[p + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  } finally {
    releaseCanvas(canvas);
  }
}

/**
 * Multi-step progressive canvas upscale (<= 1.85x per step) with high-quality smoothing,
 * followed by resolution-adaptive Gaussian blur and a normalized sigmoid contrast curve
 * on the alpha channel ONLY so low-res masks never show staircase or blocky artifacts.
 */
function progressiveUpscaleMaskToAlpha(
  maskCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number
): Uint8Array {
  const srcW = Math.max(1, maskCanvas.width);
  const srcH = Math.max(1, maskCanvas.height);
  const dstW = Math.max(1, targetWidth);
  const dstH = Math.max(1, targetHeight);

  let current: HTMLCanvasElement = maskCanvas;
  const temps: HTMLCanvasElement[] = [];

  try {
    let cw = srcW;
    let ch = srcH;
    const maxStep = 1.85;

    while (cw < dstW || ch < dstH) {
      const nextW = cw < dstW ? Math.min(dstW, Math.round(cw * maxStep)) : dstW;
      const nextH = ch < dstH ? Math.min(dstH, Math.round(ch * maxStep)) : dstH;
      const stepCanvas = document.createElement('canvas');
      stepCanvas.width = nextW;
      stepCanvas.height = nextH;
      const sCtx = stepCanvas.getContext('2d');
      if (!sCtx) throw new Error('Upscale canvas unavailable.');
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'high';
      sCtx.drawImage(current, 0, 0, nextW, nextH);
      temps.push(stepCanvas);
      current = stepCanvas;
      cw = nextW;
      ch = nextH;
    }

    const finalCtx = current.getContext('2d');
    if (!finalCtx) throw new Error('Final mask canvas unavailable.');
    const fullData = finalCtx.getImageData(0, 0, dstW, dstH).data;
    const n = dstW * dstH;
    const rawAlpha = new Uint8Array(n);
    for (let i = 0; i < n; i++) rawAlpha[i] = fullData[i * 4];

    const { blurSigmaPx, contrastStrength } = computeAdaptiveMaskSmoothingParams(
      srcW,
      srcH,
      dstW,
      dstH
    );
    return smoothAndSharpenAlphaMask(rawAlpha, dstW, dstH, blurSigmaPx, contrastStrength);
  } finally {
    for (const c of temps) releaseCanvas(c);
  }
}

type CloudClient = Awaited<ReturnType<typeof Client.connect>>;
type CloudSession = { client: CloudClient; api: Awaited<ReturnType<CloudClient['view_api']>> };
type LocalBackend = { deviceUsed: 'webgpu' | 'wasm'; dtypeUsed: 'fp16' | 'fp32' };
type LocalModelBundle = {
  model: (inputs: Record<string, unknown>) => Promise<Record<string, { data: ArrayLike<number> }>>;
  transformers: typeof import('@huggingface/transformers');
  deviceUsed: 'webgpu' | 'wasm';
  dtypeUsed: 'fp16' | 'fp32';
};

type BiRefNet1024Output = Record<string, { data: ArrayLike<number>; dispose?: () => void }>;
type BiRefNet1024Model = ((inputs: Record<string, unknown>) => Promise<BiRefNet1024Output>) & {
  dispose?: () => Promise<void> | void;
};
type Local1024ModelBundle = {
  model: BiRefNet1024Model;
  transformers: typeof import('@huggingface/transformers');
};

// Module-level singletons: initialized once per visit and reused across uploads/re-runs.
let cachedCloudSessionPromise: Promise<CloudSession> | null = null;
let cachedPreferredBackendPromise: Promise<LocalBackend> | null = null;
let cachedLocalModelPromise: Promise<LocalModelBundle> | null = null;
let cachedLocalModelLoaded = false;
let cachedLocal1024ModelPromise: Promise<Local1024ModelBundle> | null = null;
let cachedLocal1024ModelLoaded = false;
let prewarmScheduled = false;

type MediaPipeSegmenterLike = {
  segment: (input: HTMLImageElement | HTMLCanvasElement | ImageBitmap) => {
    confidenceMasks?: Array<{
      width: number;
      height: number;
      getAsFloat32Array: () => Float32Array;
      close?: () => void;
    }>;
    close?: () => void;
  };
  close?: () => void;
};

let cachedMediaPipeSegmenterPromise: Promise<MediaPipeSegmenterLike> | null = null;

async function getCloudSession(): Promise<CloudSession> {
  if (!cachedCloudSessionPromise) {
    cachedCloudSessionPromise = (async () => {
      const client = await withTimeout(
        Client.connect(BIREFNET_SPACE),
        CLOUD_CONNECT_TIMEOUT_MS,
        BIREFNET_SPACE
      );
      const api = await withTimeout(
        client.view_api(),
        CLOUD_API_TIMEOUT_MS,
        `${BIREFNET_SPACE} API inspection`
      );
      return { client, api };
    })().catch((err) => {
      cachedCloudSessionPromise = null;
      logAiDebugError('cloud-session-connect', err, BIREFNET_SPACE_URL);
      throw err;
    });
  }
  return cachedCloudSessionPromise;
}

async function detectPreferredBackend(): Promise<LocalBackend> {
  if (!cachedPreferredBackendPromise) {
    cachedPreferredBackendPromise = (async (): Promise<LocalBackend> => {
      try {
        const gpu =
          typeof navigator !== 'undefined'
            ? (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu
            : undefined;
        if (gpu && typeof gpu.requestAdapter === 'function') {
          const adapter = await withTimeout(gpu.requestAdapter(), 2500, 'WebGPU adapter probe');
          if (adapter) {
            return { deviceUsed: 'webgpu', dtypeUsed: 'fp16' };
          }
        }
      } catch {
        /* safely fall back to WASM without stalling or throwing */
      }
      return { deviceUsed: 'wasm', dtypeUsed: 'fp32' };
    })();
  }
  return cachedPreferredBackendPromise;
}

function configureTransformersEnv(transformers: typeof import('@huggingface/transformers')): void {
  const env = transformers.env as {
    allowLocalModels?: boolean;
    allowRemoteModels?: boolean;
    fetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
    backends?: {
      onnx?: {
        versions?: { web?: string };
        wasm?: {
          wasmPaths?: string | Record<string, string>;
          proxy?: boolean;
        };
      };
    };
  };

  // Critical for Cloudflare static hosting: never try fetching relative /models/...
  // paths (SPA fallback would return index.html instead of JSON/ONNX).
  env.allowLocalModels = false;
  env.allowRemoteModels = true;
  env.fetch = noReferrerFetch;

  const ortEnv = env.backends?.onnx;
  if (ortEnv?.wasm) {
    const version = ortEnv.versions?.web || ORT_VERSION;
    const base = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${version}/dist/`;
    // Always point explicitly to the CORS-enabled jsDelivr CDN dist URL.
    ortEnv.wasm.wasmPaths = base;
    ortEnv.wasm.proxy = false;
  }
}

async function getOrLoadLocalSegmentationModel(): Promise<LocalModelBundle & { reusedCache: boolean }> {
  const reusedCache = cachedLocalModelLoaded && cachedLocalModelPromise !== null;
  if (!cachedLocalModelPromise) {
    cachedLocalModelPromise = (async (): Promise<LocalModelBundle> => {
      const transformers = await import('@huggingface/transformers');
      configureTransformersEnv(transformers);
      const { AutoModel } = transformers;
      const preferred = await detectPreferredBackend();

      try {
        const model = (await AutoModel.from_pretrained('camclo/birefnet-lite-512', {
          device: preferred.deviceUsed,
          dtype: preferred.dtypeUsed
        } as Record<string, unknown>)) as unknown as LocalModelBundle['model'];
        cachedLocalModelLoaded = true;
        return { model, transformers, deviceUsed: preferred.deviceUsed, dtypeUsed: preferred.dtypeUsed };
      } catch (err) {
        logAiDebugError(
          `birefnet-512-load-${preferred.deviceUsed}`,
          err,
          `https://huggingface.co/camclo/birefnet-lite-512 (wasm: ${ORT_WASM_CDN_BASE})`
        );
        if (preferred.deviceUsed === 'webgpu') {
          // Safe automatic fallback to WASM if WebGPU backend fails to initialize on mobile
          cachedPreferredBackendPromise = Promise.resolve({ deviceUsed: 'wasm', dtypeUsed: 'fp32' });
          const model = (await AutoModel.from_pretrained('camclo/birefnet-lite-512', {
            device: 'wasm',
            dtype: 'fp32'
          } as Record<string, unknown>)) as unknown as LocalModelBundle['model'];
          cachedLocalModelLoaded = true;
          return { model, transformers, deviceUsed: 'wasm', dtypeUsed: 'fp32' };
        }
        throw err;
      }
    })().catch((err) => {
      cachedLocalModelPromise = null;
      cachedLocalModelLoaded = false;
      logAiDebugError(
        'birefnet-512-init',
        err,
        `https://huggingface.co/camclo/birefnet-lite-512 (wasm: ${ORT_WASM_CDN_BASE})`
      );
      throw err;
    });
  }
  const bundle = await cachedLocalModelPromise;
  return { ...bundle, reusedCache };
}

async function getOrLoadMediaPipeSegmenter(): Promise<MediaPipeSegmenterLike> {
  if (!cachedMediaPipeSegmenterPromise) {
    cachedMediaPipeSegmenterPromise = (async (): Promise<MediaPipeSegmenterLike> => {
      const vision = await withTimeout(
        import('@mediapipe/tasks-vision'),
        15000,
        'MediaPipe vision library load'
      );
      const filesetResolver = await withTimeout(
        vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_BASE_URL),
        15000,
        'MediaPipe WASM runtime load'
      );

      try {
        return (await withTimeout(
          vision.ImageSegmenter.createFromOptions(filesetResolver, {
            baseOptions: {
              modelAssetPath: SELFIE_SEGMENTER_MODEL_URL,
              delegate: 'GPU'
            },
            runningMode: 'IMAGE',
            outputCategoryMask: false,
            outputConfidenceMasks: true
          }),
          15000,
          'MediaPipe Selfie Segmenter GPU load'
        )) as unknown as MediaPipeSegmenterLike;
      } catch (gpuErr) {
        logAiDebugError('mediapipe-segmenter-gpu-fallback', gpuErr, SELFIE_SEGMENTER_MODEL_URL);
        return (await withTimeout(
          vision.ImageSegmenter.createFromOptions(filesetResolver, {
            baseOptions: {
              modelAssetPath: SELFIE_SEGMENTER_MODEL_URL,
              delegate: 'CPU'
            },
            runningMode: 'IMAGE',
            outputCategoryMask: false,
            outputConfidenceMasks: true
          }),
          15000,
          'MediaPipe Selfie Segmenter CPU load'
        )) as unknown as MediaPipeSegmenterLike;
      }
    })().catch((err) => {
      cachedMediaPipeSegmenterPromise = null;
      logAiDebugError('mediapipe-segmenter-init', err, `${MEDIAPIPE_WASM_BASE_URL} | ${SELFIE_SEGMENTER_MODEL_URL}`);
      throw err;
    });
  }
  return cachedMediaPipeSegmenterPromise;
}

/**
 * Quietly pre-warm the background removal session and preload the on-device model
 * after initial idle ONLY on desktop or Wi-Fi (keeps cached for reuse across photos).
 */
export function prewarmBgRemoval(): () => void {
  if (prewarmScheduled) return () => {};
  prewarmScheduled = true;
  return scheduleIdleTask(
    () => {
      void detectPreferredBackend();
      void getCloudSession().catch(() => {
        /* ignore offline/transient errors during idle pre-warm */
      });

      if (!shouldPreloadOnDeviceModel()) {
        console.log('[Cropzilly Preload] Skipped on-device model preload (mobile without Wi-Fi or Data Saver).');
        return;
      }

      const preloadStart = performance.now();
      void (async () => {
        try {
          const probe = await probeWebGpuForBiRefNet1024();
          if (probe.supported) {
            await getOrLoadBiRefNet1024Model();
            console.log(
              `[Cropzilly Preload] Cached BiRefNet 1024 (WebGPU) in ${formatDurationMs(performance.now() - preloadStart)}.`
            );
          } else {
            const loaded = await getOrLoadLocalSegmentationModel();
            console.log(
              `[Cropzilly Preload] Cached BiRefNet 512 (${loaded.deviceUsed.toUpperCase()}) in ${formatDurationMs(performance.now() - preloadStart)}.`
            );
          }
        } catch (err) {
          console.warn('[Cropzilly Preload] Background model preload failed:', err);
        }
      })();
    },
    { idleTimeoutMs: 4000, fallbackDelayMs: 1500 }
  );
}

function safeJsonStringify(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

async function callBiRefNetSpace(
  imageBlob: Blob,
  preferredWeights: string[],
  displayLabel: string,
  onStage?: (progress: StudioProgress) => void,
  timeoutMs: number = CLOUD_PREDICT_TIMEOUT_MS
): Promise<CloudCallResult> {
  onStage?.({
    stage: 'uploading',
    label: 'Uploading image...',
    detail: `Connecting to ${displayLabel}`
  });

  const { client, api } = await getCloudSession();
  const named = (api?.named_endpoints ?? {}) as Record<string, ApiEndpointMeta>;
  const entries = Object.entries(named);

  const chosen =
    entries.find(([name]) => name === '/image') ??
    entries.find(([, meta]) =>
      meta.parameters?.some(
        (p) => p.component?.toLowerCase() === 'image' || p.type?.toLowerCase().includes('blob')
      )
    ) ??
    entries[0];

  if (!chosen) throw new Error(`No callable image endpoint found on ${BIREFNET_SPACE}.`);

  const [endpointName, endpointMeta] = chosen;
  const payload: Record<string, unknown> = {};
  let weightUsed = preferredWeights[0];
  let resolutionRequested = '';

  for (const param of endpointMeta.parameters ?? []) {
    const key = param.parameter_name;
    if (!key) continue;
    const comp = (param.component ?? '').toLowerCase();
    const typeStr = (param.type ?? '').toLowerCase();
    const pyType = param.python_type?.type ?? '';

    if (comp === 'image' || typeStr.includes('blob') || typeStr.includes('file')) {
      payload[key] = imageBlob;
    } else if (key.toLowerCase().includes('resolution')) {
      resolutionRequested = String(param.parameter_default ?? '');
      payload[key] = resolutionRequested;
    } else if (key.toLowerCase().includes('weight')) {
      const match = preferredWeights.find((w) => pyType.includes(`'${w}'`));
      weightUsed = match ?? String(param.parameter_default ?? preferredWeights[0]);
      payload[key] = weightUsed;
    } else if (param.parameter_has_default) {
      payload[key] = param.parameter_default;
    } else if (typeStr === 'string') {
      payload[key] = '';
    }
  }

  const resolutionEffective =
    resolutionRequested.trim() ||
    `${KNOWN_DEFAULT_RESOLUTIONS[weightUsed] ?? 'model default'} (Space default for ${weightUsed})`;

  console.log('[BiRefNet Debug] Sending request:', {
    space: BIREFNET_SPACE,
    endpoint: endpointName,
    weights_file: weightUsed,
    resolutionRequested,
    resolutionEffective,
    uploadedBlob: {
      name: imageBlob instanceof File ? imageBlob.name : '(Blob)',
      type: imageBlob.type,
      sizeBytes: imageBlob.size
    }
  });

  onStage?.({
    stage: 'extracting',
    label: `Running ${displayLabel}...`,
    detail: `Space: ${BIREFNET_SPACE} • ${weightUsed} • ${resolutionEffective}`
  });

  let prediction;
  try {
    prediction = await withTimeout(client.predict(endpointName, payload), timeoutMs, displayLabel);
  } catch (err) {
    // Drop cached session if the remote socket/session failed so retries reconnect cleanly
    cachedCloudSessionPromise = null;
    throw err;
  }
  console.log('[BiRefNet Debug] Full server response:', prediction);

  const rawResponseJson = safeJsonStringify(prediction);
  const allUrls = collectImageUrls(prediction?.data);
  if (allUrls.length === 0) throw new Error(`${BIREFNET_SPACE} (${weightUsed}) returned no cutout image.`);

  // Gradio Imageslider returns [original, cutout]; check from last URL backwards.
  for (let idx = allUrls.length - 1; idx >= 0; idx--) {
    const url = allUrls[idx];
    const blob = await fetchUrlAsBlob(url);
    const img = await loadBlobAsImage(blob);
    const hasAlpha = hasAnyTransparentPixel(img);
    if (hasAlpha) {
      return {
        blob,
        weightUsed,
        endpointName,
        resolutionRequested,
        resolutionEffective,
        chosenUrl: url,
        allUrls,
        chosenIndex: idx,
        hasTransparency: true,
        rawResponseJson
      };
    }
  }

  const lastIdx = allUrls.length - 1;
  const fallbackBlob = await fetchUrlAsBlob(allUrls[lastIdx]);
  return {
    blob: fallbackBlob,
    weightUsed,
    endpointName,
    resolutionRequested,
    resolutionEffective,
    chosenUrl: allUrls[lastIdx],
    allUrls,
    chosenIndex: lastIdx,
    hasTransparency: false,
    rawResponseJson
  };
}

function extractAlphaBytesFromCutoutRgba(cutoutRgba: Uint8ClampedArray, pixelCount: number): Uint8Array {
  const alpha = new Uint8Array(pixelCount);
  let nonOpaque = 0;
  for (let i = 0; i < pixelCount; i++) {
    const a = cutoutRgba[i * 4 + 3];
    alpha[i] = a;
    if (a < 250) nonOpaque++;
  }
  if (nonOpaque === 0) throw new Error('Returned image has no transparent alpha channel.');
  return alpha;
}

let cachedWebGpu1024ProbePromise: Promise<WebGpu1024ProbeResult> | null = null;

function createAbortError(): Error {
  const err = new Error('Processing cancelled.');
  err.name = 'AbortError';
  return err;
}

function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  return (err as { name?: string }).name === 'AbortError';
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw createAbortError();
}

function raceWithAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(createAbortError());
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      cleanup();
      reject(createAbortError());
    };
    const cleanup = () => {
      signal.removeEventListener('abort', onAbort);
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (err) => {
        cleanup();
        reject(err);
      }
    );
  });
}

/**
 * Probe WebGPU adapter capability required by namiklee/birefnet-lite-1024-webgpu:
 * requires navigator.gpu adapter reporting maxStorageBuffersPerShaderStage >= 8.
 */
export async function probeWebGpuForBiRefNet1024(): Promise<WebGpu1024ProbeResult> {
  if (!cachedWebGpu1024ProbePromise) {
    cachedWebGpu1024ProbePromise = (async (): Promise<WebGpu1024ProbeResult> => {
      try {
        const gpu =
          typeof navigator !== 'undefined'
            ? (
                navigator as Navigator & {
                  gpu?: {
                    requestAdapter: () => Promise<{
                      limits?: { maxStorageBuffersPerShaderStage?: number };
                    } | null>;
                  };
                }
              ).gpu
            : undefined;
        if (!gpu || typeof gpu.requestAdapter !== 'function') {
          return { supported: false, reason: 'WebGPU is not available in this browser' };
        }
        const adapter = await withTimeout(gpu.requestAdapter(), 2500, 'WebGPU adapter probe');
        if (!adapter) {
          return { supported: false, reason: 'No WebGPU adapter found on this device' };
        }
        const maxBuffers = adapter.limits?.maxStorageBuffersPerShaderStage ?? 0;
        if (maxBuffers < BIREFNET_1024_MIN_STORAGE_BUFFERS) {
          return {
            supported: false,
            reason: `WebGPU adapter reports maxStorageBuffersPerShaderStage=${maxBuffers} (requires >= ${BIREFNET_1024_MIN_STORAGE_BUFFERS})`,
            maxStorageBuffersPerShaderStage: maxBuffers
          };
        }
        return {
          supported: true,
          reason: `WebGPU ready (maxStorageBuffersPerShaderStage=${maxBuffers})`,
          maxStorageBuffersPerShaderStage: maxBuffers
        };
      } catch (err) {
        return {
          supported: false,
          reason: `WebGPU check failed: ${formatErrorMessage(err)}`
        };
      }
    })();
  }
  return cachedWebGpu1024ProbePromise;
}

async function releaseCachedLocal512Model(): Promise<void> {
  if (!cachedLocalModelPromise) return;
  const pending = cachedLocalModelPromise;
  cachedLocalModelPromise = null;
  cachedLocalModelLoaded = false;
  try {
    const bundle = await pending;
    const disposable = bundle.model as { dispose?: () => Promise<void> | void };
    await disposable.dispose?.();
  } catch {
    /* ignore cleanup errors */
  }
}

async function releaseCachedLocal1024Model(): Promise<void> {
  if (!cachedLocal1024ModelPromise) return;
  const pending = cachedLocal1024ModelPromise;
  cachedLocal1024ModelPromise = null;
  cachedLocal1024ModelLoaded = false;
  try {
    const bundle = await pending;
    await bundle.model.dispose?.();
  } catch {
    /* ignore cleanup errors */
  }
}

async function getOrLoadBiRefNet1024Model(
  onProgress?: (pct: number, fileLabel: string, avgPct: number) => void,
  signal?: AbortSignal
): Promise<Local1024ModelBundle & { reusedCache: boolean }> {
  const reusedCache = cachedLocal1024ModelLoaded && cachedLocal1024ModelPromise !== null;
  if (!cachedLocal1024ModelPromise) {
    cachedLocal1024ModelPromise = (async (): Promise<Local1024ModelBundle> => {
      await releaseCachedLocal512Model();
      const transformers = await raceWithAbort(import('@huggingface/transformers'), signal);
      configureTransformersEnv(transformers);
      const { AutoModel } = transformers;
      const fileProgress = new Map<string, number>();

      const modelPromise = AutoModel.from_pretrained(BIREFNET_1024_REPO, {
        device: 'webgpu',
        dtype: 'fp32', // file is already fp16; prevents appending a dtype suffix
        model_file_name: 'model_fp16',
        progress_callback: (evt: { status?: string; file?: string; progress?: number }) => {
          if (signal?.aborted) return;
          if (typeof evt?.progress === 'number' && Number.isFinite(evt.progress)) {
            fileProgress.set(evt.file || 'model', Math.max(0, Math.min(100, evt.progress)));
            let sum = 0;
            fileProgress.forEach((v) => {
              sum += v;
            });
            const avg = Math.round(sum / Math.max(1, fileProgress.size));
            const pct = Math.min(82, Math.max(4, Math.round(avg * 0.8)));
            onProgress?.(pct, evt.file ? evt.file.split('/').pop() || 'model_fp16.onnx' : 'model_fp16.onnx', avg);
          }
        }
      } as Record<string, unknown>);

      const model = (await raceWithAbort(
        withTimeout(modelPromise, BIREFNET_1024_LOAD_TIMEOUT_MS, 'BiRefNet 1024 WebGPU load'),
        signal
      )) as unknown as BiRefNet1024Model;
      cachedLocal1024ModelLoaded = true;
      return { model, transformers };
    })().catch((err) => {
      cachedLocal1024ModelPromise = null;
      cachedLocal1024ModelLoaded = false;
      throw err;
    });
  }
  const bundle = await raceWithAbort(cachedLocal1024ModelPromise, signal);
  return { ...bundle, reusedCache };
}

/**
 * Run namiklee/birefnet-lite-1024-webgpu strictly per its model card:
 * - AutoModel.from_pretrained('namiklee/birefnet-lite-1024-webgpu', { device: 'webgpu', dtype: 'fp32', model_file_name: 'model_fp16' })
 * - Input: 1024x1024, rescale 1/255, ImageNet mean/std normalization, float32 [1,3,1024,1024]
 * - Output: logits -> always apply sigmoid
 * - Reuses the cached WebGPU model across photos; always disposes input/output tensors in finally.
 */
async function runLocalBiRefNet1024WebGpu(
  origRgba: Uint8ClampedArray,
  width: number,
  height: number,
  onStage?: (progress: StudioProgress) => void,
  signal?: AbortSignal
): Promise<{ alpha: Uint8Array; loadMs: number; inferenceMs: number; reusedCache: boolean }> {
  throwIfAborted(signal);
  const loadStart = performance.now();
  onStage?.({
    stage: 'extracting',
    label: 'Loading BiRefNet 1024 (on-device WebGPU)...',
    detail: 'Preparing high-detail hair cutout (1024×1024)',
    percent: cachedLocal1024ModelLoaded ? 82 : 2
  });

  const { model, transformers, reusedCache } = await getOrLoadBiRefNet1024Model((pct, fileLabel, avg) => {
    onStage?.({
      stage: 'extracting',
      label: 'Downloading better hair model (on-device)...',
      detail: `${fileLabel} • ${avg}%`,
      percent: pct
    });
  }, signal);
  const loadMs = Math.round(performance.now() - loadStart);
  throwIfAborted(signal);

  const size = BIREFNET_1024_SIZE;
  const plane = size * size;
  const canvas = document.createElement('canvas');
  const srcCanvas = document.createElement('canvas');
  const maskCanvas = document.createElement('canvas');
  let inputTensor: { dispose?: () => void } | null = null;
  let outputTensor: { data: ArrayLike<number>; dispose?: () => void } | null = null;
  const inferStart = performance.now();

  try {
    onStage?.({
      stage: 'extracting',
      label: 'Running BiRefNet 1024 (on-device WebGPU)...',
      detail: 'Tracing fine hair strands at 1024×1024',
      percent: 86
    });
    await yieldNextFrame();

    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable for BiRefNet 1024.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    srcCanvas.width = width;
    srcCanvas.height = height;
    const sCtx = srcCanvas.getContext('2d');
    if (!sCtx) throw new Error('Source canvas unavailable for BiRefNet 1024.');
    sCtx.putImageData(new ImageData(new Uint8ClampedArray(origRgba), width, height), 0, 0);
    ctx.drawImage(srcCanvas, 0, 0, size, size);
    releaseCanvas(srcCanvas);

    const img1024 = ctx.getImageData(0, 0, size, size).data;
    releaseCanvas(canvas);
    await yieldNextFrame();
    throwIfAborted(signal);

    // Exact preprocessing from preprocessor_config.json: rescale 1/255 + ImageNet mean/std
    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];
    const inputData = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      const p = i * 4;
      inputData[i] = (img1024[p] / 255 - mean[0]) / std[0];
      inputData[plane + i] = (img1024[p + 1] / 255 - mean[1]) / std[1];
      inputData[plane * 2 + i] = (img1024[p + 2] / 255 - mean[2]) / std[2];
    }

    await yieldNextFrame();
    throwIfAborted(signal);

    const tensorObj = new transformers.Tensor('float32', inputData, [1, 3, size, size]);
    inputTensor = tensorObj as unknown as { dispose?: () => void };

    const outputs = await raceWithAbort(
      withTimeout(
        model({ input_image: tensorObj }),
        BIREFNET_1024_INFERENCE_TIMEOUT_MS,
        'BiRefNet 1024 WebGPU inference'
      ),
      signal
    );
    throwIfAborted(signal);

    const firstKey = Object.keys(outputs)[0];
    outputTensor = outputs[firstKey];
    const raw = outputTensor?.data;
    if (!raw || raw.length < plane) {
      throw new Error('BiRefNet 1024 WebGPU returned empty output.');
    }

    onStage?.({
      stage: 'rendering',
      label: 'Rendering high-detail cutout...',
      detail: 'Applying sigmoid logits at 1024×1024',
      percent: 94
    });
    await yieldNextFrame();

    // Model card explicitly requires applying sigmoid to raw logits output (offloaded to Web Worker)
    const maskRgba = await sigmoidLogitsToMaskViaWorker(raw, plane, { applySigmoid: true });
    maskCanvas.width = size;
    maskCanvas.height = size;
    const mCtx = maskCanvas.getContext('2d');
    if (!mCtx) throw new Error('Mask canvas unavailable for BiRefNet 1024.');
    mCtx.putImageData(new ImageData(new Uint8ClampedArray(maskRgba), size, size), 0, 0);

    const alpha = progressiveUpscaleMaskToAlpha(maskCanvas, width, height);
    releaseCanvas(maskCanvas);
    return { alpha, loadMs, inferenceMs: Math.round(performance.now() - inferStart), reusedCache };
  } catch (err) {
    if (!isAbortError(err)) {
      void releaseCachedLocal1024Model();
    }
    throw err;
  } finally {
    try {
      inputTensor?.dispose?.();
    } catch {
      /* ignore tensor dispose errors */
    }
    try {
      outputTensor?.dispose?.();
    } catch {
      /* ignore output dispose errors */
    }
    releaseCanvas(srcCanvas);
    releaseCanvas(canvas);
    releaseCanvas(maskCanvas);
  }
}

async function runLocalBiRefNet512Fallback(
  origRgba: Uint8ClampedArray,
  width: number,
  height: number,
  onStage?: (progress: StudioProgress) => void,
  signal?: AbortSignal
): Promise<{
  alpha: Uint8Array;
  deviceUsed: string;
  dtypeUsed: string;
  loadMs: number;
  inferenceMs: number;
  reusedCache: boolean;
}> {
  throwIfAborted(signal);
  await releaseCachedLocal1024Model();
  onStage?.({
    stage: 'extracting',
    label: 'Stage 3/4: Loading BiRefNet 512 fallback...',
    detail: 'camclo/birefnet-lite-512 (local 512×512)'
  });

  await yieldNextFrame();
  throwIfAborted(signal);
  const loadStart = performance.now();
  const { model, transformers, deviceUsed, dtypeUsed, reusedCache } = await raceWithAbort(
    withTimeout(
      getOrLoadLocalSegmentationModel(),
      BIREFNET_512_LOAD_TIMEOUT_MS,
      'BiRefNet 512 model load'
    ),
    signal
  );
  const loadMs = Math.round(performance.now() - loadStart);
  throwIfAborted(signal);

  const inferStart = performance.now();
  const size = 512;
  const plane = size * size;
  const canvas = document.createElement('canvas');
  const srcCanvas = document.createElement('canvas');
  const maskCanvas = document.createElement('canvas');
  let tensor: { dispose?: () => void } | null = null;

  try {
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    srcCanvas.width = width;
    srcCanvas.height = height;
    const sCtx = srcCanvas.getContext('2d');
    if (!sCtx) throw new Error('Source canvas unavailable.');
    sCtx.putImageData(new ImageData(new Uint8ClampedArray(origRgba), width, height), 0, 0);
    ctx.drawImage(srcCanvas, 0, 0, size, size);
    releaseCanvas(srcCanvas);

    const img512 = ctx.getImageData(0, 0, size, size).data;
    releaseCanvas(canvas);

    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];
    const inputData = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      const p = i * 4;
      inputData[i] = (img512[p] / 255 - mean[0]) / std[0];
      inputData[plane + i] = (img512[p + 1] / 255 - mean[1]) / std[1];
      inputData[plane * 2 + i] = (img512[p + 2] / 255 - mean[2]) / std[2];
    }

    await yieldNextFrame();
    throwIfAborted(signal);
    onStage?.({
      stage: 'extracting',
      label: 'Stage 3/4: Running BiRefNet 512...',
      detail: `Tracing cutout on ${deviceUsed.toUpperCase()}`
    });
    const inputTensor = new transformers.Tensor('float32', inputData, [1, 3, size, size]);
    tensor = inputTensor as unknown as { dispose?: () => void };
    const outputs = await raceWithAbort(
      withTimeout(
        model({ input_image: inputTensor }),
        BIREFNET_512_INFERENCE_TIMEOUT_MS,
        'BiRefNet 512 inference'
      ),
      signal
    );
    throwIfAborted(signal);

    const raw = outputs[Object.keys(outputs)[0]]?.data;
    if (!raw || raw.length < plane) throw new Error('BiRefNet 512 fallback returned empty output.');

    const maskRgba = await sigmoidLogitsToMaskViaWorker(raw, plane, { detectSigmoid: true });
    maskCanvas.width = size;
    maskCanvas.height = size;
    const mCtx = maskCanvas.getContext('2d');
    if (!mCtx) throw new Error('Mask canvas unavailable.');
    mCtx.putImageData(new ImageData(new Uint8ClampedArray(maskRgba), size, size), 0, 0);

    const alpha = progressiveUpscaleMaskToAlpha(maskCanvas, width, height);
    releaseCanvas(maskCanvas);
    return {
      alpha,
      deviceUsed,
      dtypeUsed,
      loadMs,
      inferenceMs: Math.round(performance.now() - inferStart),
      reusedCache
    };
  } finally {
    try {
      tensor?.dispose?.();
    } catch {
      /* ignore tensor dispose errors */
    }
    releaseCanvas(srcCanvas);
    releaseCanvas(canvas);
    releaseCanvas(maskCanvas);
  }
}

async function runMediaPipeSelfieFallback(
  origRgba: Uint8ClampedArray,
  width: number,
  height: number,
  onStage?: (progress: StudioProgress) => void,
  signal?: AbortSignal
): Promise<{ alpha: Uint8Array; modelWidth: number; modelHeight: number }> {
  throwIfAborted(signal);
  onStage?.({
    stage: 'extracting',
    label: 'Stage 4/4: Loading MediaPipe backup...',
    detail: 'MediaPipe Selfie Segmentation (on-device)'
  });

  await yieldNextFrame();
  throwIfAborted(signal);
  const segmenter = await raceWithAbort(
    withTimeout(
      getOrLoadMediaPipeSegmenter(),
      MEDIAPIPE_LOAD_TIMEOUT_MS,
      'MediaPipe Selfie Segmenter load'
    ),
    signal
  );
  throwIfAborted(signal);
  const srcCanvas = document.createElement('canvas');
  const maskCanvas = document.createElement('canvas');
  let segResult: ReturnType<MediaPipeSegmenterLike['segment']> | null = null;

  try {
    srcCanvas.width = width;
    srcCanvas.height = height;
    const sCtx = srcCanvas.getContext('2d');
    if (!sCtx) throw new Error('Source canvas unavailable for MediaPipe.');
    sCtx.putImageData(new ImageData(new Uint8ClampedArray(origRgba), width, height), 0, 0);

    await yieldNextFrame();
    throwIfAborted(signal);
    onStage?.({
      stage: 'extracting',
      label: 'Stage 4/4: Running MediaPipe Selfie...',
      detail: 'Creating backup portrait cutout'
    });
    segResult = await raceWithAbort(
      withTimeout(
        Promise.resolve().then(() => segmenter.segment(srcCanvas)),
        MEDIAPIPE_INFERENCE_TIMEOUT_MS,
        'MediaPipe Selfie Segmenter inference'
      ),
      signal
    );
    throwIfAborted(signal);
    const masks = segResult?.confidenceMasks;
    if (!masks || masks.length === 0) {
      throw new Error('MediaPipe Selfie Segmenter returned no confidence mask.');
    }

    // selfie_segmenter outputs 1 mask (foreground probability); multiclass outputs [bg, ..., person]
    const personMask = masks.length >= 2 ? masks[masks.length - 1] : masks[0];
    const mw = personMask.width;
    const mh = personMask.height;
    const raw = personMask.getAsFloat32Array();
    if (!raw || raw.length < mw * mh) {
      throw new Error('MediaPipe Selfie Segmenter returned empty mask buffer.');
    }

    // Guard polarity: if a single-channel mask ever encodes background=1, person=0
    // (rare older model exports), check outer edge average vs center average.
    let invert = false;
    if (masks.length === 1) {
      let edgeSum = 0;
      let edgeCount = 0;
      for (let x = 0; x < mw; x += Math.max(1, Math.floor(mw / 16))) {
        edgeSum += raw[x] + raw[(mh - 1) * mw + x];
        edgeCount += 2;
      }
      let centerSum = 0;
      let centerCount = 0;
      const y0 = Math.floor(mh * 0.3);
      const y1 = Math.floor(mh * 0.7);
      const x0 = Math.floor(mw * 0.3);
      const x1 = Math.floor(mw * 0.7);
      const stepY = Math.max(1, Math.floor((y1 - y0) / 10));
      const stepX = Math.max(1, Math.floor((x1 - x0) / 10));
      for (let y = y0; y < y1; y += stepY) {
        for (let x = x0; x < x1; x += stepX) {
          centerSum += raw[y * mw + x];
          centerCount++;
        }
      }
      const edgeAvg = edgeCount > 0 ? edgeSum / edgeCount : 0;
      const centerAvg = centerCount > 0 ? centerSum / centerCount : 1;
      if (edgeAvg > 0.65 && centerAvg < 0.35) {
        invert = true;
      }
    }

    maskCanvas.width = mw;
    maskCanvas.height = mh;
    const mCtx = maskCanvas.getContext('2d');
    if (!mCtx) throw new Error('Mask canvas unavailable for MediaPipe.');
    const maskImg = mCtx.createImageData(mw, mh);
    for (let i = 0; i < mw * mh; i++) {
      const prob = Math.max(0, Math.min(1, Number(raw[i])));
      const fg = invert ? 1 - prob : prob;
      const a = Math.round(fg * 255);
      const p = i * 4;
      maskImg.data[p] = a;
      maskImg.data[p + 1] = a;
      maskImg.data[p + 2] = a;
      maskImg.data[p + 3] = 255;
    }
    mCtx.putImageData(maskImg, 0, 0);

    const alpha = progressiveUpscaleMaskToAlpha(maskCanvas, width, height);
    return { alpha, modelWidth: mw, modelHeight: mh };
  } finally {
    try {
      segResult?.confidenceMasks?.forEach((m) => m.close?.());
      segResult?.close?.();
    } catch {
      /* ignore mask dispose errors */
    }
    releaseCanvas(srcCanvas);
    releaseCanvas(maskCanvas);
  }
}

export async function runMattingHR(
  originalFile: File | Blob,
  exifFixedImage: HTMLImageElement,
  onStage?: (progress: StudioProgress) => void,
  options?: RunMattingOptions
): Promise<CutoutData> {
  const signal = options?.signal;
  throwIfAborted(signal);

  const pipelineStart = performance.now();
  const stageTimings: CutoutStageTiming[] = [];
  const logPipelineTimings = (engineLabel: string) => {
    const totalMs = Math.round(performance.now() - pipelineStart);
    console.log(
      `[Cropzilly Timing] ${engineLabel} finished in ${formatDurationMs(totalMs)}`,
      stageTimings.map((t) => `${t.stage}${t.detail ? ` (${t.detail})` : ''}: ${formatDurationMs(t.durationMs)}`)
    );
    return totalMs;
  };

  const origW = exifFixedImage.naturalWidth || exifFixedImage.width;
  const origH = exifFixedImage.naturalHeight || exifFixedImage.height;
  if (!origW || !origH) throw new Error('Invalid image dimensions.');

  await yieldNextFrame();
  throwIfAborted(signal);

  // Use a 1600px max-side working copy for on-screen preview & editing on all devices.
  // Full-resolution exports always composite onto the untouched original image.
  const prepStart = performance.now();
  const outputDims = computeConstrainedDimensions(origW, origH, WORKING_COPY_MAX_SIDE);
  const width = outputDims.width;
  const height = outputDims.height;

  const origRgba = extractImagePixels(exifFixedImage, width, height);
  const inferenceMaxSide = getInferenceMaxSide();
  const prepared = await resizeImageForInference(exifFixedImage, originalFile, inferenceMaxSide);
  const uploadBlob = prepared.blob;
  const fileName = originalFile instanceof File ? originalFile.name : '(Camera/Clipboard Blob)';
  stageTimings.push({
    stage: 'Prepare photo',
    durationMs: Math.round(performance.now() - prepStart),
    status: 'ok'
  });

  const errors: string[] = [];
  const skippedHigherEngines: string[] = [];

  // 1. Cloud HD (skipped when user taps mobile "Better hair" button or after ZeroGPU quota limit is hit)
  if (options?.skipCloud) {
    skippedHigherEngines.push('Cloud HD: skipped (user requested on-device BiRefNet 1024)');
    stageTimings.push({ stage: 'Cloud HD', durationMs: 0, status: 'skipped', detail: 'requested 1024' });
  } else if (cloudQuotaExhausted) {
    const quotaMsg = 'ZeroGPU daily quota reached for this session';
    errors.push(`Cloud HD: ${quotaMsg}`);
    skippedHigherEngines.push(`Cloud HD: skipped — ${quotaMsg}`);
    stageTimings.push({ stage: 'Cloud HD', durationMs: 0, status: 'skipped', detail: 'quota limit' });
  } else {
    const cloudStageStart = performance.now();
    try {
      onStage?.({
        stage: 'extracting',
        label: 'Stage 1/4: Cloud HD cutout...',
        detail: 'Connecting to Matting-HR'
      });
      const cloudCall = callBiRefNetSpace(
        uploadBlob,
        MATTING_HR_WEIGHTS,
        'Matting-HR (Cloud)',
        onStage,
        CLOUD_PREDICT_TIMEOUT_MS
      );
      const cloudRes = await raceWithAbort(
        withTimeout(cloudCall, CLOUD_PREDICT_TIMEOUT_MS, 'Cloud Space metadata/inference'),
        signal
      );

      throwIfAborted(signal);
      stageTimings.push({
        stage: 'Cloud HD',
        durationMs: Math.round(performance.now() - cloudStageStart),
        status: 'ok'
      });

      const postStart = performance.now();
      onStage?.({
        stage: 'rendering',
        label: 'Reading raw model PNG...',
        detail: 'No post-processing applied'
      });

      const cutoutImg = await loadBlobAsImage(cloudRes.blob);
      const returnedW = cutoutImg.naturalWidth || cutoutImg.width;
      const returnedH = cutoutImg.naturalHeight || cutoutImg.height;
      const resizedToMatchInput = returnedW !== width || returnedH !== height;
      const dimensionMismatchWarning = resizedToMatchInput && !prepared.wasDownscaled && !outputDims.scaled
        ? `Server returned ${returnedW}×${returnedH} but uploaded photo is ${width}×${height} (check EXIF rotation or Space resize).`
        : null;

      if (dimensionMismatchWarning) {
        console.warn('[BiRefNet Debug]', dimensionMismatchWarning);
      }

      const serverCutoutRgba = extractImagePixels(cutoutImg, width, height);
      const mattingAlpha = extractAlphaBytesFromCutoutRgba(serverCutoutRgba, width * height);
      const useServerDecontaminatedRgb = !prepared.wasDownscaled && !outputDims.scaled && !resizedToMatchInput;
      const modelCutoutRgba = useServerDecontaminatedRgb ? serverCutoutRgba : null;
      const hairRegionMask = computeHairRegionMask(mattingAlpha, width, height);
      const counts = countSoftAlphaPixels(mattingAlpha, hairRegionMask, width, height);
      stageTimings.push({
        stage: 'Mask & edge setup',
        durationMs: Math.round(performance.now() - postStart),
        status: 'ok'
      });
      const totalTimeMs = logPipelineTimings('Cloud HD');

      const debugInfo: CutoutDebugInfo = {
        space: BIREFNET_SPACE,
        endpoint: cloudRes.endpointName,
        weightsFile: cloudRes.weightUsed,
        resolutionRequested: cloudRes.resolutionRequested || '(empty → Space default)',
        resolutionEffective: cloudRes.resolutionEffective,
        usedFallback: false,
        fallbackReason: null,
        engineUsed: 'Cloud HD',
        skippedHigherEngines: [],
        stageTimings,
        totalTimeMs,
        uploadedFile: {
          name: fileName,
          type: uploadBlob.type || 'unknown',
          sizeBytes: uploadBlob.size,
          width: prepared.width,
          height: prepared.height,
          sentUnmodifiedOriginal: !prepared.wasDownscaled
        },
        returnedImage: {
          url: cloudRes.chosenUrl,
          allUrls: cloudRes.allUrls,
          chosenIndex: cloudRes.chosenIndex,
          width: returnedW,
          height: returnedH,
          mimeType: cloudRes.blob.type || 'unknown',
          sizeBytes: cloudRes.blob.size,
          hasTransparency: cloudRes.hasTransparency,
          resizedToMatchInput
        },
        rawResponseJson: cloudRes.rawResponseJson,
        hairSoftAlphaCount: counts.hairSoftAlphaCount,
        hairRegionPixels: counts.hairRegionPixels,
        fullSoftAlphaCount: counts.fullSoftAlphaCount,
        usedModelDecontaminatedRgb: useServerDecontaminatedRgb,
        dimensionMismatchWarning
      };

      console.log('[BiRefNet Debug] Final Matting-HR summary:', debugInfo);

      return {
        origRgba,
        modelCutoutRgba,
        rawMaskPngBlob: cloudRes.blob,
        mattingAlpha,
        generalAlpha: null,
        combinedAlpha: null,
        hairRegionMask,
        width,
        height,
        mattingEngineLabel:
          cloudRes.weightUsed === 'BiRefNet_HR-matting'
            ? 'Matting-HR (Cloud)'
            : `${cloudRes.weightUsed} (Cloud)`,
        generalEngineLabel: null,
        usedLocalFallback: false,
        inferenceTimeMs: totalTimeMs,
        debugInfo
      };
    } catch (err) {
      if (isAbortError(err)) throw err;
      stageTimings.push({
        stage: 'Cloud HD',
        durationMs: Math.round(performance.now() - cloudStageStart),
        status: 'failed'
      });
      const msg = formatErrorMessage(err);
      const isQuota = isQuotaOrRateLimitError(msg) || isQuotaOrRateLimitError(err);
      if (isQuota) {
        cloudQuotaExhausted = true;
        console.warn('[BiRefNet Debug] Cloud HD ZeroGPU quota reached; switching to on-device engines:', msg);
      } else {
        logAiDebugError('cloud-matting-hr-fallback', err, BIREFNET_SPACE_URL);
        console.warn('[BiRefNet Debug] Matting-HR cloud failed, trying on-device engines:', msg);
      }
      errors.push(`Cloud HD: ${msg}`);
      skippedHigherEngines.push(`Cloud HD: ${msg}`);
    }
  }

  // 2. BiRefNet 1024 (WebGPU only; auto on desktop, opt-in via button on mobile)
  const isMobile = shouldUseMobileBudget();
  const probeStart = performance.now();
  const webGpuProbe = await probeWebGpuForBiRefNet1024();
  stageTimings.push({
    stage: 'WebGPU check',
    durationMs: Math.round(performance.now() - probeStart),
    status: webGpuProbe.supported ? 'ok' : 'skipped'
  });
  throwIfAborted(signal);

  const shouldAttempt1024 = webGpuProbe.supported && (!isMobile || Boolean(options?.force1024));
  if (!webGpuProbe.supported) {
    skippedHigherEngines.push(`BiRefNet 1024 (WebGPU): skipped — ${webGpuProbe.reason}`);
  } else if (isMobile && !options?.force1024) {
    skippedHigherEngines.push('BiRefNet 1024 (WebGPU): skipped on mobile — tap "Better hair (large download)" to load');
  }

  if (shouldAttempt1024) {
    const attempt1024Start = performance.now();
    try {
      const res1024 = await runLocalBiRefNet1024WebGpu(origRgba, width, height, onStage, signal);
      throwIfAborted(signal);
      stageTimings.push({
        stage: 'BiRefNet 1024 load',
        durationMs: res1024.loadMs,
        status: 'ok',
        detail: res1024.reusedCache ? 'reused cached' : 'downloaded/cached'
      });
      stageTimings.push({
        stage: 'BiRefNet 1024 inference',
        durationMs: res1024.inferenceMs,
        status: 'ok'
      });
      const post1024Start = performance.now();
      const hairRegionMask = computeHairRegionMask(res1024.alpha, width, height);
      const counts = countSoftAlphaPixels(res1024.alpha, hairRegionMask, width, height);
      const rawMaskPngBlob = await encodeAlphaAsLosslessPng(res1024.alpha, width, height);
      stageTimings.push({
        stage: 'Mask & edge setup',
        durationMs: Math.round(performance.now() - post1024Start),
        status: 'ok'
      });
      const totalTimeMs = logPipelineTimings('BiRefNet 1024 (WebGPU)');

      const debugInfo: CutoutDebugInfo = {
        space: `${BIREFNET_1024_REPO} (LOCAL WEBGPU)`,
        endpoint: 'AutoModel.from_pretrained (browser WebGPU)',
        weightsFile: `${BIREFNET_1024_REPO}/onnx/model_fp16.onnx`,
        resolutionRequested: '1024x1024',
        resolutionEffective: '1024x1024 (upscaled to original photo size)',
        usedFallback: true,
        fallbackReason: skippedHigherEngines.length > 0 ? skippedHigherEngines.join(' | ') : null,
        engineUsed: 'BiRefNet 1024 (WebGPU)',
        skippedHigherEngines,
        stageTimings,
        totalTimeMs,
        uploadedFile: {
          name: fileName,
          type: uploadBlob.type || 'unknown',
          sizeBytes: uploadBlob.size,
          width,
          height,
          sentUnmodifiedOriginal: true
        },
        returnedImage: {
          url: '(local in-browser WebGPU tensor)',
          allUrls: [],
          chosenIndex: 0,
          width: 1024,
          height: 1024,
          mimeType: 'image/png',
          sizeBytes: rawMaskPngBlob?.size ?? 0,
          hasTransparency: true,
          resizedToMatchInput: width !== 1024 || height !== 1024
        },
        rawResponseJson: safeJsonStringify({
          engine: 'birefnet-1024-webgpu',
          repo: BIREFNET_1024_REPO,
          skippedHigherEngines,
          rawOutputSize: '1024x1024',
          reusedCachedModel: res1024.reusedCache
        }),
        hairSoftAlphaCount: counts.hairSoftAlphaCount,
        hairRegionPixels: counts.hairRegionPixels,
        fullSoftAlphaCount: counts.fullSoftAlphaCount,
        usedModelDecontaminatedRgb: false,
        dimensionMismatchWarning: null
      };

      console.log('[BiRefNet Debug] BiRefNet 1024 WebGPU summary:', debugInfo);

      return {
        origRgba,
        modelCutoutRgba: null,
        rawMaskPngBlob,
        mattingAlpha: res1024.alpha,
        generalAlpha: null,
        combinedAlpha: null,
        hairRegionMask,
        width,
        height,
        mattingEngineLabel: 'BiRefNet 1024 (WebGPU)',
        generalEngineLabel: null,
        usedLocalFallback: true,
        inferenceTimeMs: totalTimeMs,
        debugInfo
      };
    } catch (err1024) {
      if (isAbortError(err1024)) throw err1024;
      stageTimings.push({
        stage: 'BiRefNet 1024',
        durationMs: Math.round(performance.now() - attempt1024Start),
        status: 'failed'
      });
      const msg1024 = formatErrorMessage(err1024);
      logAiDebugError(
        'birefnet-1024-webgpu-failed',
        err1024,
        `${BIREFNET_1024_URL}/resolve/main/onnx/model_fp16.onnx (wasm: ${ORT_WASM_CDN_BASE})`
      );
      errors.push(`BiRefNet 1024 WebGPU: ${msg1024}`);
      skippedHigherEngines.push(`BiRefNet 1024 (WebGPU): failed — ${msg1024}`);
      if (options?.force1024) {
        throw err1024;
      }
    }
  }

  // 3. BiRefNet 512 (on-device)
  throwIfAborted(signal);
  const attempt512Start = performance.now();
  try {
    const fallback = await runLocalBiRefNet512Fallback(origRgba, width, height, onStage, signal);
    throwIfAborted(signal);
    stageTimings.push({
      stage: 'BiRefNet 512 load',
      durationMs: fallback.loadMs,
      status: 'ok',
      detail: fallback.reusedCache ? 'reused cached' : 'loaded/cached'
    });
    stageTimings.push({
      stage: 'BiRefNet 512 inference',
      durationMs: fallback.inferenceMs,
      status: 'ok',
      detail: fallback.deviceUsed.toUpperCase()
    });
    const post512Start = performance.now();
    const hairRegionMask = computeHairRegionMask(fallback.alpha, width, height);
    const counts = countSoftAlphaPixels(fallback.alpha, hairRegionMask, width, height);
    const rawMaskPngBlob = await encodeAlphaAsLosslessPng(fallback.alpha, width, height);
    stageTimings.push({
      stage: 'Mask & edge setup',
      durationMs: Math.round(performance.now() - post512Start),
      status: 'ok'
    });
    const engineLabel = `BiRefNet 512 (${fallback.deviceUsed.toUpperCase()})`;
    const totalTimeMs = logPipelineTimings(engineLabel);

    const debugInfo: CutoutDebugInfo = {
      space: 'camclo/birefnet-lite-512 (LOCAL FALLBACK)',
      endpoint: 'AutoModel.from_pretrained (browser)',
      weightsFile: `camclo/birefnet-lite-512 (${fallback.deviceUsed}, ${fallback.dtypeUsed})`,
      resolutionRequested: '512x512',
      resolutionEffective: '512x512 (upscaled to original photo size)',
      usedFallback: true,
      fallbackReason: errors.join(' | '),
      engineUsed: engineLabel,
      skippedHigherEngines,
      stageTimings,
      totalTimeMs,
      uploadedFile: {
        name: fileName,
        type: uploadBlob.type || 'unknown',
        sizeBytes: uploadBlob.size,
        width,
        height,
        sentUnmodifiedOriginal: true
      },
      returnedImage: {
        url: '(local in-browser tensor)',
        allUrls: [],
        chosenIndex: 0,
        width: 512,
        height: 512,
        mimeType: 'image/png',
        sizeBytes: rawMaskPngBlob?.size ?? 0,
        hasTransparency: true,
        resizedToMatchInput: width !== 512 || height !== 512
      },
      rawResponseJson: safeJsonStringify({
        fallback: true,
        cloudError: errors.join(' | '),
        skippedHigherEngines,
        localModel: 'camclo/birefnet-lite-512',
        device: fallback.deviceUsed,
        dtype: fallback.dtypeUsed,
        rawOutputSize: '512x512',
        reusedCachedModel: fallback.reusedCache
      }),
      hairSoftAlphaCount: counts.hairSoftAlphaCount,
      hairRegionPixels: counts.hairRegionPixels,
      fullSoftAlphaCount: counts.fullSoftAlphaCount,
      usedModelDecontaminatedRgb: false,
      dimensionMismatchWarning:
        'FALLBACK USED: BiRefNet 512 runs at 512×512, which loses fine flyaway hair strands compared to Matting-HR 2048×2048.'
    };

    console.log('[BiRefNet Debug] Fallback BiRefNet 512 summary:', debugInfo);

    return {
      origRgba,
      modelCutoutRgba: null,
      rawMaskPngBlob,
      mattingAlpha: fallback.alpha,
      generalAlpha: null,
      combinedAlpha: null,
      hairRegionMask,
      width,
      height,
      mattingEngineLabel: 'BiRefNet 512 (Fallback)',
      generalEngineLabel: null,
      usedLocalFallback: true,
      inferenceTimeMs: totalTimeMs,
      debugInfo
    };
  } catch (fallbackErr) {
    if (isAbortError(fallbackErr)) throw fallbackErr;
    stageTimings.push({
      stage: 'BiRefNet 512',
      durationMs: Math.round(performance.now() - attempt512Start),
      status: 'failed'
    });
    const msg512 = formatErrorMessage(fallbackErr);
    logAiDebugError(
      'birefnet-512-fallback-failed',
      fallbackErr,
      `https://huggingface.co/camclo/birefnet-lite-512 (wasm: ${ORT_WASM_CDN_BASE})`
    );
    errors.push(`BiRefNet 512 fallback: ${msg512}`);
    skippedHigherEngines.push(`BiRefNet 512: failed — ${msg512}`);
  }

  // 4. MediaPipe Selfie Segmenter (last resort)
  throwIfAborted(signal);
  const mpStart = performance.now();
  try {
    const mp = await runMediaPipeSelfieFallback(origRgba, width, height, onStage, signal);
    throwIfAborted(signal);
    stageTimings.push({
      stage: 'MediaPipe Selfie',
      durationMs: Math.round(performance.now() - mpStart),
      status: 'ok'
    });
    const postMpStart = performance.now();
    const hairRegionMask = computeHairRegionMask(mp.alpha, width, height);
    const counts = countSoftAlphaPixels(mp.alpha, hairRegionMask, width, height);
    const rawMaskPngBlob = await encodeAlphaAsLosslessPng(mp.alpha, width, height);
    stageTimings.push({
      stage: 'Mask & edge setup',
      durationMs: Math.round(performance.now() - postMpStart),
      status: 'ok'
    });
    const totalTimeMs = logPipelineTimings('MediaPipe Selfie Segmenter');

    const debugInfo: CutoutDebugInfo = {
      space: 'MediaPipe Selfie Segmenter (LOCAL BACKUP)',
      endpoint: 'ImageSegmenter.segment (browser)',
      weightsFile: 'selfie_segmenter float16',
      resolutionRequested: `${mp.modelWidth}x${mp.modelHeight}`,
      resolutionEffective: `${mp.modelWidth}x${mp.modelHeight} (upscaled to original photo size)`,
      usedFallback: true,
      fallbackReason: errors.join(' | '),
      engineUsed: 'MediaPipe Selfie Segmenter (last resort)',
      skippedHigherEngines,
      stageTimings,
      totalTimeMs,
      uploadedFile: {
        name: fileName,
        type: uploadBlob.type || 'unknown',
        sizeBytes: uploadBlob.size,
        width,
        height,
        sentUnmodifiedOriginal: true
      },
      returnedImage: {
        url: SELFIE_SEGMENTER_MODEL_URL,
        allUrls: [SELFIE_SEGMENTER_MODEL_URL],
        chosenIndex: 0,
        width: mp.modelWidth,
        height: mp.modelHeight,
        mimeType: 'image/png',
        sizeBytes: rawMaskPngBlob?.size ?? 0,
        hasTransparency: true,
        resizedToMatchInput: width !== mp.modelWidth || height !== mp.modelHeight
      },
      rawResponseJson: safeJsonStringify({
        fallback: true,
        backupEngine: 'mediapipe-selfie-segmenter',
        skippedHigherEngines,
        errors
      }),
      hairSoftAlphaCount: counts.hairSoftAlphaCount,
      hairRegionPixels: counts.hairRegionPixels,
      fullSoftAlphaCount: counts.fullSoftAlphaCount,
      usedModelDecontaminatedRgb: false,
      dimensionMismatchWarning: null
    };

    console.log('[BiRefNet Debug] MediaPipe Selfie backup summary:', debugInfo);

    return {
      origRgba,
      modelCutoutRgba: null,
      rawMaskPngBlob,
      mattingAlpha: mp.alpha,
      generalAlpha: null,
      combinedAlpha: null,
      hairRegionMask,
      width,
      height,
      mattingEngineLabel: 'Standard (on-device)',
      generalEngineLabel: null,
      usedLocalFallback: true,
      inferenceTimeMs: totalTimeMs,
      debugInfo
    };
  } catch (mpErr) {
    if (isAbortError(mpErr)) throw mpErr;
    logAiDebugError(
      'mediapipe-selfie-backup-failed',
      mpErr,
      `${MEDIAPIPE_WASM_BASE_URL} | ${SELFIE_SEGMENTER_MODEL_URL}`
    );
    errors.push(`MediaPipe fallback: ${formatErrorMessage(mpErr)}`);
    throw new Error(`Background removal failed. ${errors.join(' | ')}`);
  }
}

export async function runBiRefNet1024Upgrade(
  originalFile: File | Blob,
  exifFixedImage: HTMLImageElement,
  onStage?: (progress: StudioProgress) => void,
  signal?: AbortSignal
): Promise<CutoutData> {
  return runMattingHR(originalFile, exifFixedImage, onStage, {
    signal,
    force1024: true,
    skipCloud: true
  });
}

export async function runGeneralHD(
  originalFile: File | Blob,
  width: number,
  height: number,
  onStage?: (progress: StudioProgress) => void,
  exifFixedImage?: HTMLImageElement | null
): Promise<{ generalAlpha: Uint8Array; engineLabel: string; generalDebug: string }> {
  await yieldNextFrame();

  const inferenceMaxSide = getInferenceMaxSide();
  const uploadBlob = exifFixedImage
    ? (await resizeImageForInference(exifFixedImage, originalFile, inferenceMaxSide)).blob
    : originalFile.type && originalFile.type.startsWith('image/')
    ? originalFile
    : new Blob([originalFile], { type: 'image/png' });

  const cloudRes = await callBiRefNetSpace(
    uploadBlob,
    GENERAL_HD_WEIGHTS,
    'General HD (Cloud)',
    onStage
  );

  onStage?.({
    stage: 'rendering',
    label: 'Combining Matting-HR & General HD by region...',
    detail: 'Protecting hair gaps from being filled'
  });

  const cutoutImg = await loadBlobAsImage(cloudRes.blob);
  const generalAlpha = extractAlphaBytesFromCutoutRgba(
    extractImagePixels(cutoutImg, width, height),
    width * height
  );

  return {
    generalAlpha,
    engineLabel:
      cloudRes.weightUsed === 'BiRefNet_HR' ? 'General HD (Cloud)' : `${cloudRes.weightUsed} (Cloud)`,
    generalDebug: cloudRes.rawResponseJson
  };
}
