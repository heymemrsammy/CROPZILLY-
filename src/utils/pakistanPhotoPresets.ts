import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';
import type { PrintSizePresetId } from './printStudioLayout';
import type { ExportFormatType } from './usPhotoPresets';

export type PakistanPhotoPresetId =
  | 'fpsc_css'
  | 'ppsc'
  | 'nts'
  | 'hec_portal'
  | 'dgip_passport'
  | 'pak_passport_print'
  | 'univ_board'
  | 'pak_cv';

export interface PakistanPhotoPresetConfig {
  id: PakistanPhotoPresetId;
  label: string;
  shortLabel: string;
  badgeText: string;
  description: string;
  presetSizeId: PresetSizeId;
  printPresetId: PrintSizePresetId;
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
  sourceLabel: string;
  sourceUrl: string;
  lastChecked: string;
}

export const PAKISTAN_REJECTION_WARNING =
  'Edited photos, including changed backgrounds, may be rejected for passport and government portal applications.';

export const PAKISTAN_PHOTO_PRESETS: PakistanPhotoPresetConfig[] = [
  {
    id: 'fpsc_css',
    label: 'FPSC / CSS Exam',
    shortLabel: 'FPSC / CSS',
    badgeText: 'JPG • Under 30 KB',
    description: 'Federal Public Service Commission & CSS examination portal photo compressed under 30 KB.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 300,
    defaultCustomHeight: 400,
    defaultCustomUnit: 'px',
    minWidthPx: 150,
    maxWidthPx: 1200,
    minHeightPx: 150,
    maxHeightPx: 1200,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 28,
    minKb: 5,
    maxKb: 30,
    allowedFormats: ['jpg'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    sourceLabel: 'FPSC — Exam Portal Guidance',
    sourceUrl: 'https://www.fpsc.gov.pk/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'ppsc',
    label: 'PPSC Exam Portal',
    shortLabel: 'PPSC',
    badgeText: 'JPG • Under 25 KB • White',
    description: 'Punjab Public Service Commission portrait with plain white background under 25 KB.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 300,
    defaultCustomHeight: 400,
    defaultCustomUnit: 'px',
    minWidthPx: 150,
    maxWidthPx: 1000,
    minHeightPx: 150,
    maxHeightPx: 1000,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 22,
    minKb: 5,
    maxKb: 25,
    allowedFormats: ['jpg'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    sourceLabel: 'PPSC — Candidate Photo Instructions',
    sourceUrl: 'https://ppsc.gop.pk/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'nts',
    label: 'NTS Portal',
    shortLabel: 'NTS',
    badgeText: 'Custom KB & Pixels',
    description: 'National Testing Service application photo. Check the specific job advertisement for dimensions and KB limit.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 350,
    defaultCustomHeight: 450,
    defaultCustomUnit: 'px',
    minWidthPx: 100,
    maxWidthPx: 2000,
    minHeightPx: 100,
    maxHeightPx: 2000,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 50,
    minKb: 5,
    maxKb: 512,
    allowedFormats: ['jpg'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    sourceLabel: 'NTS Pakistan — Test Portal Guidance',
    sourceUrl: 'https://www.nts.org.pk/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'hec_portal',
    label: 'HEC Portal',
    shortLabel: 'HEC Portal',
    badgeText: 'Custom Size & KB',
    description: 'Higher Education Commission degree verification and scholarship portal photo — check the portal for exact dimensions and KB.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 400,
    defaultCustomHeight: 500,
    defaultCustomUnit: 'px',
    minWidthPx: 150,
    maxWidthPx: 2500,
    minHeightPx: 150,
    maxHeightPx: 2500,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 100,
    minKb: 10,
    maxKb: 1024,
    allowedFormats: ['jpg'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    sourceLabel: 'HEC Pakistan — e-Services Portal',
    sourceUrl: 'https://hec.gov.pk/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'dgip_passport',
    label: 'DGIP Online Passport',
    shortLabel: 'DGIP Passport',
    badgeText: '350×467 JPG • Max 3 MB • White',
    description: 'Directorate General of Immigration & Passports online renewal photo (350×467 px, white background).',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 350,
    defaultCustomHeight: 467,
    defaultCustomUnit: 'px',
    minWidthPx: 350,
    maxWidthPx: 350,
    minHeightPx: 467,
    maxHeightPx: 467,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    minKb: 20,
    maxKb: 3072,
    allowedFormats: ['jpg'],
    editingOffByDefault: true,
    allowCustomSizeControls: false,
    sourceLabel: 'DGIP — Directorate General Immigration & Passports',
    sourceUrl: 'https://www.dgip.gov.pk/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'pak_passport_print',
    label: 'Passport Print (35×45 mm)',
    shortLabel: 'Passport Print',
    badgeText: '35×45 mm • White • Print Studio',
    description: 'Standard 35×45 mm photo for physical passport and ID submissions on Print Studio sheets.',
    presetSizeId: 'passport',
    printPresetId: 'passport',
    defaultCustomWidth: 35,
    defaultCustomHeight: 45,
    defaultCustomUnit: 'mm',
    minWidthPx: 413,
    maxWidthPx: 413,
    minHeightPx: 531,
    maxHeightPx: 531,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 400,
    allowedFormats: ['jpg', 'pdf'],
    editingOffByDefault: true,
    highlightPrintStudio: true,
    allowCustomSizeControls: false,
    sourceLabel: 'NADRA / DGIP — Photo Print Guidelines',
    sourceUrl: 'https://www.nadra.gov.pk/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'univ_board',
    label: 'University & Board Admission',
    shortLabel: 'Univ / Board',
    badgeText: 'Custom Pixels & KB',
    description: 'Board of Intermediate & Secondary Education (BISE) or university admission card photo.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 300,
    defaultCustomHeight: 400,
    defaultCustomUnit: 'px',
    minWidthPx: 100,
    maxWidthPx: 3000,
    minHeightPx: 100,
    maxHeightPx: 3000,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 100,
    minKb: 10,
    maxKb: 2048,
    allowedFormats: ['jpg', 'png', 'pdf'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    sourceLabel: 'Inter Board Coordination Commission (IBCC)',
    sourceUrl: 'https://ibcc.edu.pk/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'pak_cv',
    label: 'CV & Professional Profile',
    shortLabel: 'CV / LinkedIn',
    badgeText: 'Custom Size • Full Editor ON',
    description: 'Professional CV and job application headshot with full background editor and multi-format export.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 600,
    defaultCustomHeight: 750,
    defaultCustomUnit: 'px',
    minWidthPx: 150,
    maxWidthPx: 4000,
    minHeightPx: 150,
    maxHeightPx: 4000,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'high_png',
    defaultTargetKb: 300,
    allowedFormats: ['jpg', 'png', 'webp', 'pdf'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    sourceLabel: 'National Job Portal (NJP Pakistan)',
    sourceUrl: 'https://njp.gov.pk/',
    lastChecked: '2026-12-26'
  }
];

export const DEFAULT_PAKISTAN_PRESET_ID: PakistanPhotoPresetId = 'fpsc_css';

export function getPakistanPhotoPresetById(id: PakistanPhotoPresetId): PakistanPhotoPresetConfig {
  return PAKISTAN_PHOTO_PRESETS.find((p) => p.id === id) ?? PAKISTAN_PHOTO_PRESETS[0];
}

export function isPakistanExportFormatAllowed(
  preset: PakistanPhotoPresetConfig,
  format: ExportFormatType
): boolean {
  return preset.allowedFormats.includes(format);
}

export function resolveActivePakistanExportFormat(
  preset: PakistanPhotoPresetConfig,
  downloadPreset: DownloadPreset,
  lastExportFormat?: ExportFormatType
): ExportFormatType {
  if (lastExportFormat && isPakistanExportFormatAllowed(preset, lastExportFormat)) {
    return lastExportFormat;
  }
  const fromDl: ExportFormatType =
    downloadPreset === 'high_png' ? 'png' : downloadPreset === 'std_webp' ? 'webp' : 'jpg';
  if (isPakistanExportFormatAllowed(preset, fromDl)) {
    return fromDl;
  }
  return preset.allowedFormats[0] ?? 'jpg';
}
