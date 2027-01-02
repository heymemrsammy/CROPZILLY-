import type { BgColorType, CropTransform } from '../types';
import {
  applyPhotoAdjustmentsToRgba,
  hasActiveAdjustments,
  type PhotoAdjustSettings,
  type PhotoTransformSettings
} from './photoEffects';
import {
  applySoftLightFixToRgba,
  type FaceMetrics,
  type SoftLightSettings
} from './faceAnalysis';
import { computeCropSourceRect } from './maskProcessing';

export type BackgroundFillMode = 'solid' | 'gradient' | 'image';

export type PreviewCountOption = 4 | 6 | 8;

export interface StudioGradientConfig {
  id: string;
  label: string;
  innerHex: string;
  outerHex: string;
  style: 'radial' | 'vertical';
}

export const STUDIO_GRADIENT_PRESETS: StudioGradientConfig[] = [
  {
    id: 'soft_studio',
    label: 'Soft Studio',
    innerHex: '#F8FAFC',
    outerHex: '#CBD5E1',
    style: 'radial'
  },
  {
    id: 'sky_halo',
    label: 'Cool Sky',
    innerHex: '#EFF6FF',
    outerHex: '#93C5FD',
    style: 'radial'
  },
  {
    id: 'navy_backdrop',
    label: 'Dark Studio',
    innerHex: '#3B82F6',
    outerHex: '#1E293B',
    style: 'radial'
  },
  {
    id: 'warm_ivory',
    label: 'Warm Ivory',
    innerHex: '#FFFBEB',
    outerHex: '#E7E5E4',
    style: 'vertical'
  }
];

export const DEFAULT_STUDIO_GRADIENT: StudioGradientConfig = STUDIO_GRADIENT_PRESETS[0];

export interface BackgroundBackdropSpec {
  mode: BackgroundFillMode;
  solidHex: string | null;
  gradient?: StudioGradientConfig;
  customImage?: HTMLImageElement | null;
}

export interface BackgroundPreviewOption {
  id: string;
  label: string;
  hex: string | null;
  bgColorType: BgColorType;
  mode: BackgroundFillMode;
  gradient?: StudioGradientConfig;
  group: 'core' | 'extra' | 'saved' | 'recent' | 'special';
}

export interface PresetBackgroundPolicy {
  isStrictOfficial: boolean;
  allowedCoreIds: string[];
  allowedSolidHexes: string[] | null;
  allowCustomSolidColor: boolean;
  allowGradient: boolean;
  allowCustomImage: boolean;
  warningText: string | null;
}

export const CORE_BACKGROUND_OPTIONS: BackgroundPreviewOption[] = [
  { id: 'white', label: 'White', hex: '#FFFFFF', bgColorType: 'white', mode: 'solid', group: 'core' },
  { id: 'lightblue', label: 'Light Blue', hex: '#D6EAF8', bgColorType: 'lightblue', mode: 'solid', group: 'core' },
  { id: 'darkblue', label: 'Dark Blue', hex: '#1E3A8A', bgColorType: 'custom', mode: 'solid', group: 'core' },
  { id: 'grey', label: 'Grey', hex: '#EDEDED', bgColorType: 'custom', mode: 'solid', group: 'core' }
];

export const EXTRA_BACKGROUND_OPTIONS: BackgroundPreviewOption[] = [
  { id: 'cream', label: 'Plain Cream', hex: '#F5F1E6', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'blue', label: 'Royal Blue', hex: '#2563EB', bgColorType: 'blue', mode: 'solid', group: 'extra' },
  { id: 'red', label: 'Crimson Red', hex: '#DC2626', bgColorType: 'red', mode: 'solid', group: 'extra' },
  { id: 'pink', label: 'Soft Pink', hex: '#F8B4B4', bgColorType: 'pink', mode: 'solid', group: 'extra' },
  { id: 'offwhite', label: 'Off-White', hex: '#F8FAFC', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'transparent', label: 'Transparent', hex: null, bgColorType: 'transparent', mode: 'solid', group: 'extra' }
];

/**
 * 14 extra code-drawn solid studio colours shown in the horizontal scroll row
 * below the 4 main previews and above the Solid / Gradient / Image tabs.
 */
export const MORE_SOLID_BACKGROUND_OPTIONS: BackgroundPreviewOption[] = [
  { id: 'more:offwhite', label: 'Off White', hex: '#F8FAFC', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:cream', label: 'Cream', hex: '#F5F1E6', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:skyblue', label: 'Sky Blue', hex: '#BAE6FD', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:royalblue', label: 'Royal Blue', hex: '#2563EB', bgColorType: 'blue', mode: 'solid', group: 'extra' },
  { id: 'more:navy', label: 'Navy', hex: '#172554', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:mint', label: 'Mint', hex: '#D1FAE5', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:sage', label: 'Sage', hex: '#CBD5C0', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:peach', label: 'Peach', hex: '#FED7AA', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:pink', label: 'Pink', hex: '#F8B4B4', bgColorType: 'pink', mode: 'solid', group: 'extra' },
  { id: 'more:lavender', label: 'Lavender', hex: '#E9D5FF', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:maroon', label: 'Maroon', hex: '#7F1D1D', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:red', label: 'Red', hex: '#DC2626', bgColorType: 'red', mode: 'solid', group: 'extra' },
  { id: 'more:charcoal', label: 'Charcoal', hex: '#374151', bgColorType: 'custom', mode: 'solid', group: 'extra' },
  { id: 'more:black', label: 'Black', hex: '#111827', bgColorType: 'custom', mode: 'solid', group: 'extra' }
];

/**
 * 6 soft code-drawn studio gradients shown in a horizontal scroll row
 * below the 14 extra solids and above the Solid / Gradient / Image tabs.
 */
export const MORE_STUDIO_GRADIENT_PRESETS: StudioGradientConfig[] = [
  { id: 'studio_pearl', label: 'Soft Pearl', innerHex: '#FFFFFF', outerHex: '#CBD5E1', style: 'radial' },
  { id: 'studio_mist_blue', label: 'Mist Blue', innerHex: '#F0F9FF', outerHex: '#93C5FD', style: 'radial' },
  { id: 'studio_slate', label: 'Studio Slate', innerHex: '#E2E8F0', outerHex: '#94A3B8', style: 'vertical' },
  { id: 'studio_warm_ivory', label: 'Warm Ivory', innerHex: '#FFFBEB', outerHex: '#D6D3D1', style: 'vertical' },
  { id: 'studio_soft_rose', label: 'Soft Rose', innerHex: '#FFF1F2', outerHex: '#FECDD3', style: 'radial' },
  { id: 'studio_twilight', label: 'Twilight', innerHex: '#3B82F6', outerHex: '#1E293B', style: 'radial' }
];

export const MORE_GRADIENT_BACKGROUND_OPTIONS: BackgroundPreviewOption[] =
  MORE_STUDIO_GRADIENT_PRESETS.map((g) => ({
    id: `more:grad:${g.id}`,
    label: g.label,
    hex: g.outerHex,
    bgColorType: 'custom',
    mode: 'gradient',
    gradient: g,
    group: 'extra'
  }));

export const MORE_BACKGROUND_OPTIONS: BackgroundPreviewOption[] = [
  ...MORE_SOLID_BACKGROUND_OPTIONS,
  ...MORE_GRADIENT_BACKGROUND_OPTIONS
];

const STORAGE_KEY = 'stamp_bg_studio_colors_v1';
const MAX_RECENT_COLORS = 8;
const MAX_SAVED_COLORS = 16;

export function normalizeHexColor(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [r, g, b] = cleaned.split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

export function clampSplitPercent(pct: number): number {
  if (!Number.isFinite(pct)) return 50;
  return Math.max(5, Math.min(95, Math.round(pct)));
}

export function resolveSolidHexFromState(bgColor: BgColorType, customColor: string): string | null {
  switch (bgColor) {
    case 'transparent':
      return null;
    case 'white':
      return '#FFFFFF';
    case 'lightblue':
      return '#D6EAF8';
    case 'blue':
      return '#2563EB';
    case 'red':
      return '#DC2626';
    case 'pink':
      return '#F8B4B4';
    case 'custom':
      return normalizeHexColor(customColor) ?? '#FFFFFF';
    default:
      return '#FFFFFF';
  }
}

/**
 * Determine allowed background colours and editing restrictions for the active preset.
 * Never uses the word "approved" or "compliant".
 */
export function resolvePresetBackgroundPolicy(opts: {
  countryPageId?: string | null;
  usPresetId?: string | null;
  ukPresetId?: string | null;
  saudiPresetId?: string | null;
  pakistanPresetId?: string | null;
  indiaPresetId?: string | null;
  effectiveEditingOffDefault?: boolean;
}): PresetBackgroundPolicy {
  const cId = opts.countryPageId ?? null;

  // Home page studio (`/`) allows full background creativity
  if (!cId) {
    return {
      isStrictOfficial: false,
      allowedCoreIds: ['white', 'lightblue', 'darkblue', 'grey'],
      allowedSolidHexes: null,
      allowCustomSolidColor: true,
      allowGradient: true,
      allowCustomImage: true,
      warningText: null
    };
  }

  // USA presets
  if (cId === 'us-visa') {
    if (opts.usPresetId === 'student_linkedin') {
      return {
        isStrictOfficial: false,
        allowedCoreIds: ['white', 'lightblue', 'darkblue', 'grey'],
        allowedSolidHexes: null,
        allowCustomSolidColor: true,
        allowGradient: true,
        allowCustomImage: true,
        warningText: null
      };
    }
    return {
      isStrictOfficial: true,
      allowedCoreIds: ['white', 'offwhite'],
      allowedSolidHexes: ['#FFFFFF', '#F8FAFC'],
      allowCustomSolidColor: false,
      allowGradient: false,
      allowCustomImage: false,
      warningText:
        'US visa, DV lottery, and passport forms expect a plain white or off-white background. Edited backgrounds may be rejected.'
    };
  }

  // UK presets
  if (cId === 'uk-visa') {
    if (opts.ukPresetId === 'university_id' || opts.ukPresetId === 'cv_linkedin') {
      return {
        isStrictOfficial: false,
        allowedCoreIds: ['white', 'lightblue', 'darkblue', 'grey'],
        allowedSolidHexes: null,
        allowCustomSolidColor: true,
        allowGradient: true,
        allowCustomImage: true,
        warningText: null
      };
    }
    return {
      isStrictOfficial: true,
      allowedCoreIds: ['cream', 'grey', 'white'],
      allowedSolidHexes: ['#F5F1E6', '#EDEDED', '#FFFFFF'],
      allowCustomSolidColor: false,
      allowGradient: false,
      allowCustomImage: false,
      warningText:
        'UK passport, visa, and Railcard submissions expect plain cream, light grey, or white. Edited backgrounds may be rejected.'
    };
  }

  // Saudi Arabia presets
  if (cId === 'saudi-photo' || cId === 'saudi-evisa' || cId === 'saudi-iqama') {
    if (opts.saudiPresetId === 'saudi_cv_jobs') {
      return {
        isStrictOfficial: false,
        allowedCoreIds: ['white', 'lightblue', 'darkblue', 'grey'],
        allowedSolidHexes: null,
        allowCustomSolidColor: true,
        allowGradient: true,
        allowCustomImage: true,
        warningText: null
      };
    }
    return {
      isStrictOfficial: true,
      allowedCoreIds: ['white'],
      allowedSolidHexes: ['#FFFFFF'],
      allowCustomSolidColor: false,
      allowGradient: false,
      allowCustomImage: false,
      warningText:
        'Saudi eVisa, Nusuk, Iqama, and Study in Saudi forms expect a plain white background. Edited photos may be rejected.'
    };
  }

  // Pakistan presets
  if (cId === 'pakistan-photo') {
    if (opts.pakistanPresetId === 'pak_passport_print' || opts.pakistanPresetId === 'dgip_passport') {
      return {
        isStrictOfficial: true,
        allowedCoreIds: ['white'],
        allowedSolidHexes: ['#FFFFFF'],
        allowCustomSolidColor: false,
        allowGradient: false,
        allowCustomImage: false,
        warningText:
          'Passport and DGIP submissions expect a plain white background. Edited photos may be rejected.'
      };
    }
    if (opts.pakistanPresetId === 'fpsc_css' || opts.pakistanPresetId === 'ppsc') {
      return {
        isStrictOfficial: true,
        allowedCoreIds: ['white', 'lightblue', 'blue'],
        allowedSolidHexes: ['#FFFFFF', '#D6EAF8', '#2563EB'],
        allowCustomSolidColor: false,
        allowGradient: false,
        allowCustomImage: false,
        warningText:
          'Use plain white or light blue per your exam advertisement. Edited backgrounds may be rejected.'
      };
    }
  }

  // India presets
  if (cId === 'india-photo') {
    if (opts.indiaPresetId === 'passport_seva') {
      return {
        isStrictOfficial: true,
        allowedCoreIds: ['white'],
        allowedSolidHexes: ['#FFFFFF'],
        allowCustomSolidColor: false,
        allowGradient: false,
        allowCustomImage: false,
        warningText:
          'Passport Seva expects a plain white background without filters or background changes.'
      };
    }
    if (opts.effectiveEditingOffDefault) {
      return {
        isStrictOfficial: true,
        allowedCoreIds: ['white', 'offwhite'],
        allowedSolidHexes: ['#FFFFFF', '#F8FAFC'],
        allowCustomSolidColor: false,
        allowGradient: false,
        allowCustomImage: false,
        warningText:
          'Use a plain white or light background per the current exam notice. Edited photos may be rejected.'
      };
    }
  }

  // Default relaxed for Student / University / CV / non-official presets
  return {
    isStrictOfficial: Boolean(opts.effectiveEditingOffDefault),
    allowedCoreIds: ['white', 'lightblue', 'darkblue', 'grey'],
    allowedSolidHexes: null,
    allowCustomSolidColor: !opts.effectiveEditingOffDefault,
    allowGradient: !opts.effectiveEditingOffDefault,
    allowCustomImage: !opts.effectiveEditingOffDefault,
    warningText: opts.effectiveEditingOffDefault
      ? 'Check your portal notice before changing the background. Edited photos may be rejected.'
      : null
  };
}

/**
 * Check if a hex colour is permitted under the active preset policy.
 */
export function isHexAllowedByPolicy(hex: string | null, policy: PresetBackgroundPolicy): boolean {
  if (!policy.isStrictOfficial || !policy.allowedSolidHexes) return true;
  if (!hex) return false;
  const norm = normalizeHexColor(hex);
  if (!norm) return false;
  return policy.allowedSolidHexes.includes(norm);
}

/**
 * Build the 4, 6, or 8 preview options for the Background Studio grid.
 */
export function buildBackgroundPreviewOptions(params: {
  policy: PresetBackgroundPolicy;
  previewCount: PreviewCountOption;
  savedColors: string[];
  recentColors: string[];
  gradientConfig?: StudioGradientConfig;
  hasCustomImage?: boolean;
}): BackgroundPreviewOption[] {
  const { policy, previewCount, savedColors, recentColors, gradientConfig, hasCustomImage } = params;

  const allStandard: BackgroundPreviewOption[] = [
    ...CORE_BACKGROUND_OPTIONS,
    ...EXTRA_BACKGROUND_OPTIONS
  ];

  if (policy.isStrictOfficial && policy.allowedSolidHexes) {
    const allowed: BackgroundPreviewOption[] = [];
    for (const opt of allStandard) {
      if (opt.hex && policy.allowedSolidHexes.includes(opt.hex)) {
        allowed.push(opt);
      }
    }
    return allowed.slice(0, previewCount);
  }

  const out: BackgroundPreviewOption[] = [...CORE_BACKGROUND_OPTIONS];

  if (previewCount >= 6) {
    out.push(EXTRA_BACKGROUND_OPTIONS[0]); // Plain Cream
    out.push(EXTRA_BACKGROUND_OPTIONS[1]); // Royal Blue
  }

  if (previewCount >= 8) {
    if (gradientConfig) {
      out.push({
        id: `gradient:${gradientConfig.id}`,
        label: gradientConfig.label,
        hex: gradientConfig.outerHex,
        bgColorType: 'custom',
        mode: 'gradient',
        gradient: gradientConfig,
        group: 'special'
      });
    } else {
      out.push(EXTRA_BACKGROUND_OPTIONS[2]);
    }
    if (hasCustomImage) {
      out.push({
        id: 'custom_image',
        label: 'Custom Photo',
        hex: null,
        bgColorType: 'custom',
        mode: 'image',
        group: 'special'
      });
    } else {
      out.push(EXTRA_BACKGROUND_OPTIONS[5]); // Transparent
    }
  }

  for (const hex of savedColors) {
    if (out.length >= previewCount) break;
    if (!out.some((o) => o.hex === hex)) {
      out.push({
        id: `saved:${hex}`,
        label: hex,
        hex,
        bgColorType: 'custom',
        mode: 'solid',
        group: 'saved'
      });
    }
  }

  for (const hex of recentColors) {
    if (out.length >= previewCount) break;
    if (!out.some((o) => o.hex === hex)) {
      out.push({
        id: `recent:${hex}`,
        label: hex,
        hex,
        bgColorType: 'custom',
        mode: 'solid',
        group: 'recent'
      });
    }
  }

  return out.slice(0, previewCount);
}

export interface StoredBackgroundColors {
  recent: string[];
  saved: string[];
}

export function loadStoredBackgroundColors(): StoredBackgroundColors {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { recent: [], saved: [] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { recent: [], saved: [] };
    const parsed = JSON.parse(raw) as Partial<StoredBackgroundColors>;
    const recent = Array.isArray(parsed.recent)
      ? parsed.recent
          .map((c) => (typeof c === 'string' ? normalizeHexColor(c) : null))
          .filter((c): c is string => Boolean(c))
          .slice(0, MAX_RECENT_COLORS)
      : [];
    const saved = Array.isArray(parsed.saved)
      ? parsed.saved
          .map((c) => (typeof c === 'string' ? normalizeHexColor(c) : null))
          .filter((c): c is string => Boolean(c))
          .slice(0, MAX_SAVED_COLORS)
      : [];
    return { recent, saved };
  } catch {
    return { recent: [], saved: [] };
  }
}

export function saveStoredBackgroundColors(data: StoredBackgroundColors): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        recent: data.recent.slice(0, MAX_RECENT_COLORS),
        saved: data.saved.slice(0, MAX_SAVED_COLORS)
      })
    );
  } catch {
    /* ignore storage quota errors */
  }
}

export function pushRecentColorList(list: string[], hex: string): string[] {
  const norm = normalizeHexColor(hex);
  if (!norm) return list;
  const deduped = [norm, ...list.filter((c) => c !== norm)];
  return deduped.slice(0, MAX_RECENT_COLORS);
}

export function toggleSavedColorList(list: string[], hex: string): string[] {
  const norm = normalizeHexColor(hex);
  if (!norm) return list;
  if (list.includes(norm)) {
    return list.filter((c) => c !== norm);
  }
  return [norm, ...list].slice(0, MAX_SAVED_COLORS);
}

/**
 * Paint a solid hex colour, soft studio gradient, or cover-fitted custom image
 * onto a canvas 2D context. Used by preview thumbnails, split compare, StudioCanvas,
 * and final export composition.
 */
export function paintBackdropOnContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  spec: BackgroundBackdropSpec,
  forceOpaqueWhite: boolean = false
): void {
  if (spec.mode === 'gradient' && spec.gradient) {
    const g = spec.gradient;
    if (g.style === 'radial') {
      const cx = width * 0.5;
      const cy = height * 0.38;
      const r = Math.max(width, height) * 0.72;
      const grad = ctx.createRadialGradient(cx, cy, width * 0.05, cx, cy, r);
      grad.addColorStop(0, g.innerHex);
      grad.addColorStop(1, g.outerHex);
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, g.innerHex);
      grad.addColorStop(1, g.outerHex);
      ctx.fillStyle = grad;
    }
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (spec.mode === 'image' && spec.customImage) {
    const bgImg = spec.customImage;
    const iw = bgImg.naturalWidth || bgImg.width;
    const ih = bgImg.naturalHeight || bgImg.height;
    if (iw > 0 && ih > 0) {
      const imgAspect = iw / ih;
      const targetAspect = width / Math.max(1, height);
      let sw = iw;
      let sh = ih;
      let sx = 0;
      let sy = 0;
      if (imgAspect > targetAspect) {
        sw = ih * targetAspect;
        sx = (iw - sw) / 2;
      } else {
        sh = iw / targetAspect;
        sy = (ih - sh) / 2;
      }
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, width, height);
      return;
    }
  }

  if (spec.solidHex) {
    ctx.fillStyle = spec.solidHex;
    ctx.fillRect(0, 0, width, height);
  } else if (forceOpaqueWhite) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }
}

export interface PreviewRenderExtras {
  photoTransform?: PhotoTransformSettings;
  softLight?: SoftLightSettings;
  faceMetrics?: FaceMetrics | null;
  photoAdjust?: PhotoAdjustSettings;
}

function drawImageHighQuality(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement | HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  let curW = Math.round(sw);
  let curH = Math.round(sh);
  if (curW > dw * 2.2 && curH > dh * 2.2 && dw >= 16 && dh >= 16 && typeof document !== 'undefined') {
    let stepCanvas = document.createElement('canvas');
    let nextW = Math.max(Math.round(dw), Math.round(curW * 0.5));
    let nextH = Math.max(Math.round(dh), Math.round(curH * 0.5));
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const sCtx = stepCanvas.getContext('2d');
    if (sCtx) {
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'high';
      sCtx.drawImage(source, sx, sy, sw, sh, 0, 0, nextW, nextH);
      curW = nextW;
      curH = nextH;

      while (curW > dw * 2.2 && curH > dh * 2.2) {
        nextW = Math.max(Math.round(dw), Math.round(curW * 0.5));
        nextH = Math.max(Math.round(dh), Math.round(curH * 0.5));
        const nextCanvas = document.createElement('canvas');
        nextCanvas.width = nextW;
        nextCanvas.height = nextH;
        const nCtx = nextCanvas.getContext('2d');
        if (!nCtx) break;
        nCtx.imageSmoothingEnabled = true;
        nCtx.imageSmoothingQuality = 'high';
        nCtx.drawImage(stepCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
        stepCanvas = nextCanvas;
        curW = nextW;
        curH = nextH;
      }

      ctx.drawImage(stepCanvas, 0, 0, curW, curH, dx, dy, dw, dh);
      return;
    }
  }

  ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Build a crisp masked subject layer at exact backing resolution (displayed size * DPR)
 * from the original photo (sharp RGB) and the current mask canvas (cutout alpha).
 * Does not modify the mask or export pipeline.
 */
function renderMaskedSubjectLayer(
  cW: number,
  cH: number,
  cutoutOrOrig: HTMLCanvasElement | HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  crop: CropTransform,
  extras?: PreviewRenderExtras,
  originalPhoto?: HTMLImageElement | HTMLCanvasElement | null
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const layer = document.createElement('canvas');
  layer.width = cW;
  layer.height = cH;
  const lCtx = layer.getContext('2d');
  if (!lCtx) return null;

  const rotateTotal =
    (crop.rotation || 0) +
    (extras?.photoTransform?.rotateDeg || 0) +
    (extras?.photoTransform?.straightenDeg || 0);
  const flipX = Boolean(extras?.photoTransform?.flipX);

  const srcW =
    cutoutOrOrig instanceof HTMLImageElement
      ? cutoutOrOrig.naturalWidth || cutoutOrOrig.width
      : cutoutOrOrig.width;
  const srcH =
    cutoutOrOrig instanceof HTMLImageElement
      ? cutoutOrOrig.naturalHeight || cutoutOrOrig.height
      : cutoutOrOrig.height;
  if (srcW <= 0 || srcH <= 0) return null;

  const canMaskOriginal =
    originalPhoto &&
    originalPhoto !== cutoutOrOrig &&
    cutoutOrOrig instanceof HTMLCanvasElement;

  lCtx.save();
  lCtx.imageSmoothingEnabled = true;
  lCtx.imageSmoothingQuality = 'high';
  if (Math.abs(rotateTotal) > 0.01 || flipX) {
    lCtx.translate(cW / 2, cH / 2);
    if (Math.abs(rotateTotal) > 0.01) lCtx.rotate((rotateTotal * Math.PI) / 180);
    if (flipX) lCtx.scale(-1, 1);
    lCtx.translate(-cW / 2, -cH / 2);
  }

  if (canMaskOriginal && originalPhoto) {
    const oW =
      originalPhoto instanceof HTMLImageElement
        ? originalPhoto.naturalWidth || originalPhoto.width
        : originalPhoto.width;
    const oH =
      originalPhoto instanceof HTMLImageElement
        ? originalPhoto.naturalHeight || originalPhoto.height
        : originalPhoto.height;
    if (oW > 0 && oH > 0) {
      const origRect = computeCropSourceRect(oW, oH, targetWidth, targetHeight, crop);
      const maskRect = computeCropSourceRect(srcW, srcH, targetWidth, targetHeight, crop);
      drawImageHighQuality(lCtx, originalPhoto, origRect.sx, origRect.sy, origRect.sw, origRect.sh, 0, 0, cW, cH);
      lCtx.globalCompositeOperation = 'destination-in';
      drawImageHighQuality(lCtx, cutoutOrOrig, maskRect.sx, maskRect.sy, maskRect.sw, maskRect.sh, 0, 0, cW, cH);
      lCtx.globalCompositeOperation = 'source-over';
      lCtx.restore();
      return layer;
    }
  }

  const rect = computeCropSourceRect(srcW, srcH, targetWidth, targetHeight, crop);
  drawImageHighQuality(lCtx, cutoutOrOrig, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, cW, cH);
  lCtx.restore();
  return layer;
}

/**
 * Render a sharp portrait thumbnail onto a target preview canvas preserving
 * crop, brush mask (cutoutCanvas), straighten/rotate/flip, and light edits.
 */
export function renderThumbnailPreviewCanvas(
  canvas: HTMLCanvasElement,
  cutoutOrOrig: HTMLCanvasElement | HTMLImageElement,
  spec: BackgroundBackdropSpec,
  targetWidth: number,
  targetHeight: number,
  crop: CropTransform,
  extras?: PreviewRenderExtras,
  splitRightSpec?: BackgroundBackdropSpec,
  splitPct?: number,
  originalPhoto?: HTMLImageElement | HTMLCanvasElement | null
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cW = canvas.width;
  const cH = canvas.height;
  if (cW <= 0 || cH <= 0) return;

  ctx.clearRect(0, 0, cW, cH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  paintBackdropOnContext(ctx, cW, cH, spec, false);

  if (splitRightSpec && typeof splitPct === 'number') {
    const splitX = Math.round((clampSplitPercent(splitPct) / 100) * cW);
    ctx.save();
    ctx.beginPath();
    ctx.rect(splitX, 0, cW - splitX, cH);
    ctx.clip();
    ctx.clearRect(splitX, 0, cW - splitX, cH);
    paintBackdropOnContext(ctx, cW, cH, splitRightSpec, false);
    ctx.restore();
  }

  const maskedLayer = renderMaskedSubjectLayer(
    cW,
    cH,
    cutoutOrOrig,
    targetWidth,
    targetHeight,
    crop,
    extras,
    originalPhoto
  );
  if (maskedLayer) {
    ctx.drawImage(maskedLayer, 0, 0, cW, cH);
  }

  if (extras?.softLight?.enabled && extras.softLight.strength > 0) {
    try {
      const imgData = ctx.getImageData(0, 0, cW, cH);
      const fixed = applySoftLightFixToRgba(
        imgData.data,
        cW,
        cH,
        extras.softLight,
        extras.faceMetrics ?? null
      );
      imgData.data.set(fixed);
      ctx.putImageData(imgData, 0, 0);
    } catch {
      /* ignore */
    }
  }

  if (extras?.photoAdjust && hasActiveAdjustments(extras.photoAdjust)) {
    try {
      const imgData = ctx.getImageData(0, 0, cW, cH);
      const adjusted = applyPhotoAdjustmentsToRgba(imgData.data, cW, cH, extras.photoAdjust);
      imgData.data.set(adjusted);
      ctx.putImageData(imgData, 0, 0);
    } catch {
      /* ignore */
    }
  }
}
