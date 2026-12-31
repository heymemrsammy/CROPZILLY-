import type { BodyEdgeSettings, HairSettings } from '../types';
import type { PhotoAdjustSettings, PhotoQualityReport } from './photoEffects';
import type { FaceMetrics } from './faceAnalysis';

export const ZILLY_DISMISSED_STORAGE_KEY = 'cropzilly_zilly_dismissed_v1';

export type ZillyTipId =
  | 'blurry-or-small'
  | 'fallback-hair'
  | 'sliders-high'
  | 'official-preset'
  | 'lighting-fix';

export interface ZillyTip {
  id: ZillyTipId;
  title: string;
  body: string;
  actionLabel?: string;
  actionType?: 'reset-ai' | 'soft-light';
}

export interface ZillyTipContext {
  hasCutout: boolean;
  usedLocalFallback: boolean;
  qualityReport: PhotoQualityReport | null;
  faceMetrics: FaceMetrics | null;
  imageWidth: number;
  imageHeight: number;
  hairSettings: HairSettings | null;
  bodySettings: BodyEdgeSettings | null;
  photoAdjust: PhotoAdjustSettings | null;
  softLightEnabled: boolean;
  selectedPreset: string;
  activeCountryPath?: string | null;
}

export interface ZillyToolHelp {
  key: string;
  title: string;
  body: string;
  nextStep: string;
}

export function readZillyDismissed(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(ZILLY_DISMISSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveZillyDismissed(dismissed: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    if (dismissed) {
      window.localStorage.setItem(ZILLY_DISMISSED_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(ZILLY_DISMISSED_STORAGE_KEY);
    }
  } catch {
    /* ignore storage errors */
  }
}

export function hasVeryHighSliders(
  hair: HairSettings | null,
  body: BodyEdgeSettings | null,
  adjust: PhotoAdjustSettings | null
): boolean {
  if (hair) {
    if (
      Math.abs(hair.edgeCleanupPx) >= 2.5 ||
      hair.edgeSoftnessPx >= 2.5 ||
      hair.gapCleaner >= 80 ||
      hair.fineStrands >= 80 ||
      hair.colorSpillRemoval >= 80
    ) {
      return true;
    }
  }
  if (body) {
    if (Math.abs(body.cleanupPx) >= 2.5 || body.softnessPx >= 2.5) {
      return true;
    }
  }
  if (adjust) {
    if (
      Math.abs(adjust.brightness) >= 40 ||
      Math.abs(adjust.contrast) >= 40 ||
      Math.abs(adjust.warmth) >= 40 ||
      adjust.sharpness >= 80
    ) {
      return true;
    }
  }
  return false;
}

const OFFICIAL_PRESET_RE = /passport|visa|ds-?160|iqama|evisa|stamp|upsc|ibps|ssc|neet|jee|fpsc|ppsc|railcard|cnic|nicop|saudi|uk|us-?2x2|india|pakistan/i;

export function isOfficialVisaOrPassportPreset(
  selectedPreset: string,
  activeCountryPath?: string | null
): boolean {
  const normalizedPreset = (selectedPreset || '').trim().toLowerCase();
  if (normalizedPreset === 'original' || normalizedPreset === 'custom') return false;
  const combined = `${normalizedPreset} ${activeCountryPath || ''}`.trim();
  if (!combined) return false;
  return OFFICIAL_PRESET_RE.test(combined);
}

export function isPhotoTooDarkOrBright(
  qualityReport: PhotoQualityReport | null,
  faceMetrics: FaceMetrics | null
): boolean {
  if (qualityReport) {
    if (qualityReport.isTooDark) return true;
    if (qualityReport.meanLuma < 85 || qualityReport.meanLuma > 215) return true;
    if (qualityReport.warnings.some((w) => /dark|dim|shadow|bright|overexpos|washed/i.test(w))) {
      return true;
    }
  }
  if (faceMetrics) {
    const fmText = JSON.stringify(faceMetrics).toLowerCase();
    if (/too\s*dark|too\s*bright|overexpos|underexpos|backlit|harsh\s*shadow/.test(fmText)) {
      return true;
    }
  }
  return false;
}

/**
 * Pure rule-based tip picker (no AI API).
 * Returns at most ONE unseen tip at a time, never repeating IDs in `seenIds`.
 */
export function selectNextZillyTip(
  ctx: ZillyTipContext,
  seenIds: ReadonlySet<ZillyTipId>
): ZillyTip | null {
  if (!ctx.hasCutout) return null;

  // 1. Blurry or small photo
  const tooSmall = (ctx.imageWidth > 0 && ctx.imageWidth < 400) || (ctx.imageHeight > 0 && ctx.imageHeight < 400);
  const blurryOrLow = Boolean(
    tooSmall || ctx.qualityReport?.isBlurry || ctx.qualityReport?.isLowResolution
  );
  if (blurryOrLow && !seenIds.has('blurry-or-small')) {
    return {
      id: 'blurry-or-small',
      title: 'Photo looks small or blurry',
      body: 'Try retaking your photo closer to a window with a steady hand so prints stay sharp.'
    };
  }

  // 2. High sliders warning with Reset to AI result action
  if (hasVeryHighSliders(ctx.hairSettings, ctx.bodySettings, ctx.photoAdjust) && !seenIds.has('sliders-high')) {
    return {
      id: 'sliders-high',
      title: 'Sliders are pushed very high',
      body: 'Strong edits can make edges look harsh or unnatural. Reset if you want a clean starting point.',
      actionLabel: 'Reset to AI result',
      actionType: 'reset-ai'
    };
  }

  // 3. Dark or bright photo -> suggest Soft Light Fix
  if (!ctx.softLightEnabled && isPhotoTooDarkOrBright(ctx.qualityReport, ctx.faceMetrics) && !seenIds.has('lighting-fix')) {
    return {
      id: 'lighting-fix',
      title: 'Even out the lighting',
      body: 'Your photo looks a bit dark or bright. Try Soft Light Fix in the tools panel to balance your face.',
      actionType: 'soft-light'
    };
  }

  // 4. Visa or passport preset warning
  if (isOfficialVisaOrPassportPreset(ctx.selectedPreset, ctx.activeCountryPath) && !seenIds.has('official-preset')) {
    return {
      id: 'official-preset',
      title: 'Official photo reminder',
      body: 'Visa and passport portals may reject heavy edits or filters. Keep lighting, edges, and face natural.'
    };
  }

  // 5. On-device fallback notice
  if (ctx.usedLocalFallback && !seenIds.has('fallback-hair')) {
    return {
      id: 'fallback-hair',
      title: 'On-device mode used',
      body: 'Hair strands may look slightly less detailed than Cloud HD. You can polish stray bits with the Refine brush.'
    };
  }

  return null;
}

const TOOL_HELP_RULES: { key: string; match: RegExp; info: ZillyToolHelp }[] = [
  {
    key: 'standard-tab',
    match: /\bstandard\b/i,
    info: {
      key: 'standard-tab',
      title: 'Standard cutout',
      body: 'Shows your fast portrait cutout right on the canvas.',
      nextStep: 'Pick a background colour or move to Crop.'
    }
  },
  {
    key: 'hd-btn',
    match: /max quality|\bhd\b/i,
    info: {
      key: 'hd-btn',
      title: 'Max Quality (HD)',
      body: 'Runs a higher-detail cloud cutout for fine flyaway hair.',
      nextStep: 'Compare Standard and HD, then choose your best edges.'
    }
  },
  {
    key: 'better-hair',
    match: /better hair|1024/i,
    info: {
      key: 'better-hair',
      title: 'Better hair (on-device)',
      body: 'Downloads a larger high-detail hair model to run right in your browser.',
      nextStep: 'Tap once if you want extra strand precision on Wi-Fi.'
    }
  },
  {
    key: 'erase',
    match: /erase|gap/i,
    info: {
      key: 'erase',
      title: 'Erase brush',
      body: 'Clears leftover background specks or gaps between hair strands.',
      nextStep: 'Zoom in around hair, brush gently, then check on White or Blue.'
    }
  },
  {
    key: 'restore',
    match: /restore|strand/i,
    info: {
      key: 'restore',
      title: 'Restore brush',
      body: 'Brings back any hair strand or shoulder edge that got trimmed.',
      nextStep: 'Use a small brush at 200–400% zoom for clean touch-ups.'
    }
  },
  {
    key: 'pen',
    match: /\bpen\b|draw/i,
    info: {
      key: 'pen',
      title: 'Touch-up pen',
      body: 'Paints a smooth colour stroke directly on your photo.',
      nextStep: 'Use only if needed — keep official ID photos unedited.'
    }
  },
  {
    key: 'soft-light',
    match: /soft light|lighting/i,
    info: {
      key: 'soft-light',
      title: 'Soft Light Fix',
      body: 'Gently brightens shadows and evens harsh light on your face.',
      nextStep: 'Move strength slowly until skin tones look natural.'
    }
  },
  {
    key: 'split',
    match: /split|before.*after|compare/i,
    info: {
      key: 'split',
      title: 'Before / After',
      body: 'Compares your starting photo against your current edits side by side.',
      nextStep: 'Check ears, shoulders, and hair before downloading.'
    }
  },
  {
    key: 'eyedropper',
    match: /eyedropper|pick colour|pick color/i,
    info: {
      key: 'eyedropper',
      title: 'Colour picker',
      body: 'Samples any colour straight from your photo for the background.',
      nextStep: 'Click Apply or pick Pure White for most ID portals.'
    }
  },
  {
    key: 'zoom',
    match: /zoom|magnif|\bfit\b|fullscreen/i,
    info: {
      key: 'zoom',
      title: 'Zoom & Fit',
      body: 'Zoom in to inspect hair and shoulder edges closely, or tap Fit to reset.',
      nextStep: 'Hold Original to double-check nothing important was cut.'
    }
  },
  {
    key: 'details',
    match: /\bdetails\b/i,
    info: {
      key: 'details',
      title: 'Cutout details',
      body: 'Shows which engine ran, output size, and why a higher option was skipped.',
      nextStep: 'You can also download the raw cutout mask here.'
    }
  },
  {
    key: 'report',
    match: /\breport\b/i,
    info: {
      key: 'report',
      title: 'Photo report',
      body: 'Checks lighting, sharpness, framing, and size against ID rules.',
      nextStep: 'Fix any red checks before uploading to an official portal.'
    }
  },
  {
    key: 'slider-hair',
    match: /hair edge|hair soft|fine strand|gap clean|spill/i,
    info: {
      key: 'slider-hair',
      title: 'Hair slider',
      body: 'Nudges soft hair edges inward or outward and cleans coloured fringe.',
      nextStep: 'Small tweaks around 0 work best for natural hair.'
    }
  },
  {
    key: 'slider-body',
    match: /edge clean|edge soft|body|clothes|shoulder/i,
    info: {
      key: 'slider-body',
      title: 'Edge slider',
      body: 'Smooths or tightens edges around ears, cheeks, and shoulders.',
      nextStep: 'Keep changes light so clothes stay crisp.'
    }
  },
  {
    key: 'slider-photo',
    match: /bright|contrast|warmth|sharp/i,
    info: {
      key: 'slider-photo',
      title: 'Photo tune slider',
      body: 'Adjusts tone and crispness on the final portrait.',
      nextStep: 'Keep values near 0 for visa and passport uploads.'
    }
  },
  {
    key: 'download',
    match: /download|export|save/i,
    info: {
      key: 'download',
      title: 'Download photo',
      body: 'Saves your full-resolution cutout or exact portal-sized copy.',
      nextStep: 'Check pixel size beside the button before saving.'
    }
  },
  {
    key: 'print',
    match: /\bprint\b|sheet/i,
    info: {
      key: 'print',
      title: 'Print sheet',
      body: 'Arranges multiple copies cleanly on 4×6 or A4 paper at 300 DPI.',
      nextStep: 'Pick copies and toggle cut guides for easy trimming.'
    }
  },
  {
    key: 'background',
    match: /\bbackground\b|white|light blue|dark blue|grey|gradient|transparent/i,
    info: {
      key: 'background',
      title: 'Background Studio',
      body: 'Swaps the backdrop behind you without touching your photo quality.',
      nextStep: 'Pure White or Light Blue works for most IDs and stamps.'
    }
  },
  {
    key: 'crop',
    match: /\bcrop\b|preset|original|passport|stamp/i,
    info: {
      key: 'crop',
      title: 'Size & Crop',
      body: 'Starts at Original full size. Choose a preset only when you need a specific crop.',
      nextStep: 'Drag the photo to centre your head, then head to Refine.'
    }
  },
  {
    key: 'reset',
    match: /\breset\b/i,
    info: {
      key: 'reset',
      title: 'Reset to AI result',
      body: 'Restores the clean initial cutout and sets edge sliders back to 0.',
      nextStep: 'Use this anytime if an edit goes too far.'
    }
  }
];

export function matchToolHelp(label: string | null | undefined): ZillyToolHelp | null {
  const text = (label || '').replace(/\s+/g, ' ').trim();
  if (!text || text.length > 80) return null;
  for (const rule of TOOL_HELP_RULES) {
    if (rule.match.test(text)) return rule.info;
  }
  return null;
}

/**
 * Compute a safe screen-space corner/offset for Zilly so it moves toward
 * the hovered/tapped tool while staying out of the central face zone.
 */
export function computeSafeZillyPosition(
  anchorX: number,
  anchorY: number,
  containerW: number,
  containerH: number,
  botW = 58,
  botH = 58
): { x: number; y: number } {
  const pad = 10;
  const maxX = Math.max(pad, containerW - botW - pad);
  const maxY = Math.max(pad, containerH - botH - pad);

  const targetX = anchorX < containerW * 0.5 ? pad : maxX;
  const clampedY = Math.max(pad, Math.min(maxY, anchorY - botH * 0.5));

  return {
    x: Math.round(Math.max(pad, Math.min(maxX, targetX))),
    y: Math.round(clampedY)
  };
}
