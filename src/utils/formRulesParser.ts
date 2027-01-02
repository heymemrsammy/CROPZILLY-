import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';
import type { ExportFormatType } from './usPhotoPresets';
import type { PresetBackgroundPolicy } from './backgroundStudio';
import { STANDARD_SIZES } from './photoSizes';

export type RuleSizeUnit = 'mm' | 'cm' | 'inch' | 'px';

export interface ParsedSizeRule {
  presetId: PresetSizeId;
  width: number;
  height: number;
  unit: RuleSizeUnit;
  label: string;
  matchedText: string;
}

export interface ParsedFileSizeRule {
  minKb: number | null;
  maxKb: number;
  label: string;
  matchedText: string;
}

export interface ParsedFormatRule {
  format: ExportFormatType;
  label: string;
  matchedText: string;
}

export interface ParsedBackgroundRule {
  hex: string | null; // null means transparent
  bgColorType: BgColorType;
  label: string;
  matchedText: string;
}

export interface ParsedFormRules {
  input: string;
  size: ParsedSizeRule | null;
  fileSize: ParsedFileSizeRule | null;
  format: ParsedFormatRule | null;
  background: ParsedBackgroundRule | null;
  unrecognized: string[];
  hasAnyMatch: boolean;
}

export interface FormRulesApplyPatch {
  selectedPreset?: PresetSizeId;
  customWidth?: number;
  customHeight?: number;
  customUnit?: RuleSizeUnit;
  exportFormat?: ExportFormatType;
  downloadPreset?: DownloadPreset;
  customTargetKb?: number;
  bgColor?: BgColorType;
  customColor?: string;
  backgroundFillMode?: 'solid';
  backgroundBlockedByPolicy?: boolean;
  appliedLabels: string[];
  skippedNotes: string[];
}

export const SAMPLE_FORM_RULE_SNIPPETS: { label: string; text: string }[] = [
  {
    label: 'Passport 35×45 mm',
    text: 'JPG, 35x45 mm, under 30 KB, white background'
  },
  {
    label: 'Job Portal Range',
    text: 'JPEG, 200x230 px, 20-50 KB, light blue background'
  },
  {
    label: 'US Visa 2×2 in',
    text: '2x2 inch, max 240 KB, JPEG, off white background, no glasses'
  },
  {
    label: 'Stamp Size',
    text: 'Stamp size, PNG, under 100 KB, sky blue background'
  }
];

interface ColourEntry {
  names: string[];
  hex: string | null;
  bgColorType: BgColorType;
  label: string;
}

// Ordered from most specific (multi-word) to general so "light blue" beats "blue".
const COLOUR_DICTIONARY: ColourEntry[] = [
  { names: ['off white', 'off-white', 'ivory white'], hex: '#F8FAFC', bgColorType: 'custom', label: 'Off White' },
  { names: ['light blue', 'pale blue', 'baby blue', 'soft blue'], hex: '#D6EAF8', bgColorType: 'lightblue', label: 'Light Blue' },
  { names: ['sky blue'], hex: '#BAE6FD', bgColorType: 'custom', label: 'Sky Blue' },
  { names: ['royal blue'], hex: '#1D4ED8', bgColorType: 'custom', label: 'Royal Blue' },
  { names: ['dark blue', 'deep blue', 'navy blue', 'navy'], hex: '#1E3A8A', bgColorType: 'custom', label: 'Dark Blue' },
  { names: ['light grey', 'light gray'], hex: '#E5E7EB', bgColorType: 'custom', label: 'Light Grey' },
  { names: ['dark grey', 'dark gray', 'charcoal'], hex: '#374151', bgColorType: 'custom', label: 'Charcoal' },
  { names: ['plain white', 'pure white', 'solid white', 'white'], hex: '#FFFFFF', bgColorType: 'white', label: 'White' },
  { names: ['blue'], hex: '#2563EB', bgColorType: 'blue', label: 'Blue' },
  { names: ['grey', 'gray'], hex: '#E5E7EB', bgColorType: 'custom', label: 'Grey' },
  { names: ['cream', 'beige'], hex: '#FEF3C7', bgColorType: 'custom', label: 'Cream' },
  { names: ['mint'], hex: '#D1FAE5', bgColorType: 'custom', label: 'Mint' },
  { names: ['sage'], hex: '#E2ECE9', bgColorType: 'custom', label: 'Sage' },
  { names: ['peach'], hex: '#FFEDD5', bgColorType: 'custom', label: 'Peach' },
  { names: ['pink'], hex: '#F8B4B4', bgColorType: 'pink', label: 'Pink' },
  { names: ['lavender'], hex: '#EDE9FE', bgColorType: 'custom', label: 'Lavender' },
  { names: ['maroon'], hex: '#7F1D1D', bgColorType: 'custom', label: 'Maroon' },
  { names: ['red'], hex: '#DC2626', bgColorType: 'red', label: 'Red' },
  { names: ['black'], hex: '#0F172A', bgColorType: 'custom', label: 'Black' },
  { names: ['transparent', 'no background', 'clear background'], hex: null, bgColorType: 'transparent', label: 'Transparent' }
];

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'or', 'the', 'of', 'for', 'to', 'in', 'on', 'at', 'with',
  'by', 'as', 'is', 'be', 'must', 'should', 'need', 'needs', 'photo', 'photograph',
  'image', 'picture', 'file', 'size', 'format', 'type', 'background', 'bg', 'backdrop',
  'color', 'colour', 'plain', 'solid', 'only', 'max', 'maximum', 'min', 'minimum',
  'under', 'below', 'less', 'than', 'upto', 'up', 'limit', 'kb', 'mb', 'px', 'mm', 'cm',
  'in', 'inch', 'inches', 'between', 'from', 'around', 'about', 'not', 'exceed',
  'exceeding', 'smaller', 'dimension', 'dimensions', 'width', 'height', 'x'
]);

function maskSpan(mask: boolean[], start: number, end: number): void {
  for (let i = Math.max(0, start); i < Math.min(mask.length, end); i += 1) {
    mask[i] = true;
  }
}

function normalizeUnit(raw: string): RuleSizeUnit {
  const lower = raw.toLowerCase();
  if (lower === 'mm' || lower === 'millimeter' || lower === 'millimeters' || lower === 'millimetre' || lower === 'millimetres') {
    return 'mm';
  }
  if (lower === 'cm' || lower === 'centimeter' || lower === 'centimeters' || lower === 'centimetre' || lower === 'centimetres') {
    return 'cm';
  }
  if (lower === 'px' || lower === 'pixel' || lower === 'pixels') {
    return 'px';
  }
  return 'inch';
}

function formatNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

function matchDimensions(input: string, mask: boolean[]): ParsedSizeRule | null {
  // 1) Explicit W x H + unit (e.g. "35x45 mm", "2 x 2 inch", "2\" x 2\"", "200 × 230 px")
  const explicitRe = /\b(\d+(?:\.\d+)?)\s*(?:"|in(?:ch(?:es)?)?|mm|cm|px)?\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(mm|cm|px|pixels?|millimet(?:er|re)s?|centimet(?:er|re)s?|inch(?:es)?|in|")\b/i;
  const m = explicitRe.exec(input);
  if (m) {
    const width = Number(m[1]);
    const height = Number(m[2]);
    const unit = normalizeUnit(m[3]);
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      maskSpan(mask, m.index, m.index + m[0].length);
      if (unit === 'mm' && Math.abs(width - 35) < 0.01 && Math.abs(height - 45) < 0.01) {
        return { presetId: 'passport', width: 35, height: 45, unit: 'mm', label: 'Passport (35 × 45 mm)', matchedText: m[0].trim() };
      }
      if (unit === 'cm' && Math.abs(width - 3.5) < 0.01 && Math.abs(height - 4.5) < 0.01) {
        return { presetId: 'passport', width: 35, height: 45, unit: 'mm', label: 'Passport (35 × 45 mm)', matchedText: m[0].trim() };
      }
      if (unit === 'mm' && Math.abs(width - 20) < 0.01 && Math.abs(height - 25) < 0.01) {
        return { presetId: 'stamp', width: 20, height: 25, unit: 'mm', label: 'Stamp Size (20 × 25 mm)', matchedText: m[0].trim() };
      }
      if (unit === 'cm' && Math.abs(width - 2) < 0.01 && Math.abs(height - 2.5) < 0.01) {
        return { presetId: 'stamp', width: 20, height: 25, unit: 'mm', label: 'Stamp Size (20 × 25 mm)', matchedText: m[0].trim() };
      }
      if (unit === 'inch' && Math.abs(width - 2) < 0.01 && Math.abs(height - 2) < 0.01) {
        return { presetId: 'us_visa', width: 2, height: 2, unit: 'inch', label: 'US / Visa (2 × 2 inch)', matchedText: m[0].trim() };
      }
      if (unit === 'px' && width === 600 && height === 600) {
        return { presetId: 'us_visa', width: 600, height: 600, unit: 'px', label: 'US / Visa (600 × 600 px)', matchedText: m[0].trim() };
      }
      return {
        presetId: 'custom',
        width,
        height,
        unit,
        label: `${formatNumber(width)} × ${formatNumber(height)} ${unit}`,
        matchedText: m[0].trim()
      };
    }
  }

  // 2) Named size presets
  const namedPatterns: { re: RegExp; presetId: PresetSizeId; width: number; height: number; unit: RuleSizeUnit; label: string }[] = [
    { re: /\bstamp\s*(?:size|photo)?\b/i, presetId: 'stamp', width: 20, height: 25, unit: 'mm', label: 'Stamp Size (20 × 25 mm)' },
    { re: /\b(?:us\s*visa|ds-?160|dv\s*lottery|2\s*by\s*2\s*inch(?:es)?)\b/i, presetId: 'us_visa', width: 2, height: 2, unit: 'inch', label: 'US / Visa (2 × 2 inch)' },
    { re: /\bpassport\s*(?:size|photo)?\b/i, presetId: 'passport', width: 35, height: 45, unit: 'mm', label: 'Passport (35 × 45 mm)' }
  ];
  for (const pat of namedPatterns) {
    const nm = pat.re.exec(input);
    if (nm) {
      maskSpan(mask, nm.index, nm.index + nm[0].length);
      return {
        presetId: pat.presetId,
        width: pat.width,
        height: pat.height,
        unit: pat.unit,
        label: pat.label,
        matchedText: nm[0].trim()
      };
    }
  }

  return null;
}

function toKb(value: number, unit: string): number {
  return unit.toLowerCase() === 'mb' ? Math.round(value * 1024) : Math.round(value);
}

function matchFileSize(input: string, mask: boolean[]): ParsedFileSizeRule | null {
  // Range: "between 20 and 50 KB" or "20-50 KB" or "20 to 50 KB"
  const rangeRe = /\b(?:between\s+)?(\d+(?:\.\d+)?)\s*(kb|mb)?\s*(?:-|–|—|to|and)\s*(\d+(?:\.\d+)?)\s*(kb|mb)\b/i;
  const rm = rangeRe.exec(input);
  if (rm) {
    const unitB = rm[4];
    const unitA = rm[2] || unitB;
    const minKb = Math.max(1, toKb(Number(rm[1]), unitA));
    const maxKb = Math.max(minKb, toKb(Number(rm[3]), unitB));
    maskSpan(mask, rm.index, rm.index + rm[0].length);
    return {
      minKb,
      maxKb,
      label: `${minKb}–${maxKb} KB`,
      matchedText: rm[0].trim()
    };
  }

  // Max / under / up to: "under 30 KB", "max 240 KB", "<= 50 KB", "1 MB max", "30 KB limit"
  const maxPrefixRe = /\b(?:(?:under|below|max(?:imum)?|up\s*to|less\s*than|not\s*(?:more\s*than|exceed(?:ing)?)|smaller\s*than)\s*)?(?:<=|<|≤)?\s*(\d+(?:\.\d+)?)\s*(kb|mb)(?:\s*(?:max(?:imum)?|limit|or\s*less|size))?\b/i;
  const mm = maxPrefixRe.exec(input);
  if (mm) {
    const maxKb = Math.max(1, toKb(Number(mm[1]), mm[2]));
    maskSpan(mask, mm.index, mm.index + mm[0].length);
    return {
      minKb: null,
      maxKb,
      label: `Under ${maxKb} KB`,
      matchedText: mm[0].trim()
    };
  }

  return null;
}

function matchFormat(input: string, mask: boolean[]): ParsedFormatRule | null {
  const re = /\b(jpe?g|png|webp|pdf)(?:\s*format|\s*file)?\b/i;
  const m = re.exec(input);
  if (!m) return null;
  const raw = m[1].toLowerCase();
  maskSpan(mask, m.index, m.index + m[0].length);
  if (raw === 'jpg' || raw === 'jpeg') {
    return { format: 'jpg', label: 'JPG', matchedText: m[0].trim() };
  }
  if (raw === 'png') {
    return { format: 'png', label: 'PNG', matchedText: m[0].trim() };
  }
  if (raw === 'webp') {
    return { format: 'webp', label: 'WebP', matchedText: m[0].trim() };
  }
  return { format: 'pdf', label: 'PDF', matchedText: m[0].trim() };
}

function expandShortHex(hex: string): string {
  const clean = hex.replace('#', '').toUpperCase();
  if (clean.length === 3) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`;
  }
  return `#${clean}`;
}

function matchBackground(input: string, mask: boolean[]): ParsedBackgroundRule | null {
  // 1) Explicit hex code (#FFF or #D6EAF8)
  const hexRe = /(#[0-9a-f]{6}|#[0-9a-f]{3})\b(?:\s*(?:background|backdrop|bg|colou?r))?/i;
  const hm = hexRe.exec(input);
  if (hm) {
    const normalizedHex = expandShortHex(hm[1]);
    maskSpan(mask, hm.index, hm.index + hm[0].length);
    return {
      hex: normalizedHex,
      bgColorType: normalizedHex === '#FFFFFF' ? 'white' : 'custom',
      label: normalizedHex,
      matchedText: hm[0].trim()
    };
  }

  // 2) Named colours
  for (const entry of COLOUR_DICTIONARY) {
    for (const name of entry.names) {
      const escaped = name.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      const re = new RegExp(`(?:\\b(?:plain|solid|pure|clear)\\s+)?\\b${escaped}\\b(?:\\s*(?:background|backdrop|bg|colou?r))?`, 'i');
      const m = re.exec(input);
      if (m) {
        maskSpan(mask, m.index, m.index + m[0].length);
        return {
          hex: entry.hex,
          bgColorType: entry.bgColorType,
          label: entry.label,
          matchedText: m[0].trim()
        };
      }
    }
  }

  return null;
}

function extractUnrecognizedClauses(input: string, mask: boolean[]): string[] {
  let remaining = '';
  for (let i = 0; i < input.length; i += 1) {
    remaining += mask[i] ? ' ' : input[i];
  }

  const parts = remaining
    .split(/[,;\n/|]+|\.(?=\s|$)/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .map((part) => part.replace(/^[-–—:()[\]]+|[-–—:()[\]]+$/g, '').trim())
    .filter(Boolean);

  const unique: string[] = [];
  const seen = new Set<string>();

  for (const part of parts) {
    const words = part
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    const hasMeaningfulWord = words.some((w) => !STOP_WORDS.has(w) && w.length >= 2);
    if (!hasMeaningfulWord) continue;
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(part);
  }

  return unique;
}

export function parseFormRulesText(rawInput: string): ParsedFormRules {
  const input = (rawInput || '').trim();
  if (!input) {
    return {
      input: '',
      size: null,
      fileSize: null,
      format: null,
      background: null,
      unrecognized: [],
      hasAnyMatch: false
    };
  }

  const mask = new Array<boolean>(input.length).fill(false);

  const size = matchDimensions(input, mask);
  const fileSize = matchFileSize(input, mask);
  const format = matchFormat(input, mask);
  const background = matchBackground(input, mask);
  const unrecognized = extractUnrecognizedClauses(input, mask);

  return {
    input,
    size,
    fileSize,
    format,
    background,
    unrecognized,
    hasAnyMatch: Boolean(size || fileSize || format || background)
  };
}

export function buildApplyPatchFromParsedRules(
  parsed: ParsedFormRules,
  policy: PresetBackgroundPolicy
): FormRulesApplyPatch {
  const patch: FormRulesApplyPatch = {
    appliedLabels: [],
    skippedNotes: []
  };

  if (parsed.size) {
    patch.selectedPreset = parsed.size.presetId;
    if (parsed.size.presetId === 'custom') {
      patch.customWidth = parsed.size.width;
      patch.customHeight = parsed.size.height;
      patch.customUnit = parsed.size.unit;
    } else {
      const std = STANDARD_SIZES.find((s) => s.id === parsed.size!.presetId);
      if (std && std.widthMm > 0) {
        patch.customWidth = parsed.size.width;
        patch.customHeight = parsed.size.height;
        patch.customUnit = parsed.size.unit;
      }
    }
    patch.appliedLabels.push(`Size: ${parsed.size.label}`);
  }

  if (parsed.format) {
    patch.exportFormat = parsed.format.format;
    patch.appliedLabels.push(`Format: ${parsed.format.label}`);
  }

  if (parsed.fileSize) {
    patch.downloadPreset = 'custom_kb';
    patch.customTargetKb = Math.min(2048, Math.max(5, parsed.fileSize.maxKb));
    patch.appliedLabels.push(`Target: ${patch.customTargetKb} KB max`);
  }

  if (parsed.background) {
    if (policy.isStrictOfficial) {
      patch.backgroundBlockedByPolicy = true;
      patch.skippedNotes.push('Background kept as required by this official preset.');
    } else {
      patch.backgroundFillMode = 'solid';
      if (parsed.background.bgColorType === 'transparent') {
        patch.bgColor = 'transparent';
      } else if (parsed.background.bgColorType === 'custom' && parsed.background.hex) {
        patch.bgColor = 'custom';
        patch.customColor = parsed.background.hex;
      } else {
        patch.bgColor = parsed.background.bgColorType;
        if (parsed.background.hex) patch.customColor = parsed.background.hex;
      }
      patch.appliedLabels.push(`Background: ${parsed.background.label}`);
    }
  }

  return patch;
}
