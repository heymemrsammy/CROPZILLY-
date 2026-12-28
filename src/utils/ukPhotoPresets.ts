import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';
import type { ExportFormatType } from './usPhotoPresets';

export type UkPhotoPresetId =
  | 'uk_passport_online'
  | 'uk_passport_print'
  | 'uk_visa'
  | 'railcard'
  | 'provisional_licence'
  | 'university_id'
  | 'cv_linkedin';

export interface UkPhotoPresetConfig {
  id: UkPhotoPresetId;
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
  defaultCustomColor?: string;
  defaultDownloadPreset: DownloadPreset;
  defaultTargetKb: number;
  minKb?: number;
  maxKb?: number;
  allowedFormats: ExportFormatType[];
  editingOffByDefault: boolean;
  noManualCrop?: boolean;
  isPassportPreset?: boolean;
  highlightPrintStudio?: boolean;
  allowCustomSizeControls?: boolean;
  headSizeRule: string;
  backgroundNote: string;
  sourceLabel: string;
  sourceUrl: string;
  lastChecked: string;
}

export const UK_REJECTION_WARNING = 'Software-altered photos may be rejected.';

export const UK_PHOTO_PRESETS: UkPhotoPresetConfig[] = [
  {
    id: 'uk_passport_online',
    label: 'UK Passport Online',
    shortLabel: 'Passport Online',
    badgeText: 'Min 600×750 JPG • 50 KB–10 MB',
    description:
      'JPG at least 600×750 px, 50 KB to 10 MB. Do not manually crop — keep head, shoulders and upper body in frame.',
    presetSizeId: 'original',
    minWidthPx: 600,
    maxWidthPx: 6000,
    minHeightPx: 750,
    maxHeightPx: 8000,
    requireSquare: false,
    defaultBgColor: 'custom',
    defaultCustomColor: '#EDEDED',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    minKb: 50,
    maxKb: 10240,
    allowedFormats: ['jpg'],
    editingOffByDefault: true,
    noManualCrop: true,
    isPassportPreset: true,
    allowCustomSizeControls: false,
    headSizeRule: 'Head, shoulders & upper body uncropped (no manual crop)',
    backgroundNote: 'Plain cream or light grey wall',
    sourceLabel: 'GOV.UK — Digital Passport Photos',
    sourceUrl: 'https://www.gov.uk/photos-for-passports#digital-photos',
    lastChecked: '2026-12-26'
  },
  {
    id: 'uk_passport_print',
    label: 'UK Passport Print',
    shortLabel: 'Passport Print',
    badgeText: '35×45 mm • Head 29–34 mm',
    description:
      'Printed 35×45 mm (413×531 px @ 300 DPI), crown-to-chin 29–34 mm, plain cream or light grey background.',
    presetSizeId: 'passport',
    minWidthPx: 413,
    maxWidthPx: 413,
    minHeightPx: 531,
    maxHeightPx: 531,
    requireSquare: false,
    defaultBgColor: 'custom',
    defaultCustomColor: '#EDEDED',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    minKb: 50,
    maxKb: 10240,
    allowedFormats: ['jpg', 'pdf'],
    editingOffByDefault: true,
    isPassportPreset: true,
    highlightPrintStudio: true,
    allowCustomSizeControls: false,
    headSizeRule: 'Crown to chin 29–34 mm (64%–75% of 45 mm height)',
    backgroundNote: 'Plain cream or light grey background',
    sourceLabel: 'GOV.UK — Printed Passport Photos',
    sourceUrl: 'https://www.gov.uk/photos-for-passports#printed-photos',
    lastChecked: '2026-12-26'
  },
  {
    id: 'uk_visa',
    label: 'UK Visa',
    shortLabel: 'UK Visa',
    badgeText: 'Min 600×750 JPG • 50 KB–6 MB',
    description:
      'JPG format, minimum 600×750 px, file size between 50 KB and 6 MB (6,144 KB).',
    presetSizeId: 'custom',
    defaultCustomWidth: 600,
    defaultCustomHeight: 750,
    defaultCustomUnit: 'px',
    minWidthPx: 600,
    maxWidthPx: 6000,
    minHeightPx: 750,
    maxHeightPx: 8000,
    requireSquare: false,
    defaultBgColor: 'custom',
    defaultCustomColor: '#EDEDED',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    minKb: 50,
    maxKb: 6144,
    allowedFormats: ['jpg'],
    editingOffByDefault: true,
    allowCustomSizeControls: true,
    headSizeRule: 'Head 29–34 mm proportion (~64%–75% height)',
    backgroundNote: 'Plain cream or light grey background',
    sourceLabel: 'GOV.UK — UK Visa & Immigration Photo Rules',
    sourceUrl: 'https://www.gov.uk/photos-for-passports',
    lastChecked: '2026-12-26'
  },
  {
    id: 'railcard',
    label: 'Railcard',
    shortLabel: 'Railcard',
    badgeText: 'JPG or PNG • Max 5 MB',
    description:
      'Portrait digital photo in JPG or PNG format under 5 MB (5,120 KB) for National Railcards.',
    presetSizeId: 'custom',
    defaultCustomWidth: 600,
    defaultCustomHeight: 750,
    defaultCustomUnit: 'px',
    minWidthPx: 300,
    maxWidthPx: 6000,
    minHeightPx: 350,
    maxHeightPx: 8000,
    requireSquare: false,
    defaultBgColor: 'custom',
    defaultCustomColor: '#F3F4F6',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    maxKb: 5120,
    allowedFormats: ['jpg', 'png'],
    editingOffByDefault: true,
    allowCustomSizeControls: true,
    headSizeRule: 'Clear head & shoulders facing straight ahead',
    backgroundNote: 'Plain, uncluttered light background',
    sourceLabel: 'National Rail — Railcard Photo Requirements',
    sourceUrl: 'https://www.railcard.co.uk/help/faqs/what-are-the-photo-requirements/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'provisional_licence',
    label: 'Provisional Licence Print',
    shortLabel: 'Provisional Print',
    badgeText: '35×45 mm • Print Studio',
    description:
      'Printed 35×45 mm (413×531 px @ 300 DPI) size for paper DVLA provisional driving licence forms.',
    presetSizeId: 'passport',
    minWidthPx: 413,
    maxWidthPx: 413,
    minHeightPx: 531,
    maxHeightPx: 531,
    requireSquare: false,
    defaultBgColor: 'custom',
    defaultCustomColor: '#EDEDED',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    allowedFormats: ['jpg', 'pdf'],
    editingOffByDefault: true,
    highlightPrintStudio: true,
    allowCustomSizeControls: false,
    headSizeRule: 'Head 29–34 mm inside 35×45 mm print frame',
    backgroundNote: 'Plain cream or light grey background',
    sourceLabel: 'GOV.UK — Driving Licence Photo Guidance',
    sourceUrl: 'https://www.gov.uk/id-for-driving-licence',
    lastChecked: '2026-12-26'
  },
  {
    id: 'university_id',
    label: 'University ID',
    shortLabel: 'University ID',
    badgeText: 'Custom px & KB • Check university',
    description:
      'Editable custom pixels and KB limit — always check your university portal rules before uploading.',
    presetSizeId: 'custom',
    defaultCustomWidth: 600,
    defaultCustomHeight: 750,
    defaultCustomUnit: 'px',
    minWidthPx: 150,
    maxWidthPx: 4000,
    minHeightPx: 150,
    maxHeightPx: 4000,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 200,
    allowedFormats: ['jpg', 'png', 'webp', 'pdf'],
    editingOffByDefault: true,
    allowCustomSizeControls: true,
    headSizeRule: 'Check your university — head & shoulders centred',
    backgroundNote: 'Plain light wall (check your university)',
    sourceLabel: 'GOV.UK — General Student Card Portrait Reference',
    sourceUrl: 'https://www.gov.uk/photos-for-passports',
    lastChecked: '2026-12-26'
  },
  {
    id: 'cv_linkedin',
    label: 'CV / LinkedIn',
    shortLabel: 'CV / LinkedIn',
    badgeText: 'Square & Custom • Full Editor ON',
    description:
      'Full background removal, hair edge refinement, square or custom pixel sizing, and JPG/PNG/WebP/PDF.',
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
    defaultTargetKb: 300,
    allowedFormats: ['jpg', 'png', 'webp', 'pdf'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    headSizeRule: 'Head & upper shoulders centred cleanly (square or custom)',
    backgroundNote: 'Clean backdrop or custom studio colour',
    sourceLabel: 'LinkedIn — Profile Photo Guidance',
    sourceUrl: 'https://www.linkedin.com/help/linkedin/answer/a552002',
    lastChecked: '2026-12-26'
  }
];

export const DEFAULT_UK_PRESET_ID: UkPhotoPresetId = 'uk_passport_online';

export function getUkPhotoPresetById(id: UkPhotoPresetId): UkPhotoPresetConfig {
  return UK_PHOTO_PRESETS.find((p) => p.id === id) ?? UK_PHOTO_PRESETS[0];
}

export function isUkExportFormatAllowed(
  preset: UkPhotoPresetConfig,
  format: ExportFormatType
): boolean {
  return preset.allowedFormats.includes(format);
}

export function resolveActiveUkExportFormat(
  preset: UkPhotoPresetConfig,
  downloadPreset: DownloadPreset,
  lastExportFormat?: ExportFormatType
): ExportFormatType {
  if (lastExportFormat && isUkExportFormatAllowed(preset, lastExportFormat)) {
    return lastExportFormat;
  }
  const fromDl: ExportFormatType =
    downloadPreset === 'high_png' ? 'png' : downloadPreset === 'std_webp' ? 'webp' : 'jpg';
  if (isUkExportFormatAllowed(preset, fromDl)) {
    return fromDl;
  }
  return preset.allowedFormats[0] ?? 'jpg';
}
