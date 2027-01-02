import type { PresetSizeId } from '../types';
import { STANDARD_SIZES } from './photoSizes';

// ISO/IEC 7810 ID-1 (standard bank / national ID card)
export const ID_CARD_WIDTH_MM = 85.6;
export const ID_CARD_HEIGHT_MM = 53.98;

// Standard CSS reference pixel density (96 px per inch)
export const DEFAULT_CSS_PX_PER_MM = 96 / 25.4;

export const MIN_PX_PER_MM = 1.5;
export const MAX_PX_PER_MM = 12;

export const SCREEN_CAL_STORAGE_KEY = 'cz_screen_cal_v1';

export interface PhysicalPhotoSize {
  widthMm: number;
  heightMm: number;
  label: string;
  isEstimated: boolean;
  note: string | null;
}

export interface DisplayedPhysicalBox {
  widthPx: number;
  heightPx: number;
  overflowsContainer: boolean;
}

export function clampPxPerMm(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_CSS_PX_PER_MM;
  return Math.min(MAX_PX_PER_MM, Math.max(MIN_PX_PER_MM, Number(value.toFixed(3))));
}

export function getCardSizePx(pxPerMm: number): { widthPx: number; heightPx: number } {
  const safe = clampPxPerMm(pxPerMm);
  return {
    widthPx: Math.round(ID_CARD_WIDTH_MM * safe),
    heightPx: Math.round(ID_CARD_HEIGHT_MM * safe)
  };
}

export function resolvePhotoPhysicalMm(
  presetId: PresetSizeId,
  customWidth: number,
  customHeight: number,
  customUnit: 'mm' | 'cm' | 'inch' | 'px',
  outputWidthPx: number,
  outputHeightPx: number
): PhysicalPhotoSize {
  if (presetId === 'custom') {
    const w = Number.isFinite(customWidth) && customWidth > 0 ? customWidth : 35;
    const h = Number.isFinite(customHeight) && customHeight > 0 ? customHeight : 45;
    if (customUnit === 'mm') {
      return {
        widthMm: w,
        heightMm: h,
        label: `${round1(w)} × ${round1(h)} mm`,
        isEstimated: false,
        note: null
      };
    }
    if (customUnit === 'cm') {
      return {
        widthMm: w * 10,
        heightMm: h * 10,
        label: `${round1(w * 10)} × ${round1(h * 10)} mm`,
        isEstimated: false,
        note: null
      };
    }
    if (customUnit === 'inch') {
      return {
        widthMm: w * 25.4,
        heightMm: h * 25.4,
        label: `${round1(w * 25.4)} × ${round1(h * 25.4)} mm`,
        isEstimated: false,
        note: null
      };
    }
    const estW = (w / 300) * 25.4;
    const estH = (h / 300) * 25.4;
    return {
      widthMm: estW,
      heightMm: estH,
      label: `${round1(estW)} × ${round1(estH)} mm`,
      isEstimated: true,
      note: 'Pixel-based size — estimated at 300 DPI print density.'
    };
  }

  const found = STANDARD_SIZES.find((s) => s.id === presetId);
  if (found && found.widthMm > 0 && found.heightMm > 0) {
    return {
      widthMm: found.widthMm,
      heightMm: found.heightMm,
      label: `${round1(found.widthMm)} × ${round1(found.heightMm)} mm`,
      isEstimated: false,
      note: null
    };
  }

  const safeWpx = Math.max(1, outputWidthPx);
  const safeHpx = Math.max(1, outputHeightPx);
  const estW = (safeWpx / 300) * 25.4;
  const estH = (safeHpx / 300) * 25.4;
  return {
    widthMm: estW,
    heightMm: estH,
    label: `${round1(estW)} × ${round1(estH)} mm`,
    isEstimated: true,
    note: 'Original photo has no fixed print size — estimated at 300 DPI.'
  };
}

export function computeDisplayedPhysicalBox(
  widthMm: number,
  heightMm: number,
  pxPerMm: number,
  maxContainerWidthPx: number
): DisplayedPhysicalBox {
  const safeScale = clampPxPerMm(pxPerMm);
  const widthPx = Math.max(1, Math.round(widthMm * safeScale));
  const heightPx = Math.max(1, Math.round(heightMm * safeScale));
  return {
    widthPx,
    heightPx,
    overflowsContainer: maxContainerWidthPx > 0 && widthPx > maxContainerWidthPx
  };
}

export interface RulerTick {
  mm: number;
  offsetPx: number;
  isMajor: boolean;
}

export function generateRulerTicks(lengthMm: number, pxPerMm: number): RulerTick[] {
  const safeScale = clampPxPerMm(pxPerMm);
  const maxMm = Math.max(0, Math.floor(lengthMm));
  const ticks: RulerTick[] = [];
  for (let mm = 0; mm <= maxMm; mm += 5) {
    ticks.push({
      mm,
      offsetPx: Number((mm * safeScale).toFixed(2)),
      isMajor: mm % 10 === 0
    });
  }
  return ticks;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function loadSavedPxPerMm(): number | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SCREEN_CAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { pxPerMm?: unknown };
    if (typeof parsed?.pxPerMm !== 'number' || !Number.isFinite(parsed.pxPerMm)) return null;
    return clampPxPerMm(parsed.pxPerMm);
  } catch {
    return null;
  }
}

export function savePxPerMm(pxPerMm: number): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(
      SCREEN_CAL_STORAGE_KEY,
      JSON.stringify({ pxPerMm: clampPxPerMm(pxPerMm), savedAt: Date.now() })
    );
    return true;
  } catch {
    return false;
  }
}

export function clearSavedPxPerMm(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.removeItem(SCREEN_CAL_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
