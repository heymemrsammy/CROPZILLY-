/**
 * Pure, DOM-free alpha processing utilities for:
 * - Region-based mask combining (Matting-HR for hair/crown, General HD for face/body/clothes)
 *   without averaging masks and without ever filling hair gaps.
 * - Independent Hair Controls (Edge Cleanup, Edge Softness, Hair Gap Cleaner,
 *   Fine Strands booster, Color Spill Removal — colour only).
 * - Independent Body, Face & Clothes edge sliders.
 * - Non-destructive manual hair brush deltas (1px+, soft edge) stored separately.
 */

import type { BodyEdgeSettings, CropTransform, HairBrushMode, HairSettings } from '../types';

export const DEFAULT_HAIR_SETTINGS: HairSettings = {
  edgeCleanupPx: -3.0,
  edgeSoftnessPx: 0,
  gapCleaner: 0,
  fineStrands: 0,
  colorSpillRemoval: 0
};

export const DEFAULT_BODY_SETTINGS: BodyEdgeSettings = {
  cleanupPx: -3.0,
  softnessPx: 0,
  spillFix: false
};

export const DEFAULT_EDGE_CLEANUP_PX = DEFAULT_BODY_SETTINGS.cleanupPx;
export const DEFAULT_EDGE_SOFTNESS_PX = DEFAULT_BODY_SETTINGS.softnessPx;

/**
 * Count semi-transparent pixels strictly in [10, 245] both inside the hair
 * region and across the full image to diagnose smooth/thresholded masks.
 */
export function countSoftAlphaPixels(
  alphaBytes: Uint8Array | Uint8ClampedArray,
  hairRegionMask: Float32Array,
  width: number,
  height: number
): { hairSoftAlphaCount: number; hairRegionPixels: number; fullSoftAlphaCount: number } {
  const n = width * height;
  let hairSoftAlphaCount = 0;
  let hairRegionPixels = 0;
  let fullSoftAlphaCount = 0;

  for (let i = 0; i < n; i++) {
    const a = alphaBytes[i];
    const isSoft = a >= 10 && a <= 245;
    if (isSoft) fullSoftAlphaCount++;
    if (hairRegionMask[i] > 0.25) {
      hairRegionPixels++;
      if (isSoft) hairSoftAlphaCount++;
    }
  }

  return { hairSoftAlphaCount, hairRegionPixels, fullSoftAlphaCount };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const span = edge1 - edge0;
  if (Math.abs(span) < 1e-6) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / span));
  return t * t * (3 - 2 * t);
}

function morph1D(
  src: Float32Array,
  dst: Float32Array,
  offset: number,
  stride: number,
  length: number,
  radius: number,
  isDilate: boolean,
  dequeIdx: Int32Array
): void {
  let head = 0;
  let tail = 0;

  const valAt = (pos: number) => {
    const c = pos < 0 ? 0 : pos >= length ? length - 1 : pos;
    return src[offset + c * stride];
  };

  for (let i = 0; i < length + radius; i++) {
    const inIdx = i < length ? i : length - 1;
    const v = valAt(inIdx);

    while (tail > head) {
      const backVal = valAt(dequeIdx[tail - 1]);
      if (isDilate ? backVal <= v : backVal >= v) {
        tail--;
      } else {
        break;
      }
    }
    dequeIdx[tail++] = i;

    const outIdx = i - radius;
    if (outIdx >= 0) {
      const minAllowed = outIdx - radius;
      while (head < tail && dequeIdx[head] < minAllowed) head++;
      dst[offset + outIdx * stride] = valAt(dequeIdx[head]);
    }
  }
}

function morphInteger(
  src: Float32Array,
  width: number,
  height: number,
  radius: number,
  isDilate: boolean
): Float32Array {
  const r = Math.max(0, Math.round(radius));
  if (r === 0) return new Float32Array(src);

  const n = width * height;
  const tmp = new Float32Array(n);
  const out = new Float32Array(n);
  const dequeIdx = new Int32Array(Math.max(width, height) + r + 1);

  for (let y = 0; y < height; y++) {
    morph1D(src, tmp, y * width, 1, width, r, isDilate, dequeIdx);
  }
  for (let x = 0; x < width; x++) {
    morph1D(tmp, out, x, width, height, r, isDilate, dequeIdx);
  }
  return out;
}

export function shiftAlphaMask(
  mask: Float32Array,
  width: number,
  height: number,
  shiftPx: number
): Float32Array {
  const n = width * height;
  if (n === 0 || mask.length !== n || Math.abs(shiftPx) < 1e-4) {
    return new Float32Array(mask);
  }

  const isDilate = shiftPx > 0;
  const absShift = Math.abs(shiftPx);
  const rLow = Math.floor(absShift);
  const frac = absShift - rLow;

  const base = rLow === 0 ? new Float32Array(mask) : morphInteger(mask, width, height, rLow, isDilate);
  if (frac < 1e-4) return base;

  const high = morphInteger(mask, width, height, rLow + 1, isDilate);
  const out = new Float32Array(n);
  const invFrac = 1 - frac;
  for (let i = 0; i < n; i++) {
    out[i] = base[i] * invFrac + high[i] * frac;
  }
  return out;
}

export function featherAlphaGaussian(
  mask: Float32Array,
  width: number,
  height: number,
  sigmaPx: number
): Float32Array {
  const n = width * height;
  if (n === 0 || mask.length !== n || sigmaPx <= 0.01) {
    return new Float32Array(mask);
  }

  const sigma = Math.max(0.05, Math.min(4.0, sigmaPx));
  const radius = Math.min(10, Math.max(1, Math.ceil(sigma * 2.5)));
  const kSize = 2 * radius + 1;
  const kernel = new Float32Array(kSize);
  const twoSigmaSq = 2 * sigma * sigma;
  let kSum = 0;
  for (let k = -radius; k <= radius; k++) {
    const w = Math.exp(-(k * k) / twoSigmaSq);
    kernel[k + radius] = w;
    kSum += w;
  }
  for (let k = 0; k < kSize; k++) kernel[k] /= kSum;

  const tmp = new Float32Array(n);
  const out = new Float32Array(n);

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const cx = x + k;
        const sx = cx < 0 ? 0 : cx >= width ? width - 1 : cx;
        acc += mask[row + sx] * kernel[k + radius];
      }
      tmp[row + x] = acc;
    }
  }

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const cy = y + k;
        const sy = cy < 0 ? 0 : cy >= height ? height - 1 : cy;
        acc += tmp[sy * width + x] * kernel[k + radius];
      }
      out[row + x] = acc < 0 ? 0 : acc > 1 ? 1 : acc;
    }
  }

  return out;
}

export function computeSubjectBoundingBox(
  alphaBytes: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  minAlpha: number = 48
): { minX: number; minY: number; maxX: number; maxY: number; found: boolean } {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (alphaBytes[row + x] >= minAlpha) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { minX: 0, minY: 0, maxX: width - 1, maxY: height - 1, found: false };
  }

  return { minX, minY, maxX, maxY, found: true };
}

export function computeHairRegionMask(
  alphaBytes: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number
): Float32Array {
  const n = width * height;
  const out = new Float32Array(n);
  if (n === 0 || alphaBytes.length !== n) return out;

  const bbox = computeSubjectBoundingBox(alphaBytes, width, height, 32);
  if (!bbox.found) {
    const cutoff = height * 0.42;
    const fade = height * 0.56;
    for (let y = 0; y < height; y++) {
      const w = 1 - smoothstep(cutoff, fade, y);
      out.fill(w, y * width, (y + 1) * width);
    }
    return out;
  }

  const subjW = Math.max(1, bbox.maxX - bbox.minX + 1);
  const subjH = Math.max(1, bbox.maxY - bbox.minY + 1);
  const isFullBody = subjW / subjH < 0.55;

  const headH = isFullBody ? subjH * 0.24 : subjH * 0.62;
  const centerX = (bbox.minX + bbox.maxX) / 2;

  const crownEndY = bbox.minY + headH * 0.45;
  const sideHairEndY = bbox.minY + headH * 0.96;
  const faceBottomFadeY = bbox.minY + headH * 0.85;

  const faceHalfW = subjW * (isFullBody ? 0.14 : 0.21);
  const faceOuterW = subjW * (isFullBody ? 0.24 : 0.34);
  const faceTopY = bbox.minY + headH * 0.28;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    if (y <= crownEndY) {
      out.fill(1, row, row + width);
      continue;
    }
    if (y >= sideHairEndY) continue;

    const vertTopFade = 1 - smoothstep(crownEndY, faceBottomFadeY, y);
    const vertSideFade = 1 - smoothstep(crownEndY + headH * 0.18, sideHairEndY, y);
    const inFaceBand = smoothstep(faceTopY, faceTopY + headH * 0.16, y);

    for (let x = 0; x < width; x++) {
      const dx = Math.abs(x - centerX);
      const sideFactor = smoothstep(faceHalfW, faceOuterW, dx);
      const faceSuppression = inFaceBand * (1 - sideFactor);
      const w = Math.max(vertTopFade * (1 - faceSuppression), vertSideFade * sideFactor);
      out[row + x] = w < 0 ? 0 : w > 1 ? 1 : w;
    }
  }

  return out;
}

export function combineMasksByRegion(
  mattingAlpha: Uint8Array | Uint8ClampedArray,
  generalAlpha: Uint8Array | Uint8ClampedArray,
  hairRegionMask: Float32Array,
  width: number,
  height: number
): Uint8Array {
  const n = width * height;
  const out = new Uint8Array(n);
  if (n === 0 || mattingAlpha.length !== n || generalAlpha.length !== n || hairRegionMask.length !== n) {
    return out;
  }

  for (let i = 0; i < n; i++) {
    const m = mattingAlpha[i];
    const g = generalAlpha[i];
    const hw = hairRegionMask[i];

    if (hw >= 0.995) {
      out[i] = m;
    } else if (hw <= 0.005) {
      out[i] = g;
    } else if (m < g) {
      // NEVER fill hair gaps with General HD
      out[i] = m;
    } else {
      const blended = m * hw + g * (1 - hw);
      out[i] = blended < 0 ? 0 : blended > 255 ? 255 : Math.round(blended);
    }
  }

  return out;
}

export function applyHairGapCleaner(
  alphaFloat: Float32Array,
  hairRegionMask: Float32Array,
  strength: number
): Float32Array {
  const out = new Float32Array(alphaFloat);
  const s = Math.max(0, Math.min(100, strength)) / 100;
  if (s <= 0.001) return out;

  for (let i = 0; i < alphaFloat.length; i++) {
    const hw = hairRegionMask[i];
    if (hw <= 0.01) continue;
    const a = alphaFloat[i];
    if (a <= 0 || a >= 0.72) continue;

    const weakness = 1 - smoothstep(0.18, 0.72, a);
    const power = 1 + s * 2.8 * weakness * hw;
    const attenuation = Math.pow(a, power) * (1 - s * 0.55 * weakness * hw);
    out[i] = attenuation < 0 ? 0 : attenuation > a ? a : attenuation;
  }

  return out;
}

export function applyFineStrandsBoost(
  alphaFloat: Float32Array,
  hairRegionMask: Float32Array,
  width: number,
  height: number,
  strength: number
): Float32Array {
  const out = new Float32Array(alphaFloat);
  const s = Math.max(0, Math.min(100, strength)) / 100;
  if (s <= 0.001) return out;

  const n = width * height;
  const solidSeed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (hairRegionMask[i] > 0.15 && alphaFloat[i] >= 0.65) {
      solidSeed[i] = 1;
    }
  }

  const nearSolid = morphInteger(solidSeed, width, height, 4, true);

  for (let i = 0; i < n; i++) {
    const hw = hairRegionMask[i];
    if (hw <= 0.05 || nearSolid[i] < 0.5) continue;
    const a = alphaFloat[i];
    if (a < 0.04 || a >= 0.82) continue;

    const bandWeight = smoothstep(0.04, 0.18, a) * (1 - smoothstep(0.55, 0.82, a));
    const boost = s * 0.55 * bandWeight * hw;
    const next = a + (1 - a) * boost * (0.65 + 0.35 * a);
    out[i] = next > 1 ? 1 : next;
  }

  return out;
}

function propagateRegionRgb(
  origRgba: Uint8ClampedArray | Uint8Array,
  alphaBytes: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  matchesSeed: (alpha: number) => boolean,
  targetIndices: number[],
  maxPasses: number
) {
  const n = width * height;
  const known = new Uint8Array(n);
  const sumR = new Float32Array(n);
  const sumG = new Float32Array(n);
  const sumB = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    if (matchesSeed(alphaBytes[i])) {
      const p = i * 4;
      known[i] = 1;
      sumR[i] = origRgba[p];
      sumG[i] = origRgba[p + 1];
      sumB[i] = origRgba[p + 2];
    }
  }

  let frontier = targetIndices.slice();
  const nextIdx: number[] = [];
  const nextR: number[] = [];
  const nextG: number[] = [];
  const nextB: number[] = [];

  for (let pass = 0; pass < maxPasses && frontier.length > 0; pass++) {
    nextIdx.length = 0;
    nextR.length = 0;
    nextG.length = 0;
    nextB.length = 0;
    const remaining: number[] = [];

    for (let f = 0; f < frontier.length; f++) {
      const idx = frontier[f];
      const y = (idx / width) | 0;
      const x = idx - y * width;

      let wTotal = 0;
      let rTotal = 0;
      let gTotal = 0;
      let bTotal = 0;

      const yMin = y > 0 ? y - 1 : 0;
      const yMax = y + 1 < height ? y + 1 : height - 1;
      const xMin = x > 0 ? x - 1 : 0;
      const xMax = x + 1 < width ? x + 1 : width - 1;

      for (let ny = yMin; ny <= yMax; ny++) {
        const row = ny * width;
        const sameY = ny === y;
        for (let nx = xMin; nx <= xMax; nx++) {
          if (sameY && nx === x) continue;
          const nIdx = row + nx;
          if (!known[nIdx]) continue;
          const w = sameY || nx === x ? 2 : 1;
          wTotal += w;
          rTotal += sumR[nIdx] * w;
          gTotal += sumG[nIdx] * w;
          bTotal += sumB[nIdx] * w;
        }
      }

      if (wTotal > 0) {
        nextIdx.push(idx);
        nextR.push(rTotal / wTotal);
        nextG.push(gTotal / wTotal);
        nextB.push(bTotal / wTotal);
      } else {
        remaining.push(idx);
      }
    }

    if (nextIdx.length === 0) break;
    for (let k = 0; k < nextIdx.length; k++) {
      const idx = nextIdx[k];
      known[idx] = 1;
      sumR[idx] = nextR[k];
      sumG[idx] = nextG[k];
      sumB[idx] = nextB[k];
    }
    frontier = remaining;
  }

  return { known, r: sumR, g: sumG, b: sumB };
}

/**
 * Physics-based foreground edge colour decontamination (alpha unmixing):
 * C = alpha * F + (1 - alpha) * B  =>  F_unmix = (C - (1 - alpha) * B) / alpha
 * Blends analytical unmixing with propagated solid foreground RGB (especially
 * for faint wispy strands where small alpha amplifies JPEG noise).
 * Removes white/bright background rims WITHOUT desaturating dark hair toward
 * grey luma and WITHOUT modifying or shrinking the alpha channel.
 */
export function applyHairColorSpillRemoval(
  rgba: Uint8ClampedArray,
  alphaBytes: Uint8Array | Uint8ClampedArray,
  hairRegionMask: Float32Array,
  width: number,
  height: number,
  hairSpillStrength: number,
  bodySpillFix: boolean
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  const n = width * height;
  if (n === 0 || alphaBytes.length !== n) return out;

  const hairStrength = Math.max(0, Math.min(100, hairSpillStrength)) / 100;
  if (hairStrength <= 0.001 && !bodySpillFix) return out;

  const targetIndices: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = alphaBytes[i];
    if (a < 4 || a > 250) continue;
    const hw = hairRegionMask[i];
    if ((hw > 0.02 && hairStrength > 0.001) || (hw <= 0.98 && bodySpillFix && a >= 10 && a <= 245)) {
      targetIndices.push(i);
    }
  }

  if (targetIndices.length === 0) return out;

  const fg = propagateRegionRgb(rgba, alphaBytes, width, height, (a) => a >= 235, targetIndices, 14);
  const bg = propagateRegionRgb(rgba, alphaBytes, width, height, (a) => a <= 15, targetIndices, 14);

  for (let k = 0; k < targetIndices.length; k++) {
    const idx = targetIndices[k];
    const aByte = alphaBytes[idx];
    const a = aByte / 255;
    const hw = hairRegionMask[idx];
    const p = idx * 4;
    const cr = rgba[p];
    const cg = rgba[p + 1];
    const cb = rgba[p + 2];

    const bodyFactor = bodySpillFix && aByte >= 10 && aByte <= 245 ? 0.85 * (1 - hw) : 0;
    const hairFactor = hairStrength * hw;
    const totalStrength = Math.min(1, hairFactor + bodyFactor);
    if (totalStrength <= 0.001) continue;

    let decontamR = cr;
    let decontamG = cg;
    let decontamB = cb;
    let hasEstimate = false;

    if (bg.known[idx] && a >= 0.08) {
      // Exact linear colour unmixing using local background estimate
      const safeAlpha = Math.max(0.18, a);
      const ur = Math.max(0, Math.min(255, (cr - (1 - a) * bg.r[idx]) / safeAlpha));
      const ug = Math.max(0, Math.min(255, (cg - (1 - a) * bg.g[idx]) / safeAlpha));
      const ub = Math.max(0, Math.min(255, (cb - (1 - a) * bg.b[idx]) / safeAlpha));

      if (fg.known[idx]) {
        // On ultra-thin strands (low alpha), trust propagated solid foreground colour more
        // to avoid amplifying compression noise; on thicker edges, prefer exact unmixing.
        const unmixWeight = smoothstep(0.18, 0.65, a);
        decontamR = ur * unmixWeight + fg.r[idx] * (1 - unmixWeight);
        decontamG = ug * unmixWeight + fg.g[idx] * (1 - unmixWeight);
        decontamB = ub * unmixWeight + fg.b[idx] * (1 - unmixWeight);
      } else {
        decontamR = ur;
        decontamG = ug;
        decontamB = ub;
      }
      hasEstimate = true;
    } else if (fg.known[idx]) {
      decontamR = fg.r[idx];
      decontamG = fg.g[idx];
      decontamB = fg.b[idx];
      hasEstimate = true;
    }

    if (!hasEstimate) continue;

    // Fade smoothly toward 0 as alpha approaches solid 255
    const edgeMix = totalStrength * (1 - smoothstep(225, 250, aByte));
    const nr = cr * (1 - edgeMix) + decontamR * edgeMix;
    const ng = cg * (1 - edgeMix) + decontamG * edgeMix;
    const nb = cb * (1 - edgeMix) + decontamB * edgeMix;

    out[p] = nr < 0 ? 0 : nr > 255 ? 255 : Math.round(nr);
    out[p + 1] = ng < 0 ? 0 : ng > 255 ? 255 : Math.round(ng);
    out[p + 2] = nb < 0 ? 0 : nb > 255 ? 255 : Math.round(nb);
    // Alpha channel NEVER modified!
  }

  return out;
}

export function applyManualHairBrushDab(
  manualDelta: Int16Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radiusPx: number,
  hardnessPct: number,
  mode: HairBrushMode,
  flow: number = 0.75
): void {
  const r = Math.max(0.5, radiusPx);
  const rSq = r * r;
  const h = Math.max(0, Math.min(1, hardnessPct / 100));
  const innerR = r * h * 0.9;
  const falloffSpan = Math.max(1e-4, r - innerR);

  const minX = Math.max(0, Math.floor(cx - r));
  const maxX = Math.min(width - 1, Math.ceil(cx + r));
  const minY = Math.max(0, Math.floor(cy - r));
  const maxY = Math.min(height - 1, Math.ceil(cy + r));
  const effFlow = Math.max(0.05, Math.min(1, flow));

  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    const dySq = dy * dy;
    const row = y * width;

    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const dSq = dx * dx + dySq;
      if (dSq > rSq) continue;

      const dist = Math.sqrt(dSq);
      let weight: number;
      if (dist <= innerR) {
        weight = 1;
      } else {
        const t = Math.max(0, Math.min(1, (dist - innerR) / falloffSpan));
        weight = 1 - t * t * (3 - 2 * t);
      }

      const step = Math.round(weight * effFlow * 255);
      if (step <= 0) continue;

      const idx = row + x;
      if (mode === 'erase-gap') {
        manualDelta[idx] = Math.max(-255, manualDelta[idx] - step);
      } else {
        manualDelta[idx] = Math.min(255, manualDelta[idx] + step);
      }
    }
  }
}

export function buildStudioCutoutRgba(
  rgbSourceRgba: Uint8ClampedArray | Uint8Array,
  baseAlpha: Uint8Array | Uint8ClampedArray,
  hairRegionMask: Float32Array,
  manualDelta: Int16Array | null,
  width: number,
  height: number,
  hairSettings: HairSettings,
  bodySettings: BodyEdgeSettings
): { rgba: Uint8ClampedArray; refinedAlpha: Uint8Array } {
  const n = width * height;
  const hasAnyAlphaStep =
    Math.abs(bodySettings.cleanupPx) >= 0.05 ||
    bodySettings.softnessPx > 0.01 ||
    Math.abs(hairSettings.edgeCleanupPx) >= 0.05 ||
    hairSettings.edgeSoftnessPx > 0.01 ||
    hairSettings.gapCleaner > 0 ||
    hairSettings.fineStrands > 0;

  let refinedAlpha: Uint8Array;
  if (!hasAnyAlphaStep) {
    // Exact bit-for-bit passthrough when all post-processing controls are OFF
    refinedAlpha = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let byte = baseAlpha[i];
      if (manualDelta && manualDelta.length === n) byte += manualDelta[i];
      refinedAlpha[i] = byte < 0 ? 0 : byte > 255 ? 255 : byte;
    }
  } else {
    const origFloat = new Float32Array(n);
    for (let i = 0; i < n; i++) origFloat[i] = baseAlpha[i] / 255;

    let bodyFloat: Float32Array<ArrayBufferLike> = origFloat;
    if (Math.abs(bodySettings.cleanupPx) >= 0.05) {
      bodyFloat = shiftAlphaMask(bodyFloat as Float32Array, width, height, bodySettings.cleanupPx);
    }
    if (bodySettings.softnessPx > 0.01) {
      bodyFloat = featherAlphaGaussian(bodyFloat as Float32Array, width, height, bodySettings.softnessPx);
    }

    let hairFloat: Float32Array<ArrayBufferLike> = origFloat;
    if (Math.abs(hairSettings.edgeCleanupPx) >= 0.05) {
      hairFloat = shiftAlphaMask(hairFloat as Float32Array, width, height, hairSettings.edgeCleanupPx);
    }
    if (hairSettings.edgeSoftnessPx > 0.01) {
      hairFloat = featherAlphaGaussian(hairFloat as Float32Array, width, height, hairSettings.edgeSoftnessPx);
    }
    if (hairSettings.gapCleaner > 0) {
      hairFloat = applyHairGapCleaner(hairFloat as Float32Array, hairRegionMask, hairSettings.gapCleaner);
    }
    if (hairSettings.fineStrands > 0) {
      hairFloat = applyFineStrandsBoost(
        hairFloat as Float32Array,
        hairRegionMask,
        width,
        height,
        hairSettings.fineStrands
      );
    }

    refinedAlpha = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const hw = hairRegionMask[i];
      const alphaF = hairFloat[i] * hw + bodyFloat[i] * (1 - hw);
      let byte = Math.round(alphaF * 255);
      if (manualDelta && manualDelta.length === n) byte += manualDelta[i];
      refinedAlpha[i] = byte < 0 ? 0 : byte > 255 ? 255 : byte;
    }
  }

  const outRgba =
    hairSettings.colorSpillRemoval > 0 || bodySettings.spillFix
      ? applyHairColorSpillRemoval(
          new Uint8ClampedArray(rgbSourceRgba),
          refinedAlpha,
          hairRegionMask,
          width,
          height,
          hairSettings.colorSpillRemoval,
          bodySettings.spillFix
        )
      : new Uint8ClampedArray(rgbSourceRgba);

  for (let i = 0; i < n; i++) {
    outRgba[i * 4 + 3] = refinedAlpha[i];
  }

  return { rgba: outRgba, refinedAlpha };
}

export function computeSmartCropTransform(
  alphaBytes: Uint8Array | Uint8ClampedArray,
  imgWidth: number,
  imgHeight: number,
  targetWidth: number,
  targetHeight: number,
  isOriginalPreset: boolean
): CropTransform {
  if (isOriginalPreset || imgWidth <= 0 || imgHeight <= 0 || targetWidth <= 0 || targetHeight <= 0) {
    return { centerX: 0.5, centerY: 0.5, zoom: 1.0, rotation: 0 };
  }

  const bbox = computeSubjectBoundingBox(alphaBytes, imgWidth, imgHeight, 64);
  if (!bbox.found) {
    return { centerX: 0.5, centerY: 0.45, zoom: 1.0, rotation: 0 };
  }

  const targetAspect = targetWidth / targetHeight;
  const imgAspect = imgWidth / imgHeight;

  const baseCropW = imgAspect > targetAspect ? imgHeight * targetAspect : imgWidth;
  const baseCropH = imgAspect > targetAspect ? imgHeight : imgWidth / targetAspect;

  const subjW = Math.max(1, bbox.maxX - bbox.minX + 1);
  const subjH = Math.max(1, bbox.maxY - bbox.minY + 1);
  const subjCenterX = (bbox.minX + bbox.maxX) / 2;

  const isFullBody = subjW / subjH < 0.52;
  const desiredTopPad = subjH * (isFullBody ? 0.06 : 0.14);
  const desiredCropHeight = isFullBody ? subjH * 0.56 : subjH * 0.88;
  const zoom = Math.max(1.0, Math.min(2.6, baseCropH / Math.max(1, desiredCropHeight)));

  const cropH = baseCropH / zoom;
  const cropW = baseCropW / zoom;

  const desiredTopY = bbox.minY - desiredTopPad;
  let cy = desiredTopY + cropH / 2;
  let cx = subjCenterX;

  const halfW = cropW / 2;
  const halfH = cropH / 2;
  cx = Math.max(halfW, Math.min(imgWidth - halfW, cx));
  cy = Math.max(halfH, Math.min(imgHeight - halfH, cy));

  return { centerX: cx / imgWidth, centerY: cy / imgHeight, zoom, rotation: 0 };
}

export function computeCropSourceRect(
  imgWidth: number,
  imgHeight: number,
  targetWidth: number,
  targetHeight: number,
  crop: CropTransform
): { sx: number; sy: number; sw: number; sh: number; clampedCenterX: number; clampedCenterY: number } {
  const safeImgW = Math.max(1, imgWidth);
  const safeImgH = Math.max(1, imgHeight);
  const safeTargetW = Math.max(1, targetWidth);
  const safeTargetH = Math.max(1, targetHeight);

  const targetAspect = safeTargetW / safeTargetH;
  const imgAspect = safeImgW / safeImgH;

  const baseCropW = imgAspect > targetAspect ? safeImgH * targetAspect : safeImgW;
  const baseCropH = imgAspect > targetAspect ? safeImgH : safeImgW / targetAspect;

  const safeZoom = Math.max(1.0, Math.min(5.0, crop.zoom || 1.0));
  const sw = Math.max(1, Math.min(safeImgW, baseCropW / safeZoom));
  const sh = Math.max(1, Math.min(safeImgH, baseCropH / safeZoom));

  const halfW = sw / 2;
  const halfH = sh / 2;

  const rawCx = (Number.isFinite(crop.centerX) ? crop.centerX : 0.5) * safeImgW;
  const rawCy = (Number.isFinite(crop.centerY) ? crop.centerY : 0.5) * safeImgH;

  const cx = Math.max(halfW, Math.min(safeImgW - halfW, rawCx));
  const cy = Math.max(halfH, Math.min(safeImgH - halfH, rawCy));

  return {
    sx: cx - halfW,
    sy: cy - halfH,
    sw,
    sh,
    clampedCenterX: cx / safeImgW,
    clampedCenterY: cy / safeImgH
  };
}

export interface PrintSheetCell {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PrintSheetLayout {
  sheetWidth: number;
  sheetHeight: number;
  cols: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
  gapPx: number;
  cells: PrintSheetCell[];
}

export function computePrintSheetLayout(
  sheetSize: '4x6' | 'a4',
  copies: number,
  photoWidth: number,
  photoHeight: number
): PrintSheetLayout {
  const sheetWidth = sheetSize === '4x6' ? 1200 : 2480;
  const sheetHeight = sheetSize === '4x6' ? 1800 : 3508;
  const marginPx = sheetSize === '4x6' ? 48 : 96;
  const gapPx = sheetSize === '4x6' ? 24 : 36;

  const availW = sheetWidth - marginPx * 2;
  const availH = sheetHeight - marginPx * 2;
  const aspect = Math.max(0.2, photoWidth / Math.max(1, photoHeight));
  const targetCopies = Math.max(1, Math.floor(copies));

  let bestCols = 1;
  let bestRows = targetCopies;
  let bestCellW = 0;
  let bestCellH = 0;
  let bestArea = -1;

  for (let cols = 1; cols <= targetCopies; cols++) {
    const rows = Math.ceil(targetCopies / cols);
    const maxW = (availW - (cols - 1) * gapPx) / cols;
    const maxH = (availH - (rows - 1) * gapPx) / rows;
    if (maxW <= 10 || maxH <= 10) continue;

    let cellW = maxW;
    let cellH = cellW / aspect;
    if (cellH > maxH) {
      cellH = maxH;
      cellW = cellH * aspect;
    }

    const area = cellW * cellH;
    if (area > bestArea) {
      bestArea = area;
      bestCols = cols;
      bestRows = rows;
      bestCellW = cellW;
      bestCellH = cellH;
    }
  }

  if (photoWidth >= 150 && photoHeight >= 150 && bestCellW > photoWidth && bestCellH > photoHeight) {
    bestCellW = photoWidth;
    bestCellH = photoHeight;
  }

  const gridW = bestCols * bestCellW + (bestCols - 1) * gapPx;
  const gridH = bestRows * bestCellH + (bestRows - 1) * gapPx;
  const startX = (sheetWidth - gridW) / 2;
  const startY = (sheetHeight - gridH) / 2;

  const cells: PrintSheetCell[] = [];
  for (let i = 0; i < targetCopies; i++) {
    const r = Math.floor(i / bestCols);
    const c = i % bestCols;
    cells.push({
      x: Math.round(startX + c * (bestCellW + gapPx)),
      y: Math.round(startY + r * (bestCellH + gapPx)),
      width: Math.round(bestCellW),
      height: Math.round(bestCellH)
    });
  }

  return {
    sheetWidth,
    sheetHeight,
    cols: bestCols,
    rows: bestRows,
    cellWidth: Math.round(bestCellW),
    cellHeight: Math.round(bestCellH),
    gapPx,
    cells
  };
}
