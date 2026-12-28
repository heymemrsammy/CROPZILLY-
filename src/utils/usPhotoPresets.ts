import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';

export type UsPhotoPresetId =
  | 'ds160'
  | 'dv_lottery'
  | 'us_passport'
  | 'us_print'
  | 'student_linkedin';

export type ExportFormatType = 'jpg' | 'png' | 'webp' | 'pdf';

export interface UsPhotoPresetConfig {
  id: UsPhotoPresetId;
  label: string;
  shortLabel: string;
  badgeText: string;
  description: string;
  presetSizeId: PresetSizeId;
  defaultCustomWidth?: number;
  defaultCustomHeight?: number;
  defaultCustomUnit?: 'mm' | 'cm' | 'inch' | 'px';
  minWidthPx: number;
  maxWidthPx: number;
  minHeightPx: number;
  maxHeightPx: number;
  requireSquare: boolean;
  defaultBgColor: BgColorType;
  defaultDownloadPreset: DownloadPreset;
  defaultTargetKb: number;
  minKb?: number;
  maxKb?: number;
  allowedFormats: ExportFormatType[];
  editingOffByDefault: boolean;
  highlightPrintStudio?: boolean;
  allowCustomSizeControls?: boolean;
}

export const US_PHOTO_PRESETS: UsPhotoPresetConfig[] = [
  {
    id: 'ds160',
    label: 'US Visa / DS-160',
    shortLabel: 'Visa / DS-160',
    badgeText: '600–1200 px JPG • Max 240 KB',
    description: 'Square JPEG from 600×600 up to 1200×1200 px, 240 KB max.',
    presetSizeId: 'custom',
    defaultCustomWidth: 600,
    defaultCustomHeight: 600,
    defaultCustomUnit: 'px',
    minWidthPx: 600,
    maxWidthPx: 1200,
    minHeightPx: 600,
    maxHeightPx: 1200,
    requireSquare: true,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 240,
    maxKb: 240,
    allowedFormats: ['jpg'],
    editingOffByDefault: true,
    allowCustomSizeControls: true
  },
  {
    id: 'dv_lottery',
    label: 'DV Lottery',
    shortLabel: 'DV Lottery',
    badgeText: '600×600 JPG • Max 240 KB',
    description: 'Fixed 600×600 px JPEG under 240 KB for Diversity Visa entries.',
    presetSizeId: 'us_visa',
    minWidthPx: 600,
    maxWidthPx: 600,
    minHeightPx: 600,
    maxHeightPx: 600,
    requireSquare: true,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 240,
    maxKb: 240,
    allowedFormats: ['jpg'],
    editingOffByDefault: true,
    allowCustomSizeControls: false
  },
  {
    id: 'us_passport',
    label: 'US Passport Online',
    shortLabel: 'Passport Online',
    badgeText: '600–1200 px JPG • 54 KB–10 MB',
    description: 'Square JPEG between 54 KB and 10 MB (10,240 KB) for online renewal.',
    presetSizeId: 'custom',
    defaultCustomWidth: 600,
    defaultCustomHeight: 600,
    defaultCustomUnit: 'px',
    minWidthPx: 600,
    maxWidthPx: 1200,
    minHeightPx: 600,
    maxHeightPx: 1200,
    requireSquare: true,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    minKb: 54,
    maxKb: 10240,
    allowedFormats: ['jpg'],
    editingOffByDefault: true,
    allowCustomSizeControls: true
  },
  {
    id: 'us_print',
    label: 'US Print (2×2 in)',
    shortLabel: '2×2 Print',
    badgeText: '2×2 inch • Print Studio',
    description: 'Exact 2×2 inch (600×600 px @ 300 DPI) prepared for 4×6 and A4 sheets.',
    presetSizeId: 'us_visa',
    minWidthPx: 600,
    maxWidthPx: 600,
    minHeightPx: 600,
    maxHeightPx: 600,
    requireSquare: true,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 240,
    allowedFormats: ['jpg', 'pdf'],
    editingOffByDefault: true,
    highlightPrintStudio: true,
    allowCustomSizeControls: false
  },
  {
    id: 'student_linkedin',
    label: 'Student ID & LinkedIn',
    shortLabel: 'Student / LinkedIn',
    badgeText: 'Square & Custom • Full Editor ON',
    description: 'Full background removal, hair tools, custom dimensions, and JPG/PNG/WebP/PDF.',
    presetSizeId: 'custom',
    defaultCustomWidth: 800,
    defaultCustomHeight: 800,
    defaultCustomUnit: 'px',
    minWidthPx: 200,
    maxWidthPx: 4000,
    minHeightPx: 200,
    maxHeightPx: 4000,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'high_png',
    defaultTargetKb: 200,
    allowedFormats: ['jpg', 'png', 'webp', 'pdf'],
    editingOffByDefault: false,
    allowCustomSizeControls: true
  }
];

export const DEFAULT_US_PRESET_ID: UsPhotoPresetId = 'ds160';

export function getUsPhotoPresetById(id: UsPhotoPresetId): UsPhotoPresetConfig {
  return US_PHOTO_PRESETS.find((p) => p.id === id) ?? US_PHOTO_PRESETS[0];
}

export function isExportFormatAllowed(
  preset: UsPhotoPresetConfig,
  format: ExportFormatType
): boolean {
  return preset.allowedFormats.includes(format);
}

export function resolveActiveUsExportFormat(
  preset: UsPhotoPresetConfig,
  downloadPreset: DownloadPreset,
  lastExportFormat?: ExportFormatType
): ExportFormatType {
  if (lastExportFormat && isExportFormatAllowed(preset, lastExportFormat)) {
    return lastExportFormat;
  }
  const fromDl: ExportFormatType =
    downloadPreset === 'high_png' ? 'png' : downloadPreset === 'std_webp' ? 'webp' : 'jpg';
  if (isExportFormatAllowed(preset, fromDl)) {
    return fromDl;
  }
  return preset.allowedFormats[0] ?? 'jpg';
}

export function buildFaqSchemaJson(faqs: { q: string; a: string }[]): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a
      }
    }))
  };
  return JSON.stringify(schema);
}
