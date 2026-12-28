export type HdModelTier = 'slim' | 'medium' | 'thick';
export type HdResolutionTarget = '2k' | '4k';

export interface HdModelMeta {
  tier: HdModelTier;
  label: string;
  modelId: string;
  shortDesc: string;
  patchSize: number;
  padding: number;
}

export const HD_MODELS: Record<HdModelTier, HdModelMeta> = {
  slim: {
    tier: 'slim',
    label: 'Fast',
    modelId: 'esrgan-slim',
    shortDesc: 'Quickest, low memory',
    patchSize: 96,
    padding: 4
  },
  medium: {
    tier: 'medium',
    label: 'High',
    modelId: 'esrgan-medium',
    shortDesc: 'Balanced detail',
    patchSize: 64,
    padding: 4
  },
  thick: {
    tier: 'thick',
    label: 'Ultra',
    modelId: 'esrgan-thick',
    shortDesc: 'Finest detail, slower',
    patchSize: 48,
    padding: 4
  }
};

export const HD_MODEL_ORDER: HdModelTier[] = ['slim', 'medium', 'thick'];

export function getTargetLongSide(target: HdResolutionTarget): number {
  return target === '4k' ? 4096 : 2048;
}

/**
 * Computes exact target dimensions whose long side equals 2048 (2K) or 4096 (4K)
 * while preserving the exact source crop aspect ratio.
 */
export function computeTargetDimensions(
  srcWidth: number,
  srcHeight: number,
  target: HdResolutionTarget
): { width: number; height: number; longSide: number } {
  const safeW = Math.max(1, Math.round(srcWidth));
  const safeH = Math.max(1, Math.round(srcHeight));
  const longSide = getTargetLongSide(target);

  if (safeW >= safeH) {
    const height = Math.max(1, Math.round((longSide * safeH) / safeW));
    return { width: longSide, height, longSide };
  }
  const width = Math.max(1, Math.round((longSide * safeW) / safeH));
  return { width, height: longSide, longSide };
}

/**
 * Returns the model fallback chain starting at the user's selected tier and
 * falling back toward lighter ESRGAN models if a heavier model fails or OOMs.
 */
export function getFallbackModelChain(selected: HdModelTier): HdModelTier[] {
  if (selected === 'thick') return ['thick', 'medium', 'slim'];
  if (selected === 'medium') return ['medium', 'slim'];
  return ['slim'];
}

/**
 * Computes a memory-safe pre-scale input size for the ESRGAN pass so that
 * running x2 (or x4) stays responsive and hits the target long side cleanly.
 */
export function computeEsrganInputSize(
  srcWidth: number,
  srcHeight: number,
  targetLongSide: number,
  scale: 2 | 4
): { width: number; height: number } {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const srcLong = Math.max(safeW, safeH);

  // Target input long side before neural scale factor, capped for browser safety
  const maxNeuralInput = scale === 4 ? 512 : 1024;
  const idealInput = Math.ceil(targetLongSide / scale);
  const chosenLong = Math.max(64, Math.min(maxNeuralInput, idealInput, Math.max(srcLong, Math.min(idealInput, 768))));

  if (safeW >= safeH) {
    return {
      width: Math.round(chosenLong),
      height: Math.max(1, Math.round((chosenLong * safeH) / safeW))
    };
  }
  return {
    width: Math.max(1, Math.round((chosenLong * safeW) / safeH)),
    height: Math.round(chosenLong)
  };
}

export function computeTileGrid(
  width: number,
  height: number,
  patchSize: number
): { cols: number; rows: number; total: number } {
  const p = Math.max(16, Math.round(patchSize));
  const cols = Math.max(1, Math.ceil(Math.max(1, width) / p));
  const rows = Math.max(1, Math.ceil(Math.max(1, height) / p));
  return { cols, rows, total: cols * rows };
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Computes a fast horizontal+vertical box-blur luminance array for local
 * HDR micro-contrast (tone mapping feel) without hurting RGB hue or alpha.
 */
function boxBlurLuma(luma: Float32Array, width: number, height: number, radius: number): Float32Array {
  const temp = new Float32Array(width * height);
  const out = new Float32Array(width * height);
  const r = Math.max(1, Math.round(radius));

  // Horizontal pass using running sum
  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    let sum = 0;
    let count = 0;
    const initEnd = Math.min(width - 1, r);
    for (let x = 0; x <= initEnd; x++) {
      sum += luma[rowOffset + x];
      count++;
    }
    for (let x = 0; x < width; x++) {
      temp[rowOffset + x] = sum / count;
      const addIdx = x + r + 1;
      const remIdx = x - r;
      if (addIdx < width) {
        sum += luma[rowOffset + addIdx];
        count++;
      }
      if (remIdx >= 0) {
        sum -= luma[rowOffset + remIdx];
        count--;
      }
    }
  }

  // Vertical pass using running sum
  for (let x = 0; x < width; x++) {
    let sum = 0;
    let count = 0;
    const initEnd = Math.min(height - 1, r);
    for (let y = 0; y <= initEnd; y++) {
      sum += temp[y * width + x];
      count++;
    }
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum / count;
      const addIdx = y + r + 1;
      const remIdx = y - r;
      if (addIdx < height) {
        sum += temp[addIdx * width + x];
        count++;
      }
      if (remIdx >= 0) {
        sum -= temp[remIdx * width + x];
        count--;
      }
    }
  }

  return out;
}

/**
 * Applies optional Auto Enhance (1%-99% luminance levels stretch + gentle
 * natural saturation lift) and HDR look (local luminance micro-contrast +
 * shadow/highlight balancing). Alpha channel is ALWAYS preserved untouched.
 */
export function applyAutoEnhanceAndHdrRgba(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  autoEnhance: boolean,
  hdrLook: number
): Uint8ClampedArray {
  const hdr = Math.max(0, Math.min(100, hdrLook));
  if (!autoEnhance && hdr === 0) {
    return new Uint8ClampedArray(src);
  }

  const n = width * height;
  const out = new Uint8ClampedArray(src);

  // Step 1: Auto Enhance (percentile-clipped auto-levels + gentle vibrance)
  if (autoEnhance && n > 0) {
    const hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      const l = clamp255(0.299 * out[p] + 0.587 * out[p + 1] + 0.114 * out[p + 2]);
      hist[l]++;
    }

    const lowTarget = Math.floor(n * 0.01);
    const highTarget = Math.floor(n * 0.99);
    let acc = 0;
    let minL = 0;
    let maxL = 255;
    for (let i = 0; i < 256; i++) {
      acc += hist[i];
      if (acc >= lowTarget) {
        minL = i;
        break;
      }
    }
    acc = 0;
    for (let i = 255; i >= 0; i--) {
      acc += hist[i];
      if (n - acc <= highTarget) {
        maxL = i;
        break;
      }
    }

    // Clamp stretch so well-exposed photos aren't over-driven
    const range = maxL - minL;
    const shouldStretch = range >= 24 && range < 238;
    const effMin = shouldStretch ? Math.min(48, minL) : 0;
    const effMax = shouldStretch ? Math.max(207, maxL) : 255;
    const invSpan = 255 / Math.max(1, effMax - effMin);

    for (let i = 0; i < n; i++) {
      const p = i * 4;
      let r = out[p];
      let g = out[p + 1];
      let b = out[p + 2];

      if (shouldStretch) {
        // Blend 75% toward stretched tone for natural studio look
        const sr = (r - effMin) * invSpan;
        const sg = (g - effMin) * invSpan;
        const sb = (b - effMin) * invSpan;
        r = r * 0.25 + sr * 0.75;
        g = g * 0.25 + sg * 0.75;
        b = b * 0.25 + sb * 0.75;
      }

      // Gentle vibrance boost (+10% on lower-saturation colors)
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const satBoost = 1.1;
      out[p] = clamp255(lum + (r - lum) * satBoost);
      out[p + 1] = clamp255(lum + (g - lum) * satBoost);
      out[p + 2] = clamp255(lum + (b - lum) * satBoost);
    }
  }

  // Step 2: HDR Look (shadow lift, highlight roll-off, local micro-contrast)
  if (hdr > 0 && n > 0) {
    const k = hdr / 100;
    const luma = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      luma[i] = 0.299 * out[p] + 0.587 * out[p + 1] + 0.114 * out[p + 2];
    }

    // Use a proportional blur radius (fast & scale-consistent between preview and 4K)
    const radius = Math.max(4, Math.min(28, Math.round(Math.min(width, height) * 0.018)));
    const blurred = boxBlurLuma(luma, width, height, radius);

    for (let i = 0; i < n; i++) {
      const p = i * 4;
      const origL = luma[i];
      const baseL = blurred[i];
      const detail = origL - baseL;

      // Shadow recovery & highlight compression
      const norm = origL / 255;
      const shadowLift = Math.pow(1 - norm, 2.2) * 26 * k;
      const highlightPull = Math.pow(norm, 2.4) * 18 * k;

      // Local micro-contrast punch
      const localBoost = detail * (0.95 * k);
      const newL = Math.max(0, Math.min(255, origL + shadowLift - highlightPull + localBoost));
      const deltaL = newL - origL;

      // Mild chroma enrichment proportional to HDR strength
      const chromaScale = 1 + 0.16 * k;
      const r = origL + (out[p] - origL) * chromaScale + deltaL;
      const g = origL + (out[p + 1] - origL) * chromaScale + deltaL;
      const b = origL + (out[p + 2] - origL) * chromaScale + deltaL;

      out[p] = clamp255(r);
      out[p + 1] = clamp255(g);
      out[p + 2] = clamp255(b);
      // out[p + 3] alpha intentionally untouched
    }
  }

  return out;
}
