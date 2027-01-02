import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';
import type { ExportFormatType } from './usPhotoPresets';
import type { PresetBackgroundPolicy } from './backgroundStudio';
import { STANDARD_SIZES } from './photoSizes';

export const SHARE_PRESET_QUERY_PARAM = 'czpreset';
const MAX_ENCODED_LENGTH = 420;

export interface SharedPresetPayload {
  v: 1;
  p: PresetSizeId;
  w?: number;
  h?: number;
  u?: 'mm' | 'cm' | 'inch' | 'px';
  f?: ExportFormatType;
  kb?: number;
  bg?: BgColorType;
  hex?: string;
}

const VALID_PRESETS = new Set<PresetSizeId>(['original', 'stamp', 'passport', 'us_visa', 'custom']);
const VALID_UNITS = new Set<'mm' | 'cm' | 'inch' | 'px'>(['mm', 'cm', 'inch', 'px']);
const VALID_FORMATS = new Set<ExportFormatType>(['jpg', 'png', 'webp', 'pdf']);
const VALID_BG_TYPES = new Set<BgColorType>([
  'transparent',
  'white',
  'lightblue',
  'blue',
  'red',
  'pink',
  'custom'
]);
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary);
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export interface BuildSharedPresetInput {
  selectedPreset: PresetSizeId;
  customWidth: number;
  customHeight: number;
  customUnit: 'mm' | 'cm' | 'inch' | 'px';
  exportFormat: ExportFormatType;
  downloadPreset: DownloadPreset;
  customTargetKb: number;
  bgColor: BgColorType;
  customColor: string;
}

export function buildSharedPresetPayload(input: BuildSharedPresetInput): SharedPresetPayload {
  const payload: SharedPresetPayload = {
    v: 1,
    p: VALID_PRESETS.has(input.selectedPreset) ? input.selectedPreset : 'passport'
  };

  if (payload.p === 'custom') {
    const w = Number.isFinite(input.customWidth) && input.customWidth > 0 ? Math.min(4000, Number(input.customWidth.toFixed(2))) : 35;
    const h = Number.isFinite(input.customHeight) && input.customHeight > 0 ? Math.min(4000, Number(input.customHeight.toFixed(2))) : 45;
    payload.w = w;
    payload.h = h;
    payload.u = VALID_UNITS.has(input.customUnit) ? input.customUnit : 'mm';
  }

  if (VALID_FORMATS.has(input.exportFormat)) {
    payload.f = input.exportFormat;
  }

  if (input.downloadPreset === 'under_50kb') {
    payload.kb = 50;
  } else if (input.downloadPreset === 'custom_kb' && Number.isFinite(input.customTargetKb)) {
    payload.kb = Math.min(2048, Math.max(5, Math.round(input.customTargetKb)));
  }

  if (VALID_BG_TYPES.has(input.bgColor)) {
    payload.bg = input.bgColor;
    if (input.bgColor === 'custom' && HEX_RE.test(input.customColor.trim())) {
      payload.hex = input.customColor.trim().toUpperCase();
    }
  }

  return payload;
}

export function encodeSharedPreset(payload: SharedPresetPayload): string {
  // Explicitly whitelist only size, KB, format, and background fields — never any photo data.
  const safe: SharedPresetPayload = {
    v: 1,
    p: payload.p
  };
  if (payload.p === 'custom' && typeof payload.w === 'number' && typeof payload.h === 'number' && payload.u) {
    safe.w = payload.w;
    safe.h = payload.h;
    safe.u = payload.u;
  }
  if (payload.f) safe.f = payload.f;
  if (typeof payload.kb === 'number' && Number.isFinite(payload.kb)) {
    safe.kb = Math.min(2048, Math.max(5, Math.round(payload.kb)));
  }
  if (payload.bg) safe.bg = payload.bg;
  if (payload.bg === 'custom' && payload.hex && HEX_RE.test(payload.hex)) {
    safe.hex = payload.hex.toUpperCase();
  }
  return toBase64Url(JSON.stringify(safe));
}

export function decodeSharedPreset(encoded: string | null | undefined): SharedPresetPayload | null {
  if (!encoded || typeof encoded !== 'string') return null;
  const trimmed = encoded.trim();
  if (!trimmed || trimmed.length > MAX_ENCODED_LENGTH) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) return null;

  const jsonText = fromBase64Url(trimmed);
  if (!jsonText) return null;

  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return null;
  if (typeof obj.p !== 'string' || !VALID_PRESETS.has(obj.p as PresetSizeId)) return null;

  const out: SharedPresetPayload = {
    v: 1,
    p: obj.p as PresetSizeId
  };

  if (out.p === 'custom') {
    if (
      typeof obj.w !== 'number' ||
      typeof obj.h !== 'number' ||
      !Number.isFinite(obj.w) ||
      !Number.isFinite(obj.h) ||
      obj.w <= 0 ||
      obj.h <= 0 ||
      obj.w > 4000 ||
      obj.h > 4000 ||
      typeof obj.u !== 'string' ||
      !VALID_UNITS.has(obj.u as 'mm' | 'cm' | 'inch' | 'px')
    ) {
      return null;
    }
    out.w = Number(obj.w.toFixed(2));
    out.h = Number(obj.h.toFixed(2));
    out.u = obj.u as 'mm' | 'cm' | 'inch' | 'px';
  }

  if (typeof obj.f === 'string' && VALID_FORMATS.has(obj.f as ExportFormatType)) {
    out.f = obj.f as ExportFormatType;
  }

  if (typeof obj.kb === 'number' && Number.isFinite(obj.kb) && obj.kb >= 5 && obj.kb <= 2048) {
    out.kb = Math.round(obj.kb);
  }

  if (typeof obj.bg === 'string' && VALID_BG_TYPES.has(obj.bg as BgColorType)) {
    out.bg = obj.bg as BgColorType;
    if (out.bg === 'custom' && typeof obj.hex === 'string' && HEX_RE.test(obj.hex)) {
      out.hex = obj.hex.toUpperCase();
    } else if (out.bg === 'custom') {
      out.bg = 'white';
    }
  }

  return out;
}

export function buildSharePresetUrl(baseHref: string, payload: SharedPresetPayload): string {
  const url = new URL(baseHref);
  url.hash = '';
  url.searchParams.set(SHARE_PRESET_QUERY_PARAM, encodeSharedPreset(payload));
  return url.toString();
}

export function readSharedPresetFromSearch(search: string): SharedPresetPayload | null {
  try {
    const params = new URLSearchParams(search || '');
    return decodeSharedPreset(params.get(SHARE_PRESET_QUERY_PARAM));
  } catch {
    return null;
  }
}

export function describeSharedPreset(payload: SharedPresetPayload): {
  size: string;
  kb: string;
  format: string;
  background: string;
  swatchHex: string | null;
} {
  let size = 'Original';
  if (payload.p === 'custom' && payload.w && payload.h && payload.u) {
    size = `${payload.w} × ${payload.h} ${payload.u}`;
  } else {
    const std = STANDARD_SIZES.find((s) => s.id === payload.p);
    size = std ? std.dimensionsLabel === 'Full photo' ? 'Original size' : `${std.shortLabel} (${std.dimensionsLabel})` : payload.p;
  }

  const kb = typeof payload.kb === 'number' ? `Max ${payload.kb} KB` : 'Auto quality';
  const format = payload.f ? payload.f.toUpperCase() : 'Default';

  let background = 'White';
  let swatchHex: string | null = '#FFFFFF';
  switch (payload.bg) {
    case 'transparent':
      background = 'Transparent';
      swatchHex = null;
      break;
    case 'lightblue':
      background = 'Light Blue';
      swatchHex = '#D6EAF8';
      break;
    case 'blue':
      background = 'Blue';
      swatchHex = '#2563EB';
      break;
    case 'red':
      background = 'Red';
      swatchHex = '#DC2626';
      break;
    case 'pink':
      background = 'Pink';
      swatchHex = '#F8B4B4';
      break;
    case 'custom':
      background = payload.hex ?? '#FFFFFF';
      swatchHex = payload.hex ?? '#FFFFFF';
      break;
    case 'white':
    default:
      background = 'White';
      swatchHex = '#FFFFFF';
      break;
  }

  return { size, kb, format, background, swatchHex };
}

export function applySharedPresetSafetyNote(policy: PresetBackgroundPolicy, payload: SharedPresetPayload): string | null {
  if (policy.isStrictOfficial && payload.bg && payload.bg !== 'white') {
    return 'Background kept as required by this official preset.';
  }
  return null;
}
