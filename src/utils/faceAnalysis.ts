import type { CropTransform } from '../types';
import type { CountryGuideLines } from './countryPages';
import type { PhotoQualityReport } from './photoEffects';

export interface SoftLightSettings {
  enabled: boolean;
  /** Strength from 0 to 100. Defaults to 30. */
  strength: number;
}

export const DEFAULT_SOFT_LIGHT: SoftLightSettings = {
  enabled: false,
  strength: 30
};

export interface NormalizedLandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

export interface FaceBlendshapeItem {
  categoryName: string;
  score: number;
}

export interface DetectedFaceData {
  landmarks: NormalizedLandmarkPoint[];
  blendshapes?: FaceBlendshapeItem[];
}

export type FaceModelStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

export interface FaceMetrics {
  /** Normalized image coordinates (0..1) */
  leftEye: { x: number; y: number };
  rightEye: { x: number; y: number };
  eyeCenterX: number;
  eyeCenterY: number;
  /** Horizontal eye-to-eye distance as a fraction of image width */
  eyeSpanX: number;
  /** Positive = right eye lower than left eye in image coords */
  eyeTiltDeg: number;
  /** Estimated top of head (hair crown above forehead landmark) in normalized Y */
  headTopY: number;
  /** Chin landmark Y in normalized Y */
  chinY: number;
  /** Estimated head height (chinY - headTopY) as fraction of image height */
  headHeightFrac: number;
  /** Face center X in normalized coords */
  faceCenterX: number;
  /** Face center Y in normalized coords */
  faceCenterY: number;
  /** Horizontal turn ratio: 0 = straight ahead, >0.18 = noticeable turn */
  yawRatio: number;
  /** Vertical pitch proxy: 0 = level, >0.20 = tilted up/down */
  pitchRatio: number;
  /** 0 = closed, 1 = wide open */
  leftEyeOpenness: number;
  rightEyeOpenness: number;
  /** 0 = closed/neutral, 1 = wide open */
  mouthOpenness: number;
  /** Subtle smile score (0..1) from blendshapes when available */
  smileScore: number;
  /** Bounding box in normalized coords */
  box: { minX: number; maxX: number; minY: number; maxY: number };
}

export interface LightingAnalysis {
  /** Mean luminance (0..255) over the center face region */
  faceMeanLuma: number;
  /** Absolute difference in mean luminance between left and right cheek regions */
  sideShadowDiff: number;
  /** Left minus right cheek luminance (>0 means left side brighter, right side darker) */
  sideBias: number;
  /** Average RGB over the face region */
  faceMeanRgb: [number, number, number];
  /** Background border luminance standard deviation (lower = more even) */
  bgStdDev: number;
  /** Background border mean luminance (0..255) */
  bgMeanLuma: number;
}

export type CheckSeverity = 'pass' | 'warning' | 'fail';

export type CheckFixKind = 'auto_crop' | 'auto_light' | 'retake' | 'confirm' | 'none';

export interface PhotoCheckItem {
  id:
    | 'one_face'
    | 'head_size'
    | 'eye_line'
    | 'tilt'
    | 'facing_forward'
    | 'eyes_open'
    | 'mouth'
    | 'blur'
    | 'light'
    | 'background_evenness'
    | 'resolution'
    | 'ears';
  label: string;
  severity: CheckSeverity;
  detail: string;
  fix: string;
  fixKind: CheckFixKind;
}

export interface FullPhotoReport {
  score: number;
  summaryTitle: string;
  summaryNote: string;
  items: PhotoCheckItem[];
  passCount: number;
  warningCount: number;
  failCount: number;
  canAutoFixCrop: boolean;
  canAutoFixLight: boolean;
  needsRetake: boolean;
  faceDetected: boolean;
  faceCount: number;
  modelStatus: FaceModelStatus;
  modelNote?: string;
  earsRequired: boolean;
  earsConfirmed: boolean;
}

export type CameraCoachTipId =
  | 'no_face'
  | 'multiple_faces'
  | 'move_closer'
  | 'move_back'
  | 'look_straight'
  | 'hold_level'
  | 'too_dark'
  | 'too_bright'
  | 'side_shadow'
  | 'ready';

export interface CameraCoachTip {
  id: CameraCoachTipId;
  message: string;
  tone: 'ok' | 'warn' | 'bad';
}

export interface CameraCoachResult {
  primaryTip: CameraCoachTip;
  secondaryTips: CameraCoachTip[];
  readyToCapture: boolean;
}

export const DEFAULT_GUIDE_LINES: CountryGuideLines = {
  headTopPct: 10,
  eyeLinePct: 40,
  chinPct: 68,
  ovalWidthPct: 44,
  ovalHeightPct: 58,
  ovalTopOffsetPct: 10,
  note: 'Keep your eyes near the dashed line and your face centered inside the oval.'
};

/**
 * Key MediaPipe Face Landmarker indices (468/478-point mesh)
 */
const LM = {
  foreheadTop: 10,
  chinBottom: 152,
  noseTip: 1,
  leftCheekOuter: 234,
  rightCheekOuter: 454,
  leftEyeOuter: 33,
  leftEyeInner: 133,
  leftEyeUpper: 159,
  leftEyeLower: 145,
  rightEyeInner: 362,
  rightEyeOuter: 263,
  rightEyeUpper: 386,
  rightEyeLower: 374,
  upperLipInner: 13,
  lowerLipInner: 14,
  mouthLeft: 61,
  mouthRight: 291
};

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function getBlendshapeScore(
  blendshapes: FaceBlendshapeItem[] | undefined,
  name: string
): number | null {
  if (!blendshapes || blendshapes.length === 0) return null;
  const hit = blendshapes.find((b) => b.categoryName === name);
  return hit ? hit.score : null;
}

function distPx(
  a: NormalizedLandmarkPoint,
  b: NormalizedLandmarkPoint,
  imgW: number,
  imgH: number
): number {
  const dx = (a.x - b.x) * imgW;
  const dy = (a.y - b.y) * imgH;
  return Math.hypot(dx, dy);
}

/**
 * Returns true for presets where editing (including Soft Light Fix) should be OFF by default
 * and show a rejection warning.
 */
export function isSensitivePhotoPreset(opts: {
  effectiveEditingOffDefault?: boolean;
  countryPageId?: string | null;
  presetId?: string | null;
}): boolean {
  if (opts.effectiveEditingOffDefault) return true;
  const id = (opts.presetId || '').toLowerCase();
  const cId = (opts.countryPageId || '').toLowerCase();
  if (!id && !cId) return false;
  if (
    /visa|passport|ds160|dv_lottery|evisa|nusuk|iqama|embassy|dgip|fpsc|css|ppsc|nts|ibps|ssc|upsc|neet|jee|sat|act|study/.test(
      id
    )
  ) {
    return true;
  }
  if (
    cId === 'us-visa' ||
    cId === 'uk-visa' ||
    cId === 'saudi-evisa' ||
    cId === 'saudi-iqama'
  ) {
    return !/student|linkedin|cv|college|id/.test(id);
  }
  return false;
}

/**
 * Returns true when the preset commonly asks for both ears to be visible
 * (user confirms manually via checkbox; model cannot verify reliably behind hair/hijab).
 */
export function earsRequiredForPreset(opts: {
  effectiveEditingOffDefault?: boolean;
  countryPageId?: string | null;
  presetId?: string | null;
}): boolean {
  return isSensitivePhotoPreset(opts);
}

/**
 * Extract geometric and expression metrics from a detected MediaPipe face.
 */
export function computeFaceMetrics(
  face: DetectedFaceData,
  imgW: number,
  imgH: number
): FaceMetrics | null {
  const lm = face.landmarks;
  if (!lm || lm.length < 400 || imgW <= 0 || imgH <= 0) return null;

  const lEyeOuter = lm[LM.leftEyeOuter];
  const lEyeInner = lm[LM.leftEyeInner];
  const rEyeInner = lm[LM.rightEyeInner];
  const rEyeOuter = lm[LM.rightEyeOuter];
  const forehead = lm[LM.foreheadTop];
  const chin = lm[LM.chinBottom];
  const nose = lm[LM.noseTip];
  const leftCheek = lm[LM.leftCheekOuter];
  const rightCheek = lm[LM.rightCheekOuter];

  if (
    !lEyeOuter ||
    !lEyeInner ||
    !rEyeInner ||
    !rEyeOuter ||
    !forehead ||
    !chin ||
    !nose ||
    !leftCheek ||
    !rightCheek
  ) {
    return null;
  }

  const leftEye = {
    x: (lEyeOuter.x + lEyeInner.x) / 2,
    y: (lEyeOuter.y + lEyeInner.y) / 2
  };
  const rightEye = {
    x: (rEyeOuter.x + rEyeInner.x) / 2,
    y: (rEyeOuter.y + rEyeInner.y) / 2
  };

  // Ensure left/right ordering matches viewer X regardless of mirror
  const viewerLeft = leftEye.x <= rightEye.x ? leftEye : rightEye;
  const viewerRight = leftEye.x <= rightEye.x ? rightEye : leftEye;

  const eyeCenterX = (viewerLeft.x + viewerRight.x) / 2;
  const eyeCenterY = (viewerLeft.y + viewerRight.y) / 2;
  const eyeDxPx = (viewerRight.x - viewerLeft.x) * imgW;
  const eyeDyPx = (viewerRight.y - viewerLeft.y) * imgH;
  const eyeTiltDeg = (Math.atan2(eyeDyPx, Math.max(1e-4, eyeDxPx)) * 180) / Math.PI;
  const eyeSpanX = Math.abs(viewerRight.x - viewerLeft.x);

  // MediaPipe forehead landmark (#10) sits near the hairline; add ~16% of face span for crown height.
  const rawFaceSpanY = Math.max(0.05, chin.y - forehead.y);
  const headTopY = clamp(forehead.y - rawFaceSpanY * 0.22, 0, 0.95);
  const chinY = clamp(chin.y, headTopY + 0.05, 1);
  const headHeightFrac = clamp(chinY - headTopY, 0.05, 1);

  const cheekLeftX = Math.min(leftCheek.x, rightCheek.x);
  const cheekRightX = Math.max(leftCheek.x, rightCheek.x);
  const faceWidth = Math.max(0.02, cheekRightX - cheekLeftX);
  const faceCenterX = (cheekLeftX + cheekRightX) / 2;
  const faceCenterY = (headTopY + chinY) / 2;

  // Yaw proxy: nose tip offset from cheek midpoint divided by half face width
  const yawRatio = (nose.x - faceCenterX) / (faceWidth * 0.5);

  // Pitch proxy: expected nose Y sits ~56% down from eye line to chin
  const eyeToChin = Math.max(0.02, chinY - eyeCenterY);
  const noseRel = (nose.y - eyeCenterY) / eyeToChin;
  const pitchRatio = noseRel - 0.54;

  // Blendshape eye openness (preferred) with EAR geometric fallback
  const blinkL = getBlendshapeScore(face.blendshapes, 'eyeBlinkLeft');
  const blinkR = getBlendshapeScore(face.blendshapes, 'eyeBlinkRight');

  const earLeft =
    distPx(lm[LM.leftEyeUpper], lm[LM.leftEyeLower], imgW, imgH) /
    Math.max(1, distPx(lEyeOuter, lEyeInner, imgW, imgH));
  const earRight =
    distPx(lm[LM.rightEyeUpper], lm[LM.rightEyeLower], imgW, imgH) /
    Math.max(1, distPx(rEyeOuter, rEyeInner, imgW, imgH));

  const leftEyeOpenness =
    blinkL !== null ? clamp(1 - blinkL, 0, 1) : clamp((earLeft - 0.1) / 0.22, 0, 1);
  const rightEyeOpenness =
    blinkR !== null ? clamp(1 - blinkR, 0, 1) : clamp((earRight - 0.1) / 0.22, 0, 1);

  // Blendshape mouth openness (jawOpen) with MAR geometric fallback
  const jawOpen = getBlendshapeScore(face.blendshapes, 'jawOpen');
  const mar =
    distPx(lm[LM.upperLipInner], lm[LM.lowerLipInner], imgW, imgH) /
    Math.max(1, distPx(lm[LM.mouthLeft], lm[LM.mouthRight], imgW, imgH));
  const mouthOpenness = jawOpen !== null ? clamp(jawOpen, 0, 1) : clamp(mar * 2.1, 0, 1);

  const smileL = getBlendshapeScore(face.blendshapes, 'mouthSmileLeft') ?? 0;
  const smileR = getBlendshapeScore(face.blendshapes, 'mouthSmileRight') ?? 0;
  const smileScore = clamp((smileL + smileR) / 2, 0, 1);

  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;
  for (let i = 0; i < lm.length; i++) {
    const p = lm[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  return {
    leftEye: viewerLeft,
    rightEye: viewerRight,
    eyeCenterX,
    eyeCenterY,
    eyeSpanX,
    eyeTiltDeg,
    headTopY,
    chinY,
    headHeightFrac,
    faceCenterX,
    faceCenterY,
    yawRatio,
    pitchRatio,
    leftEyeOpenness,
    rightEyeOpenness,
    mouthOpenness,
    smileScore,
    box: {
      minX: clamp(minX, 0, 1),
      maxX: clamp(maxX, 0, 1),
      minY: clamp(headTopY, 0, 1),
      maxY: clamp(maxY, 0, 1)
    }
  };
}

/**
 * Compute uniform (aspect-preserving, NEVER stretched) crop transform + straighten angle
 * to level the eyes, center the face, and align head size & eye line with the preset guide.
 */
export function computeAutoCenterTransform(
  metrics: FaceMetrics,
  imgW: number,
  imgH: number,
  targetW: number,
  targetH: number,
  guide?: CountryGuideLines | null
): { crop: CropTransform; straightenDeg: number } {
  const g = guide ?? DEFAULT_GUIDE_LINES;
  const safeImgW = Math.max(1, imgW);
  const safeImgH = Math.max(1, imgH);
  const safeTargetW = Math.max(1, targetW);
  const safeTargetH = Math.max(1, targetH);

  // Level eyes within the studio straighten range (-15 to +15 deg)
  const straightenDeg = clamp(Math.round(-metrics.eyeTiltDeg * 2) / 2, -15, 15);

  const imgAspect = safeImgW / safeImgH;
  const targetAspect = safeTargetW / safeTargetH;

  // At zoom=1.0, base visible height in source pixels (matches computeCropSourceRect)
  let baseSw: number;
  let baseSh: number;
  if (imgAspect > targetAspect) {
    baseSh = safeImgH;
    baseSw = safeImgH * targetAspect;
  } else {
    baseSw = safeImgW;
    baseSh = safeImgW / targetAspect;
  }

  // Target head height in output frame from preset guide (chinPct - headTopPct)
  const desiredHeadFrac = clamp((g.chinPct - g.headTopPct) / 100, 0.35, 0.78);
  const desiredEyeFracFromTop = clamp(g.eyeLinePct / 100, 0.25, 0.62);

  const headHeightSrcPx = metrics.headHeightFrac * safeImgH;
  const desiredSh = headHeightSrcPx / desiredHeadFrac;
  const rawZoom = baseSh / Math.max(1, desiredSh);
  const zoom = clamp(Math.round(rawZoom * 100) / 100, 1.0, 3.0);

  // Actual crop window dimensions in source pixels (uniform scale — never stretches)
  const sw = baseSw / zoom;
  const sh = baseSh / zoom;

  const halfW = sw / (2 * safeImgW);
  const halfH = sh / (2 * safeImgH);

  // Place eye line at desiredEyeFracFromTop inside crop window
  const targetCenterY = metrics.eyeCenterY + (0.5 - desiredEyeFracFromTop) * (sh / safeImgH);
  const targetCenterX = metrics.eyeCenterX;

  const centerX = clamp(targetCenterX, halfW, Math.max(halfW, 1 - halfW));
  const centerY = clamp(targetCenterY, halfH, Math.max(halfH, 1 - halfH));

  return {
    crop: {
      centerX: Number(centerX.toFixed(4)),
      centerY: Number(centerY.toFixed(4)),
      zoom,
      rotation: 0
    },
    straightenDeg
  };
}

function rgbLuma(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Sample face region exposure, left-vs-right side shadow gradient,
 * and border background evenness.
 */
export function analyzeFaceLightingAndBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  faceMetrics: FaceMetrics | null
): LightingAnalysis {
  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) {
    return {
      faceMeanLuma: 128,
      sideShadowDiff: 0,
      sideBias: 0,
      faceMeanRgb: [128, 128, 128],
      bgStdDev: 0,
      bgMeanLuma: 220
    };
  }

  const box = faceMetrics
    ? faceMetrics.box
    : { minX: 0.3, maxX: 0.7, minY: 0.2, maxY: 0.65 };

  const x0 = clamp(Math.floor(box.minX * width), 0, width - 1);
  const x1 = clamp(Math.ceil(box.maxX * width), x0 + 1, width);
  const y0 = clamp(Math.floor(box.minY * height), 0, height - 1);
  const y1 = clamp(Math.ceil(box.maxY * height), y0 + 1, height);
  const midX = (x0 + x1) / 2;
  const stepX = Math.max(1, Math.floor((x1 - x0) / 48));
  const stepY = Math.max(1, Math.floor((y1 - y0) / 48));

  let faceCount = 0;
  let faceLumaSum = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;

  let leftCount = 0;
  let leftSum = 0;
  let rightCount = 0;
  let rightSum = 0;

  // Focus side-shadow comparison on the cheek band (middle ~35%-75% of face box)
  const cheekY0 = y0 + (y1 - y0) * 0.35;
  const cheekY1 = y0 + (y1 - y0) * 0.75;

  for (let y = y0; y < y1; y += stepY) {
    for (let x = x0; x < x1; x += stepX) {
      const idx = (y * width + x) * 4;
      const a = rgba[idx + 3];
      if (a < 180) continue;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const l = rgbLuma(r, g, b);
      faceLumaSum += l;
      sumR += r;
      sumG += g;
      sumB += b;
      faceCount++;

      if (y >= cheekY0 && y <= cheekY1) {
        const relX = (x - x0) / Math.max(1, x1 - x0);
        // Ignore outer hair/border margins and exact nose bridge
        if (relX >= 0.14 && relX <= 0.44 && x < midX) {
          leftSum += l;
          leftCount++;
        } else if (relX >= 0.56 && relX <= 0.86 && x > midX) {
          rightSum += l;
          rightCount++;
        }
      }
    }
  }

  const faceMeanLuma = faceCount > 0 ? faceLumaSum / faceCount : 128;
  const faceMeanRgb: [number, number, number] =
    faceCount > 0 ? [sumR / faceCount, sumG / faceCount, sumB / faceCount] : [128, 128, 128];
  const leftMean = leftCount > 0 ? leftSum / leftCount : faceMeanLuma;
  const rightMean = rightCount > 0 ? rightSum / rightCount : faceMeanLuma;
  const sideBias = leftMean - rightMean;
  const sideShadowDiff = Math.abs(sideBias);

  // Sample background evenness along the left/right/top outer border strips
  const bgSamples: number[] = [];
  const bgStep = Math.max(1, Math.floor(Math.min(width, height) / 40));
  const marginX = Math.max(2, Math.floor(width * 0.12));
  const marginY = Math.max(2, Math.floor(height * 0.1));

  for (let y = 0; y < height; y += bgStep) {
    for (let x = 0; x < width; x += bgStep) {
      const inTop = y < marginY;
      const inSide = y < Math.floor(height * 0.65) && (x < marginX || x >= width - marginX);
      if (!inTop && !inSide) continue;
      const idx = (y * width + x) * 4;
      if (rgba[idx + 3] < 200) continue;
      bgSamples.push(rgbLuma(rgba[idx], rgba[idx + 1], rgba[idx + 2]));
    }
  }

  let bgMeanLuma = 220;
  let bgStdDev = 0;
  if (bgSamples.length > 0) {
    let sum = 0;
    for (let i = 0; i < bgSamples.length; i++) sum += bgSamples[i];
    bgMeanLuma = sum / bgSamples.length;
    let sq = 0;
    for (let i = 0; i < bgSamples.length; i++) {
      const d = bgSamples[i] - bgMeanLuma;
      sq += d * d;
    }
    bgStdDev = Math.sqrt(sq / bgSamples.length);
  }

  return {
    faceMeanLuma,
    sideShadowDiff,
    sideBias,
    faceMeanRgb,
    bgStdDev,
    bgMeanLuma
  };
}

/**
 * B) Soft Light Fix (RGBA pixel transform only):
 * - Gently reduces one-side face shadows using smooth horizontal gradient lift
 * - Mildly balances overall exposure toward natural mid-tone brightness
 * - Subtle neutral white balance correction (capped so skin tone stays natural)
 * - ZERO whitening, ZERO smoothing, ZERO reshaping; preserves alpha channel.
 */
export function applySoftLightFixToRgba(
  srcRgba: Uint8ClampedArray,
  width: number,
  height: number,
  settings: SoftLightSettings,
  faceMetrics: FaceMetrics | null
): Uint8ClampedArray {
  if (!settings.enabled || settings.strength <= 0 || width <= 0 || height <= 0) {
    return srcRgba;
  }

  const amount = clamp(settings.strength, 0, 100) / 100;
  const lighting = analyzeFaceLightingAndBackground(srcRgba, width, height, faceMetrics);

  // 1) Gentle exposure adjustment toward natural portrait luma (~146), capped tightly
  const targetLuma = 146;
  const rawExposureDelta = (targetLuma - lighting.faceMeanLuma) * 0.35 * amount;
  const exposureGain = clamp(1 + rawExposureDelta / 220, 0.9, 1.18);

  // 2) Subtle white balance correction using conservative border+face neutral reference
  const meanR = lighting.faceMeanRgb[0];
  const meanG = lighting.faceMeanRgb[1];
  const meanB = lighting.faceMeanRgb[2];
  const meanAvg = (meanR + meanG + meanB) / 3 || 1;
  // Pull only slightly (max ±4%) toward neutral so natural warm skin tones stay intact
  const wbStrength = 0.22 * amount;
  const rGain = clamp(1 + ((meanAvg / Math.max(20, meanR)) - 1) * wbStrength, 0.96, 1.04);
  const gGain = clamp(1 + ((meanAvg / Math.max(20, meanG)) - 1) * wbStrength * 0.8, 0.97, 1.03);
  const bGain = clamp(1 + ((meanAvg / Math.max(20, meanB)) - 1) * wbStrength, 0.96, 1.04);

  // 3) One-side shadow lift: apply smooth ramp boosting ONLY the darker side
  // sideBias > 0 means left side is brighter → right side is in shadow
  const sideShadowActive = lighting.sideShadowDiff > 6;
  const shadowDir = lighting.sideBias >= 0 ? 1 : -1; // +1 lifts right side, -1 lifts left side
  const shadowLiftMax = sideShadowActive
    ? clamp((lighting.sideShadowDiff / 145) * 0.34 * amount, 0, 0.26)
    : 0;

  const out = new Uint8ClampedArray(srcRgba.length);
  const invW = width > 1 ? 1 / (width - 1) : 0;

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const idx = (rowOff + x) * 4;
      const a = srcRgba[idx + 3];
      if (a === 0) {
        out[idx] = srcRgba[idx];
        out[idx + 1] = srcRgba[idx + 1];
        out[idx + 2] = srcRgba[idx + 2];
        out[idx + 3] = 0;
        continue;
      }

      let r = srcRgba[idx];
      let g = srcRgba[idx + 1];
      let b = srcRgba[idx + 2];

      // Horizontal position -1 (left) to +1 (right)
      const nx = x * invW * 2 - 1;
      const darkSideWeight = shadowLiftMax > 0 ? clamp((nx * shadowDir + 0.1) * 0.72, 0, 1) : 0;

      // Shadow-safe lift: lifts darker pixels more than highlights to avoid blowing out whites
      const luma = rgbLuma(r, g, b);
      const midShadowMask = clamp(1 - (luma / 245) * (luma / 245), 0.12, 1);
      const localGain = exposureGain + shadowLiftMax * darkSideWeight * midShadowMask;

      // Keep highlights soft (gentle roll-off above 225)
      r = r * localGain * rGain;
      g = g * localGain * gGain;
      b = b * localGain * bGain;

      out[idx] = clamp(Math.round(r), 0, 255);
      out[idx + 1] = clamp(Math.round(g), 0, 255);
      out[idx + 2] = clamp(Math.round(b), 0, 255);
      out[idx + 3] = a;
    }
  }

  return out;
}

/**
 * Evaluate the 11-item Photo Report + optional ears confirmation row.
 * Never uses the words "compliant" or "approved".
 */
export function evaluateFullPhotoReport(params: {
  sourceWidth: number;
  sourceHeight: number;
  targetWidth: number;
  targetHeight: number;
  faces: DetectedFaceData[];
  faceMetrics: FaceMetrics | null;
  qualityReport: PhotoQualityReport | null;
  lighting: LightingAnalysis | null;
  crop: CropTransform;
  straightenDeg: number;
  guide?: CountryGuideLines | null;
  earsRequired: boolean;
  earsConfirmed: boolean;
  modelStatus: FaceModelStatus;
  modelNote?: string;
}): FullPhotoReport {
  const {
    sourceWidth,
    sourceHeight,
    targetWidth,
    targetHeight,
    faces,
    faceMetrics,
    qualityReport,
    lighting,
    crop,
    straightenDeg,
    earsRequired,
    earsConfirmed,
    modelStatus,
    modelNote
  } = params;

  const g = params.guide ?? DEFAULT_GUIDE_LINES;
  const items: PhotoCheckItem[] = [];
  const faceCount = faces.length;
  const modelReady = modelStatus === 'ready';

  // Compute where face head height and eye line land AFTER current crop transform
  let framedHeadFrac = 0;
  let framedEyeFrac = 0;
  if (faceMetrics && sourceWidth > 0 && sourceHeight > 0 && targetWidth > 0 && targetHeight > 0) {
    const imgAspect = sourceWidth / sourceHeight;
    const targetAspect = targetWidth / targetHeight;
    let baseSw: number;
    let baseSh: number;
    if (imgAspect > targetAspect) {
      baseSh = sourceHeight;
      baseSw = sourceHeight * targetAspect;
    } else {
      baseSw = sourceWidth;
      baseSh = sourceWidth / targetAspect;
    }
    const sw = baseSw / Math.max(0.1, crop.zoom);
    const sh = baseSh / Math.max(0.1, crop.zoom);
    const cropTop = crop.centerY * sourceHeight - sh / 2;
    framedHeadFrac = (faceMetrics.headHeightFrac * sourceHeight) / sh;
    framedEyeFrac = (faceMetrics.eyeCenterY * sourceHeight - cropTop) / sh;
    void sw;
  }

  // 1. One face
  if (!modelReady) {
    items.push({
      id: 'one_face',
      label: 'One face',
      severity: 'warning',
      detail: 'Face detector unavailable — check manually',
      fix: 'Confirm only one person appears in the frame.',
      fixKind: 'none'
    });
  } else if (faceCount === 1) {
    items.push({
      id: 'one_face',
      label: 'One face',
      severity: 'pass',
      detail: '1 face detected',
      fix: 'Looks good.',
      fixKind: 'none'
    });
  } else if (faceCount === 0) {
    items.push({
      id: 'one_face',
      label: 'One face',
      severity: 'fail',
      detail: 'No face detected',
      fix: 'Retake or upload a clear front-facing portrait.',
      fixKind: 'retake'
    });
  } else {
    items.push({
      id: 'one_face',
      label: 'One face',
      severity: 'fail',
      detail: `${faceCount} faces detected`,
      fix: 'Retake with only one person in the photo.',
      fixKind: 'retake'
    });
  }

  // 2. Head size
  const desiredHeadFrac = clamp((g.chinPct - g.headTopPct) / 100, 0.35, 0.78);
  if (!faceMetrics) {
    items.push({
      id: 'head_size',
      label: 'Head size',
      severity: 'warning',
      detail: modelReady ? 'Needs a clear single face' : 'Check manually using the oval guide',
      fix: 'Line up the top of your head and chin inside the guide.',
      fixKind: 'none'
    });
  } else {
    const headDiff = Math.abs(framedHeadFrac - desiredHeadFrac);
    const pct = Math.round(framedHeadFrac * 100);
    if (headDiff <= 0.1) {
      items.push({
        id: 'head_size',
        label: 'Head size',
        severity: 'pass',
        detail: `${pct}% of frame height`,
        fix: 'Good framing size.',
        fixKind: 'none'
      });
    } else if (headDiff <= 0.18) {
      items.push({
        id: 'head_size',
        label: 'Head size',
        severity: 'warning',
        detail: `${pct}% of frame height (target ~${Math.round(desiredHeadFrac * 100)}%)`,
        fix: 'Use Auto Center or adjust Frame Zoom.',
        fixKind: 'auto_crop'
      });
    } else {
      items.push({
        id: 'head_size',
        label: 'Head size',
        severity: 'fail',
        detail: `${pct}% of frame height (target ~${Math.round(desiredHeadFrac * 100)}%)`,
        fix: 'Tap Auto Center to resize framing, or retake closer.',
        fixKind: framedHeadFrac < 0.25 ? 'retake' : 'auto_crop'
      });
    }
  }

  // 3. Eye line
  const desiredEyeFrac = clamp(g.eyeLinePct / 100, 0.25, 0.62);
  if (!faceMetrics) {
    items.push({
      id: 'eye_line',
      label: 'Eye line',
      severity: 'warning',
      detail: modelReady ? 'Needs a detected face' : 'Align eyes to the dashed line',
      fix: 'Drag the photo so your eyes sit near the guide line.',
      fixKind: 'none'
    });
  } else {
    const eyeDiff = Math.abs(framedEyeFrac - desiredEyeFrac);
    const pct = Math.round(framedEyeFrac * 100);
    if (eyeDiff <= 0.06) {
      items.push({
        id: 'eye_line',
        label: 'Eye line',
        severity: 'pass',
        detail: `At ${pct}% from top`,
        fix: 'Eyes are lined up well.',
        fixKind: 'none'
      });
    } else if (eyeDiff <= 0.12) {
      items.push({
        id: 'eye_line',
        label: 'Eye line',
        severity: 'warning',
        detail: `At ${pct}% (target ~${Math.round(desiredEyeFrac * 100)}%)`,
        fix: 'Use Auto Center or drag slightly up/down.',
        fixKind: 'auto_crop'
      });
    } else {
      items.push({
        id: 'eye_line',
        label: 'Eye line',
        severity: 'fail',
        detail: `At ${pct}% (target ~${Math.round(desiredEyeFrac * 100)}%)`,
        fix: 'Tap Auto Center to align your eyes with the guide.',
        fixKind: 'auto_crop'
      });
    }
  }

  // 4. Tilt (residual roll after current straighten adjustment)
  if (!faceMetrics) {
    items.push({
      id: 'tilt',
      label: 'Head tilt',
      severity: 'warning',
      detail: modelReady ? 'Needs a detected face' : 'Check eyes are level manually',
      fix: 'Use Straighten slider if your eyes look tilted.',
      fixKind: 'none'
    });
  } else {
    const residualTilt = Math.abs(faceMetrics.eyeTiltDeg + straightenDeg);
    if (residualTilt <= 3.5) {
      items.push({
        id: 'tilt',
        label: 'Head tilt',
        severity: 'pass',
        detail: `${residualTilt.toFixed(1)}° roll`,
        fix: 'Eyes are level.',
        fixKind: 'none'
      });
    } else if (residualTilt <= 8) {
      items.push({
        id: 'tilt',
        label: 'Head tilt',
        severity: 'warning',
        detail: `${residualTilt.toFixed(1)}° tilted`,
        fix: 'Tap Auto Center to level the eyes.',
        fixKind: 'auto_crop'
      });
    } else {
      items.push({
        id: 'tilt',
        label: 'Head tilt',
        severity: 'fail',
        detail: `${residualTilt.toFixed(1)}° tilted`,
        fix: 'Tap Auto Center to straighten, or retake level.',
        fixKind: residualTilt > 15 ? 'retake' : 'auto_crop'
      });
    }
  }

  // 5. Facing forward
  if (!faceMetrics) {
    items.push({
      id: 'facing_forward',
      label: 'Facing forward',
      severity: 'warning',
      detail: modelReady ? 'Needs a detected face' : 'Check head faces camera straight',
      fix: 'Look directly into the lens.',
      fixKind: 'none'
    });
  } else {
    const yawAbs = Math.abs(faceMetrics.yawRatio);
    const pitchAbs = Math.abs(faceMetrics.pitchRatio);
    const combined = Math.max(yawAbs, pitchAbs);
    if (combined <= 0.16) {
      items.push({
        id: 'facing_forward',
        label: 'Facing forward',
        severity: 'pass',
        detail: 'Head centered straight ahead',
        fix: 'Good posture.',
        fixKind: 'none'
      });
    } else if (combined <= 0.28) {
      items.push({
        id: 'facing_forward',
        label: 'Facing forward',
        severity: 'warning',
        detail: yawAbs >= pitchAbs ? 'Slightly turned sideways' : 'Slightly tilted up or down',
        fix: 'Retake facing straight at the camera if possible.',
        fixKind: 'retake'
      });
    } else {
      items.push({
        id: 'facing_forward',
        label: 'Facing forward',
        severity: 'fail',
        detail: yawAbs >= pitchAbs ? 'Face is turned away' : 'Chin tilted too high or low',
        fix: 'Retake looking directly at the camera.',
        fixKind: 'retake'
      });
    }
  }

  // 6. Eyes open
  if (!faceMetrics) {
    items.push({
      id: 'eyes_open',
      label: 'Eyes open',
      severity: 'warning',
      detail: modelReady ? 'Needs a detected face' : 'Confirm both eyes are open',
      fix: 'Make sure both eyes are clearly visible.',
      fixKind: 'none'
    });
  } else {
    const minEye = Math.min(faceMetrics.leftEyeOpenness, faceMetrics.rightEyeOpenness);
    if (minEye >= 0.52) {
      items.push({
        id: 'eyes_open',
        label: 'Eyes open',
        severity: 'pass',
        detail: 'Both eyes appear open',
        fix: 'Looks good.',
        fixKind: 'none'
      });
    } else if (minEye >= 0.34) {
      items.push({
        id: 'eyes_open',
        label: 'Eyes open',
        severity: 'warning',
        detail: 'Eyes look partly narrowed or shadowed',
        fix: 'Retake with eyes fully open and relaxed.',
        fixKind: 'retake'
      });
    } else {
      items.push({
        id: 'eyes_open',
        label: 'Eyes open',
        severity: 'fail',
        detail: 'One or both eyes appear closed',
        fix: 'Retake with both eyes open looking at the lens.',
        fixKind: 'retake'
      });
    }
  }

  // 7. Mouth neutral / closed
  if (!faceMetrics) {
    items.push({
      id: 'mouth',
      label: 'Mouth & expression',
      severity: 'warning',
      detail: modelReady ? 'Needs a detected face' : 'Check for a closed, neutral mouth',
      fix: 'Keep a neutral expression with mouth closed.',
      fixKind: 'none'
    });
  } else if (faceMetrics.mouthOpenness <= 0.14 && faceMetrics.smileScore <= 0.45) {
    items.push({
      id: 'mouth',
      label: 'Mouth & expression',
      severity: 'pass',
      detail: 'Mouth closed and neutral',
      fix: 'Expression looks natural.',
      fixKind: 'none'
    });
  } else if (faceMetrics.mouthOpenness <= 0.28) {
    items.push({
      id: 'mouth',
      label: 'Mouth & expression',
      severity: 'warning',
      detail: faceMetrics.smileScore > 0.45 ? 'Noticeable smile detected' : 'Mouth slightly open',
      fix: 'Retake with a relaxed, closed-mouth expression.',
      fixKind: 'retake'
    });
  } else {
    items.push({
      id: 'mouth',
      label: 'Mouth & expression',
      severity: 'fail',
      detail: 'Mouth appears open',
      fix: 'Retake with mouth closed and neutral face.',
      fixKind: 'retake'
    });
  }

  // 8. Blur (reusing existing analyzePhotoQuality)
  if (!qualityReport) {
    items.push({
      id: 'blur',
      label: 'Sharpness / blur',
      severity: 'warning',
      detail: 'Not measured yet',
      fix: 'Check that eyes and hair edges look crisp.',
      fixKind: 'none'
    });
  } else if (!qualityReport.isBlurry && qualityReport.laplacianVariance >= 140) {
    items.push({
      id: 'blur',
      label: 'Sharpness / blur',
      severity: 'pass',
      detail: `Sharpness score ${Math.round(qualityReport.laplacianVariance)}`,
      fix: 'Photo looks sharp.',
      fixKind: 'none'
    });
  } else if (!qualityReport.isBlurry) {
    items.push({
      id: 'blur',
      label: 'Sharpness / blur',
      severity: 'warning',
      detail: `Slightly soft (${Math.round(qualityReport.laplacianVariance)})`,
      fix: 'Retake holding the camera steady if eyes look soft.',
      fixKind: 'retake'
    });
  } else {
    items.push({
      id: 'blur',
      label: 'Sharpness / blur',
      severity: 'fail',
      detail: `Blurry (${Math.round(qualityReport.laplacianVariance)})`,
      fix: 'Retake in brighter light with a steady hand.',
      fixKind: 'retake'
    });
  }

  // 9. Light & side shadows
  if (lighting) {
    const tooDark = lighting.faceMeanLuma < 85;
    const tooBright = lighting.faceMeanLuma > 220;
    const strongShadow = lighting.sideShadowDiff > 32;
    const mildShadow = lighting.sideShadowDiff > 19;

    if (tooDark || lighting.sideShadowDiff > 42) {
      items.push({
        id: 'light',
        label: 'Lighting balance',
        severity: 'fail',
        detail: tooDark
          ? 'Face is too dark'
          : `Strong shadow on one side (diff ${Math.round(lighting.sideShadowDiff)})`,
        fix: tooDark
          ? 'Try Soft Light Fix or retake facing a window.'
          : 'Use Soft Light Fix to reduce side shadow, or retake evenly lit.',
        fixKind: 'auto_light'
      });
    } else if (tooBright || strongShadow || mildShadow || lighting.faceMeanLuma < 105) {
      items.push({
        id: 'light',
        label: 'Lighting balance',
        severity: 'warning',
        detail: tooBright
          ? 'Face looks overexposed'
          : lighting.faceMeanLuma < 105
          ? 'Slightly dim lighting'
          : `Uneven side light (diff ${Math.round(lighting.sideShadowDiff)})`,
        fix: 'Try Soft Light Fix for gentler balance.',
        fixKind: 'auto_light'
      });
    } else {
      items.push({
        id: 'light',
        label: 'Lighting balance',
        severity: 'pass',
        detail: 'Even exposure on both sides',
        fix: 'Lighting looks well balanced.',
        fixKind: 'none'
      });
    }
  } else if (qualityReport) {
    const qDark = qualityReport.isTooDark || qualityReport.meanLuma < 85;
    const qBright = qualityReport.meanLuma > 220;
    items.push({
      id: 'light',
      label: 'Lighting balance',
      severity: qDark || qBright ? 'warning' : 'pass',
      detail: qDark ? 'Looks dim' : qBright ? 'Looks bright' : 'Good brightness',
      fix:
        qDark || qBright
          ? 'Try Soft Light Fix or retake facing softer light.'
          : 'Lighting looks balanced.',
      fixKind: qDark || qBright ? 'auto_light' : 'none'
    });
  } else {
    items.push({
      id: 'light',
      label: 'Lighting balance',
      severity: 'warning',
      detail: 'Not measured yet',
      fix: 'Check for shadows across one cheek.',
      fixKind: 'none'
    });
  }

  // 10. Background evenness
  if (!lighting) {
    items.push({
      id: 'background_evenness',
      label: 'Background evenness',
      severity: 'warning',
      detail: 'Not measured yet',
      fix: 'Use a plain wall behind you.',
      fixKind: 'none'
    });
  } else if (lighting.bgStdDev <= 14) {
    items.push({
      id: 'background_evenness',
      label: 'Background evenness',
      severity: 'pass',
      detail: 'Plain, even background',
      fix: 'Background looks clean.',
      fixKind: 'none'
    });
  } else if (lighting.bgStdDev <= 32) {
    items.push({
      id: 'background_evenness',
      label: 'Background evenness',
      severity: 'warning',
      detail: 'Some background variation or shadow',
      fix: 'Step away from the wall or retake in front of a plain surface.',
      fixKind: 'retake'
    });
  } else {
    items.push({
      id: 'background_evenness',
      label: 'Background evenness',
      severity: 'fail',
      detail: 'Busy or heavily shadowed background',
      fix: 'Retake against a plain, evenly lit wall.',
      fixKind: 'retake'
    });
  }

  // 11. Resolution
  const minRatio = Math.min(
    sourceWidth / Math.max(1, targetWidth),
    sourceHeight / Math.max(1, targetHeight)
  );
  if (minRatio >= 1.0 && sourceWidth >= 400 && sourceHeight >= 400) {
    items.push({
      id: 'resolution',
      label: 'Resolution',
      severity: 'pass',
      detail: `${sourceWidth}×${sourceHeight} px`,
      fix: 'Enough pixels for this preset.',
      fixKind: 'none'
    });
  } else if (minRatio >= 0.72) {
    items.push({
      id: 'resolution',
      label: 'Resolution',
      severity: 'warning',
      detail: `${sourceWidth}×${sourceHeight} px (target ${targetWidth}×${targetHeight})`,
      fix: 'A higher-resolution original will print sharper.',
      fixKind: 'retake'
    });
  } else {
    items.push({
      id: 'resolution',
      label: 'Resolution',
      severity: 'fail',
      detail: `${sourceWidth}×${sourceHeight} px is too small`,
      fix: 'Retake or upload the original uncropped photo.',
      fixKind: 'retake'
    });
  }

  // Optional user-confirmed ears check for presets that require it
  if (earsRequired) {
    items.push({
      id: 'ears',
      label: 'Both ears visible (confirm)',
      severity: earsConfirmed ? 'pass' : 'warning',
      detail: earsConfirmed ? 'Confirmed by you' : 'Needs your manual check',
      fix: earsConfirmed
        ? 'Confirmed.'
        : 'Tick the checkbox below once you verify ears follow your notice.',
      fixKind: 'confirm'
    });
  }

  const passCount = items.filter((i) => i.severity === 'pass').length;
  const warningCount = items.filter((i) => i.severity === 'warning').length;
  const failCount = items.filter((i) => i.severity === 'fail').length;

  // Score calculation (weighted equally across active checks)
  const rawScore = items.reduce((acc, item) => {
    if (item.severity === 'pass') return acc + 100;
    if (item.severity === 'warning') return acc + 65;
    return acc + 15;
  }, 0);
  const score = Math.round(rawScore / Math.max(1, items.length));

  const canAutoFixCrop = items.some(
    (i) => i.fixKind === 'auto_crop' && i.severity !== 'pass'
  ) && Boolean(faceMetrics);
  const canAutoFixLight = items.some(
    (i) => i.fixKind === 'auto_light' && i.severity !== 'pass'
  );
  const needsRetake = items.some(
    (i) => i.fixKind === 'retake' && i.severity === 'fail'
  );

  let summaryTitle = 'Ready to review';
  let summaryNote = 'Review every item against the current notice for your portal before submitting.';
  if (failCount > 0) {
    summaryTitle = needsRetake ? 'Retake recommended' : 'Needs framing or light fix';
    summaryNote = needsRetake
      ? 'Some issues cannot be fixed safely with crop or light tools.'
      : 'Use Fix automatically for crop and lighting, then double-check every item.';
  } else if (warningCount > 0) {
    summaryTitle = 'Almost there — review warnings';
    summaryNote = 'Double-check warnings below and follow your destination notice.';
  } else {
    summaryTitle = 'Looks strong on every check';
    summaryNote = 'Still verify with the current portal notice before uploading or printing.';
  }

  return {
    score,
    summaryTitle,
    summaryNote,
    items,
    passCount,
    warningCount,
    failCount,
    canAutoFixCrop,
    canAutoFixLight,
    needsRetake,
    faceDetected: faceCount > 0,
    faceCount,
    modelStatus,
    modelNote,
    earsRequired,
    earsConfirmed
  };
}

/**
 * C) Live Camera Coach tip prioritization.
 */
export function evaluateCameraCoachTips(params: {
  faces: DetectedFaceData[];
  brightness: number;
  sideShadowDiff: number;
  frameWidth: number;
  frameHeight: number;
  modelReady: boolean;
}): CameraCoachResult {
  const { faces, brightness, sideShadowDiff, frameWidth, frameHeight, modelReady } = params;
  const tips: CameraCoachTip[] = [];

  if (brightness < 65) {
    tips.push({ id: 'too_dark', message: 'Too dark — face a light', tone: 'bad' });
  } else if (brightness > 228) {
    tips.push({ id: 'too_bright', message: 'Too bright — step out of glare', tone: 'warn' });
  }

  if (sideShadowDiff > 28) {
    tips.push({ id: 'side_shadow', message: 'Light from one side', tone: 'warn' });
  }

  if (modelReady) {
    if (faces.length === 0) {
      tips.unshift({ id: 'no_face', message: 'Place your face inside the oval', tone: 'bad' });
    } else if (faces.length > 1) {
      tips.unshift({ id: 'multiple_faces', message: 'Only one person in frame', tone: 'bad' });
    } else {
      const m = computeFaceMetrics(faces[0], frameWidth, frameHeight);
      if (m) {
        if (m.headHeightFrac < 0.32) {
          tips.push({ id: 'move_closer', message: 'Move closer', tone: 'warn' });
        } else if (m.headHeightFrac > 0.72) {
          tips.push({ id: 'move_back', message: 'Move slightly back', tone: 'warn' });
        }

        if (Math.abs(m.yawRatio) > 0.18 || Math.abs(m.pitchRatio) > 0.2) {
          tips.push({ id: 'look_straight', message: 'Look straight', tone: 'warn' });
        }

        if (Math.abs(m.eyeTiltDeg) > 5) {
          tips.push({ id: 'hold_level', message: 'Hold level', tone: 'warn' });
        }
      }
    }
  }

  if (tips.length === 0) {
    const ready: CameraCoachTip = {
      id: 'ready',
      message: modelReady ? 'Looks good — hold still' : 'Line up in oval and tap Capture',
      tone: 'ok'
    };
    return { primaryTip: ready, secondaryTips: [], readyToCapture: true };
  }

  return {
    primaryTip: tips[0],
    secondaryTips: tips.slice(1, 3),
    readyToCapture: tips.every((t) => t.tone === 'ok')
  };
}
