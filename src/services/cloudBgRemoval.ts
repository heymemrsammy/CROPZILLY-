import { Client } from '@gradio/client';
import type { CutoutData, CutoutDebugInfo, StudioProgress } from '../types';
import { computeHairRegionMask, countSoftAlphaPixels } from '../utils/maskProcessing';

const BIREFNET_SPACE = 'ZhengPeng7/BiRefNet_demo';
const MATTING_HR_WEIGHTS = ['BiRefNet_HR-matting', 'BiRefNet-matting', 'BiRefNet-portrait'];
const GENERAL_HD_WEIGHTS = ['BiRefNet_HR', 'BiRefNet', 'BiRefNet-V2-DIS5K'];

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

async function fetchUrlAsBlob(url: string): Promise<Blob> {
  const response = await fetch(url, { mode: 'cors' });
  if (!response.ok) throw new Error(`Failed to fetch cutout image (HTTP ${response.status}).`);
  return response.blob();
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

/** Check transparency at FULL native image resolution (never downscale!). */
function hasAnyTransparentPixel(img: HTMLImageElement): boolean {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return false;
  const canvas = document.createElement('canvas');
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
}

function extractImagePixels(img: HTMLImageElement, targetW: number, targetH: number): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return ctx.getImageData(0, 0, targetW, targetH).data;
}

/** Losslessly encode an alpha array as a grayscale RGBA PNG Blob (never JPEG, never resized). */
async function encodeAlphaAsLosslessPng(alpha: Uint8Array, width: number, height: number): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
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
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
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
  timeoutMs: number = 65000
): Promise<CloudCallResult> {
  onStage?.({
    stage: 'uploading',
    label: 'Uploading image...',
    detail: `Connecting to ${displayLabel}`
  });

  const client = await withTimeout(Client.connect(BIREFNET_SPACE), 22000, BIREFNET_SPACE);
  const api = await withTimeout(client.view_api(), 15000, `${BIREFNET_SPACE} API inspection`);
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

  const prediction = await withTimeout(client.predict(endpointName, payload), timeoutMs, displayLabel);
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

async function runLocalBiRefNet512Fallback(
  origRgba: Uint8ClampedArray,
  width: number,
  height: number,
  onStage?: (progress: StudioProgress) => void
): Promise<{ alpha: Uint8Array; deviceUsed: string; dtypeUsed: string }> {
  onStage?.({
    stage: 'extracting',
    label: 'Cloud unavailable — loading BiRefNet 512 fallback...',
    detail: 'camclo/birefnet-lite-512 (local 512×512)'
  });

  const transformers = await import('@huggingface/transformers');
  const { AutoModel } = transformers;
  let hasWebGpu = false;
  try {
    hasWebGpu =
      typeof navigator !== 'undefined' &&
      'gpu' in navigator &&
      Boolean(await (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu?.requestAdapter());
  } catch {
    hasWebGpu = false;
  }

  const deviceUsed = hasWebGpu ? 'webgpu' : 'wasm';
  const dtypeUsed = hasWebGpu ? 'fp16' : 'fp32';

  const model = await AutoModel.from_pretrained('camclo/birefnet-lite-512', {
    device: deviceUsed,
    dtype: dtypeUsed
  } as Record<string, unknown>);

  const size = 512;
  const plane = size * size;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const sCtx = srcCanvas.getContext('2d');
  if (!sCtx) throw new Error('Source canvas unavailable.');
  sCtx.putImageData(new ImageData(new Uint8ClampedArray(origRgba), width, height), 0, 0);
  ctx.drawImage(srcCanvas, 0, 0, size, size);

  const img512 = ctx.getImageData(0, 0, size, size).data;
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  const inputData = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    const p = i * 4;
    inputData[i] = (img512[p] / 255 - mean[0]) / std[0];
    inputData[plane + i] = (img512[p + 1] / 255 - mean[1]) / std[1];
    inputData[plane * 2 + i] = (img512[p + 2] / 255 - mean[2]) / std[2];
  }

  const tensor = new transformers.Tensor('float32', inputData, [1, 3, size, size]);
  const outputs = (await (model as (inputs: Record<string, unknown>) => Promise<Record<string, { data: ArrayLike<number> }>>)(
    { input_image: tensor }
  )) as Record<string, { data: ArrayLike<number> }>;

  const raw = outputs[Object.keys(outputs)[0]]?.data;
  if (!raw || raw.length < plane) throw new Error('BiRefNet 512 fallback returned empty output.');

  let needsSig = false;
  for (let i = 0; i < plane; i++) {
    const v = Number(raw[i]);
    if (v < -0.01 || v > 1.01) {
      needsSig = true;
      break;
    }
  }

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = size;
  maskCanvas.height = size;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) throw new Error('Mask canvas unavailable.');
  const maskImg = mCtx.createImageData(size, size);
  for (let i = 0; i < plane; i++) {
    const v = Number(raw[i]);
    const prob = needsSig ? 1 / (1 + Math.exp(-v)) : Math.max(0, Math.min(1, v));
    const b = Math.round(prob * 255);
    const p = i * 4;
    maskImg.data[p] = b;
    maskImg.data[p + 1] = b;
    maskImg.data[p + 2] = b;
    maskImg.data[p + 3] = 255;
  }
  mCtx.putImageData(maskImg, 0, 0);

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = width;
  fullCanvas.height = height;
  const fCtx = fullCanvas.getContext('2d');
  if (!fCtx) throw new Error('Upscale canvas unavailable.');
  fCtx.imageSmoothingEnabled = true;
  fCtx.imageSmoothingQuality = 'high';
  fCtx.drawImage(maskCanvas, 0, 0, width, height);
  const fullData = fCtx.getImageData(0, 0, width, height).data;

  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) alpha[i] = fullData[i * 4];
  return { alpha, deviceUsed, dtypeUsed };
}

export async function runMattingHR(
  originalFile: File | Blob,
  exifFixedImage: HTMLImageElement,
  onStage?: (progress: StudioProgress) => void
): Promise<CutoutData> {
  const width = exifFixedImage.naturalWidth || exifFixedImage.width;
  const height = exifFixedImage.naturalHeight || exifFixedImage.height;
  if (!width || !height) throw new Error('Invalid image dimensions.');

  const origRgba = extractImagePixels(exifFixedImage, width, height);
  const uploadBlob =
    originalFile.type && originalFile.type.startsWith('image/')
      ? originalFile
      : new Blob([originalFile], { type: 'image/png' });
  const fileName = originalFile instanceof File ? originalFile.name : '(Camera/Clipboard Blob)';

  const start = performance.now();
  const errors: string[] = [];

  try {
    const cloudRes = await callBiRefNetSpace(
      uploadBlob,
      MATTING_HR_WEIGHTS,
      'Matting-HR (Cloud)',
      onStage
    );

    onStage?.({
      stage: 'rendering',
      label: 'Reading raw model PNG...',
      detail: 'No post-processing applied'
    });

    const cutoutImg = await loadBlobAsImage(cloudRes.blob);
    const returnedW = cutoutImg.naturalWidth || cutoutImg.width;
    const returnedH = cutoutImg.naturalHeight || cutoutImg.height;
    const resizedToMatchInput = returnedW !== width || returnedH !== height;
    const dimensionMismatchWarning = resizedToMatchInput
      ? `Server returned ${returnedW}×${returnedH} but uploaded photo is ${width}×${height} (check EXIF rotation or Space resize).`
      : null;

    if (dimensionMismatchWarning) {
      console.warn('[BiRefNet Debug]', dimensionMismatchWarning);
    }

    // Preserve exact RGBA returned by BiRefNet_demo (contains its own FB_blur_fusion foreground decontamination!)
    const modelCutoutRgba = extractImagePixels(cutoutImg, width, height);
    const mattingAlpha = extractAlphaBytesFromCutoutRgba(modelCutoutRgba, width * height);
    const hairRegionMask = computeHairRegionMask(mattingAlpha, width, height);
    const counts = countSoftAlphaPixels(mattingAlpha, hairRegionMask, width, height);

    const debugInfo: CutoutDebugInfo = {
      space: BIREFNET_SPACE,
      endpoint: cloudRes.endpointName,
      weightsFile: cloudRes.weightUsed,
      resolutionRequested: cloudRes.resolutionRequested || '(empty → Space default)',
      resolutionEffective: cloudRes.resolutionEffective,
      usedFallback: false,
      fallbackReason: null,
      uploadedFile: {
        name: fileName,
        type: uploadBlob.type || 'unknown',
        sizeBytes: uploadBlob.size,
        width,
        height,
        sentUnmodifiedOriginal: true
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
      usedModelDecontaminatedRgb: true,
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
      inferenceTimeMs: Math.round(performance.now() - start),
      debugInfo
    };
  } catch (err) {
    const msg = formatErrorMessage(err);
    console.warn('[BiRefNet Debug] Matting-HR cloud failed, falling back to local BiRefNet 512:', err);
    errors.push(`Matting-HR cloud: ${msg}`);
  }

  try {
    const fallback = await runLocalBiRefNet512Fallback(origRgba, width, height, onStage);
    const hairRegionMask = computeHairRegionMask(fallback.alpha, width, height);
    const counts = countSoftAlphaPixels(fallback.alpha, hairRegionMask, width, height);
    const rawMaskPngBlob = await encodeAlphaAsLosslessPng(fallback.alpha, width, height);

    const debugInfo: CutoutDebugInfo = {
      space: 'camclo/birefnet-lite-512 (LOCAL FALLBACK)',
      endpoint: 'AutoModel.from_pretrained (browser)',
      weightsFile: `camclo/birefnet-lite-512 (${fallback.deviceUsed}, ${fallback.dtypeUsed})`,
      resolutionRequested: '512x512',
      resolutionEffective: '512x512 (upscaled to original photo size)',
      usedFallback: true,
      fallbackReason: errors.join(' | '),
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
        localModel: 'camclo/birefnet-lite-512',
        device: fallback.deviceUsed,
        dtype: fallback.dtypeUsed,
        rawOutputSize: '512x512'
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
      inferenceTimeMs: Math.round(performance.now() - start),
      debugInfo
    };
  } catch (fallbackErr) {
    errors.push(`BiRefNet 512 fallback: ${formatErrorMessage(fallbackErr)}`);
    throw new Error(`Background removal failed. ${errors.join(' | ')}`);
  }
}

export async function runGeneralHD(
  originalFile: File | Blob,
  width: number,
  height: number,
  onStage?: (progress: StudioProgress) => void
): Promise<{ generalAlpha: Uint8Array; engineLabel: string; generalDebug: string }> {
  const uploadBlob =
    originalFile.type && originalFile.type.startsWith('image/')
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
