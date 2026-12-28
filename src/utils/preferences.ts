import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';

export const PREFS_STORAGE_KEY = 'stampsizephoto_prefs_v1';

/**
 * Only lightweight UI preferences are persisted in localStorage.
 * Photos, blobs, masks, and personal names/dates are NEVER saved.
 */
export interface StudioPreferences {
  bgColor: BgColorType;
  customColor: string;
  selectedPreset: PresetSizeId;
  customWidth: number;
  customHeight: number;
  customUnit: 'mm' | 'cm' | 'inch' | 'px';
  downloadPreset: DownloadPreset;
  customTargetKb: number;
}

const VALID_BG: BgColorType[] = ['transparent', 'white', 'lightblue', 'blue', 'red', 'pink', 'custom'];
const VALID_SIZE: PresetSizeId[] = ['original', 'stamp', 'passport', 'us_visa', 'custom'];
const VALID_UNITS = ['mm', 'cm', 'inch', 'px'] as const;
const VALID_DL: DownloadPreset[] = ['high_png', 'std_jpg', 'std_webp', 'under_50kb', 'custom_kb'];

export function loadStudioPreferences(): Partial<StudioPreferences> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<StudioPreferences> = {};

    if (VALID_BG.includes(parsed.bgColor as BgColorType)) out.bgColor = parsed.bgColor as BgColorType;
    if (typeof parsed.customColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.customColor)) {
      out.customColor = parsed.customColor;
    }
    if (VALID_SIZE.includes(parsed.selectedPreset as PresetSizeId)) {
      out.selectedPreset = parsed.selectedPreset as PresetSizeId;
    }
    if (typeof parsed.customWidth === 'number' && parsed.customWidth > 0 && parsed.customWidth <= 5000) {
      out.customWidth = parsed.customWidth;
    }
    if (typeof parsed.customHeight === 'number' && parsed.customHeight > 0 && parsed.customHeight <= 5000) {
      out.customHeight = parsed.customHeight;
    }
    if (VALID_UNITS.includes(parsed.customUnit as (typeof VALID_UNITS)[number])) {
      out.customUnit = parsed.customUnit as 'mm' | 'cm' | 'inch' | 'px';
    }
    if (VALID_DL.includes(parsed.downloadPreset as DownloadPreset)) {
      out.downloadPreset = parsed.downloadPreset as DownloadPreset;
    }
    if (typeof parsed.customTargetKb === 'number' && parsed.customTargetKb >= 5 && parsed.customTargetKb <= 10240) {
      out.customTargetKb = parsed.customTargetKb;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveStudioPreferences(prefs: StudioPreferences): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}
