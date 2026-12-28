/**
 * Pure, DOM-free photo adjustment, orientation/border/name-strip rendering math,
 * and photo quality checker (blur, darkness, low resolution).
 * Completely separate from AI model calls and mask processing.
 */

export interface PhotoAdjustSettings {
  brightness: number; // -50 to +50, default 0
  contrast: number; // -50 to +50, default 0
  warmth: number; // -50 to +50, default 0
  sharpness: number; // 0 to 100, default 0
}

export interface PhotoTransformSettings {
  rotateDeg: number; // 0, 90, 180, 270
  flipX: boolean;
  straightenDeg: number; // -15 to +15
}

export type BorderStyleType = 'none' | 'white' | 'black';

export interface BorderSettings {
  style: BorderStyleType;
  widthPx: number; // 0 to 24
}

export interface NameDateStripSettings {
  enabled: boolean;
  name: string;
  date: string;
}

export interface PhotoQualityReport {
  width: number;
  height: number;
  meanLuma: number; // 0..255
  laplacianVariance: number;
  isBlurry: boolean;
  isTooDark: boolean;
  isLowResolution: boolean;
  warnings: string[];
}

export const DEFAULT_PHOTO_ADJUST: PhotoAdjustSettings = {
  brightness: 0,
  contrast: 0,
  warmth: 0,
  sharpness: 0
};

export const DEFAULT_PHOTO_TRANSFORM: PhotoTransformSettings = {
  rotateDeg: 0,
  flipX: false,
  straightenDeg: 0
};

export const DEFAULT_BORDER_SETTINGS: BorderSettings = {
  style: 'none',
  widthPx: 6
};

export const DEFAULT_NAME_DATE_STRIP: NameDateStripSettings = {
  enabled: false,
  name: '',
  date: ''
};

export function hasActiveAdjustments(adj: PhotoAdjustSettings): boolean {
  return (
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.warmth !== 0 ||
    adj.sharpness > 0
  );
}

/** Compute strip height proportional to photo height (keeps readable proportions at any DPI). */
export function computeNameStripHeight(photoHeight: number, strip: NameDateStripSettings): number {
  if (!strip.enabled || (!strip.name.trim() && !strip.date.trim())) return 0;
  return Math.max(28, Math.round(photoHeight * 0.14));
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Apply brightness, contrast, warmth, and unsharp-mask sharpness directly to RGBA pixels.
 * Alpha channel is preserved untouched.
 */
export function applyPhotoAdjustmentsToRgba(
  srcRgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  adj: PhotoAdjustSettings
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(srcRgba);
  const n = width * height;
  if (n === 0 || !hasActiveAdjustments(adj)) return out;

  const brightShift = adj.brightness * 1.4; // approx -70..+70
  const contrastInput = adj.contrast * 2.0; // -100..+100
  const contrastFactor = (259 * (contrastInput + 255)) / (255 * (259 - contrastInput));
  const warmthShiftR = adj.warmth * 0.65;
  const warmthShiftB = -adj.warmth * 0.65;
  const warmthShiftG = adj.warmth * 0.12;

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    let r = out[p];
    let g = out[p + 1];
    let b = out[p + 2];

    if (adj.brightness !== 0) {
      r += brightShift;
      g += brightShift;
      b += brightShift;
    }
    if (adj.contrast !== 0) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      b = contrastFactor * (b - 128) + 128;
    }
    if (adj.warmth !== 0) {
      r += warmthShiftR;
      g += warmthShiftG;
      b += warmthShiftB;
    }

    out[p] = clampByte(r);
    out[p + 1] = clampByte(g);
    out[p + 2] = clampByte(b);
  }

  if (adj.sharpness > 0 && width >= 3 && height >= 3) {
    const amount = (Math.max(0, Math.min(100, adj.sharpness)) / 100) * 1.35;
    const base = new Uint8ClampedArray(out);
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const idx = row + x;
        const p = idx * 4;
        const pL = p - 4;
        const pR = p + 4;
        const pU = p - width * 4;
        const pD = p + width * 4;

        for (let c = 0; c < 3; c++) {
          const lap =
            base[p + c] * 4 -
            base[pL + c] -
            base[pR + c] -
            base[pU + c] -
            base[pD + c];
          out[p + c] = clampByte(base[p + c] + lap * amount * 0.25);
        }
      }
    }
  }

  return out;
}

/**
 * Analyze original uploaded photo for blur (Laplacian variance),
 * low brightness (mean luminance), and low resolution.
 */
export function analyzePhotoQuality(
  origRgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  targetWidth: number,
  targetHeight: number
): PhotoQualityReport {
  if (width <= 0 || height <= 0 || origRgba.length < width * height * 4) {
    return {
      width,
      height,
      meanLuma: 0,
      laplacianVariance: 0,
      isBlurry: false,
      isTooDark: false,
      isLowResolution: true,
      warnings: ['Could not read photo dimensions.']
    };
  }

  // Downsample stride to keep analysis fast even on 20MP phone photos
  const step = Math.max(1, Math.floor(Math.max(width, height) / 256));
  const sw = Math.max(3, Math.floor(width / step));
  const sh = Math.max(3, Math.floor(height / step));
  const luma = new Float32Array(sw * sh);

  let sumLuma = 0;
  let centerCount = 0;
  const cx0 = Math.floor(sw * 0.2);
  const cx1 = Math.ceil(sw * 0.8);
  const cy0 = Math.floor(sh * 0.15);
  const cy1 = Math.ceil(sh * 0.85);

  for (let y = 0; y < sh; y++) {
    const sy = Math.min(height - 1, y * step);
    const rowOffset = sy * width;
    for (let x = 0; x < sw; x++) {
      const sx = Math.min(width - 1, x * step);
      const p = (rowOffset + sx) * 4;
      const lum = 0.299 * origRgba[p] + 0.587 * origRgba[p + 1] + 0.114 * origRgba[p + 2];
      luma[y * sw + x] = lum;
      if (x >= cx0 && x < cx1 && y >= cy0 && y < cy1) {
        sumLuma += lum;
        centerCount++;
      }
    }
  }

  const meanLuma = centerCount > 0 ? sumLuma / centerCount : 128;

  // Compute Laplacian variance on inner region for blur estimation
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  for (let y = 1; y < sh - 1; y++) {
    const row = y * sw;
    for (let x = 1; x < sw - 1; x++) {
      const i = row + x;
      const lap = luma[i] * 4 - luma[i - 1] - luma[i + 1] - luma[i - sw] - luma[i + sw];
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;
    }
  }
  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const laplacianVariance = lapCount > 0 ? Math.max(0, lapSqSum / lapCount - lapMean * lapMean) : 0;

  const isLowResolution = width < 400 || height < 400 || width < targetWidth * 0.85 || height < targetHeight * 0.85;
  const isTooDark = meanLuma < 72;
  const isBlurry = laplacianVariance < 42;

  const warnings: string[] = [];
  if (isLowResolution) {
    warnings.push(`Low resolution (${width}×${height} px). Use a sharper photo at least ${Math.max(400, targetWidth)}×${Math.max(400, targetHeight)} px for crisp 300 DPI prints.`);
  }
  if (isTooDark) {
    warnings.push(`Photo looks too dark (avg brightness ${Math.round(meanLuma)}/255). Retake facing window light or raise Brightness slightly.`);
  }
  if (isBlurry) {
    warnings.push(`Photo may be blurry (sharpness score ${Math.round(laplacianVariance)}). Hold the camera steady or check focus.`);
  }

  return {
    width,
    height,
    meanLuma: Math.round(meanLuma),
    laplacianVariance: Math.round(laplacianVariance),
    isBlurry,
    isTooDark,
    isLowResolution,
    warnings
  };
}
