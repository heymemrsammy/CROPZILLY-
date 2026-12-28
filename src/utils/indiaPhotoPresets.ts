import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';
import type { PrintSizePresetId } from './printStudioLayout';
import type { ExportFormatType } from './usPhotoPresets';

export type IndiaPhotoPresetId =
  | 'ibps'
  | 'ssc'
  | 'upsc'
  | 'neet_jee'
  | 'passport_seva';

export interface IndiaPhotoPresetConfig {
  id: IndiaPhotoPresetId;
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
  signatureOnly?: boolean;
  signatureSpec?: {
    label: string;
    widthPx?: number;
    heightPx?: number;
    minKb: number;
    maxKb: number;
    note: string;
  };
  sourceLabel: string;
  sourceUrl: string;
  lastChecked: string;
}

export const INDIA_REJECTION_WARNING =
  'Edited photos, including changed backgrounds, may be rejected for Passport Seva and exam applications.';

export const INDIA_PHOTO_PRESETS: IndiaPhotoPresetConfig[] = [
  {
    id: 'ibps',
    label: 'IBPS Banking Exam',
    shortLabel: 'IBPS',
    badgeText: '200×230 • 20–50 KB • Sig 140×60',
    description:
      'IBPS PO, Clerk, RRB & SO photo (200×230 px, 20–50 KB JPG) plus signature guide (140×60 px, 10–20 KB).',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 200,
    defaultCustomHeight: 230,
    defaultCustomUnit: 'px',
    minWidthPx: 200,
    maxWidthPx: 200,
    minHeightPx: 230,
    maxHeightPx: 230,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 40,
    minKb: 20,
    maxKb: 50,
    allowedFormats: ['jpg', 'png', 'webp', 'pdf'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    signatureSpec: {
      label: 'IBPS Signature',
      widthPx: 140,
      heightPx: 60,
      minKb: 10,
      maxKb: 20,
      note: 'Black ink on plain white paper, 140×60 px, 10–20 KB JPG.'
    },
    sourceLabel: 'IBPS — Candidate Upload Guidelines',
    sourceUrl: 'https://www.ibps.in/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'ssc',
    label: 'SSC (Signature Only)',
    shortLabel: 'SSC',
    badgeText: 'Sig 10–20 KB • Live Photo',
    description:
      'SSC portals capture your portrait live in the application form; use the Signature Tool below to prepare a 10–20 KB signature JPG.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 200,
    defaultCustomHeight: 100,
    defaultCustomUnit: 'px',
    minWidthPx: 100,
    maxWidthPx: 1200,
    minHeightPx: 40,
    maxHeightPx: 600,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 16,
    minKb: 10,
    maxKb: 20,
    allowedFormats: ['jpg'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    signatureOnly: true,
    signatureSpec: {
      label: 'SSC Signature',
      minKb: 10,
      maxKb: 20,
      note: 'Photo is captured live inside SSC portal. Prepare your signature JPG between 10 KB and 20 KB.'
    },
    sourceLabel: 'SSC — Staff Selection Commission Portal',
    sourceUrl: 'https://ssc.gov.in/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'upsc',
    label: 'UPSC Civil Services & Exams',
    shortLabel: 'UPSC',
    badgeText: '20–200 KB • Sig 20–100 KB',
    description:
      'UPSC photo upload (20–200 KB JPG) with separate signature target (20–100 KB JPG). Check your exam notice for pixel bounds.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 350,
    defaultCustomHeight: 450,
    defaultCustomUnit: 'px',
    minWidthPx: 200,
    maxWidthPx: 1000,
    minHeightPx: 200,
    maxHeightPx: 1000,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 100,
    minKb: 20,
    maxKb: 200,
    allowedFormats: ['jpg', 'png', 'pdf'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    signatureSpec: {
      label: 'UPSC Signature',
      minKb: 20,
      maxKb: 100,
      note: 'Clear signature on plain white paper, 20–100 KB JPG. Check the exam notice for exact pixel range.'
    },
    sourceLabel: 'UPSC — Online Application Portal',
    sourceUrl: 'https://upsconline.nic.in/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'neet_jee',
    label: 'NEET / JEE (NTA Exams)',
    shortLabel: 'NEET / JEE',
    badgeText: 'JPG • 10–200 KB • White',
    description:
      'NTA NEET & JEE Main passport-style photograph between 10 KB and 200 KB on a plain white background.',
    presetSizeId: 'passport',
    printPresetId: 'passport',
    defaultCustomWidth: 413,
    defaultCustomHeight: 531,
    defaultCustomUnit: 'px',
    minWidthPx: 200,
    maxWidthPx: 1600,
    minHeightPx: 250,
    maxHeightPx: 2000,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 80,
    minKb: 10,
    maxKb: 200,
    allowedFormats: ['jpg', 'png', 'webp', 'pdf'],
    editingOffByDefault: false,
    allowCustomSizeControls: true,
    sourceLabel: 'NTA — Exam Photo & Upload Instructions',
    sourceUrl: 'https://exams.nta.ac.in/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'passport_seva',
    label: 'Passport Seva (India)',
    shortLabel: 'Passport Seva',
    badgeText: '630×810 JPG • 10–250 KB • White',
    description:
      'Passport Seva online portrait guide (630×810 px, 10–250 KB, plain white background). Editing stays off by default.',
    presetSizeId: 'custom',
    printPresetId: 'passport',
    defaultCustomWidth: 630,
    defaultCustomHeight: 810,
    defaultCustomUnit: 'px',
    minWidthPx: 630,
    maxWidthPx: 630,
    minHeightPx: 810,
    maxHeightPx: 810,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 180,
    minKb: 10,
    maxKb: 250,
    allowedFormats: ['jpg', 'pdf'],
    editingOffByDefault: true,
    highlightPrintStudio: true,
    allowCustomSizeControls: false,
    sourceLabel: 'Passport Seva — Photo Specifications',
    sourceUrl: 'https://www.passportindia.gov.in/',
    lastChecked: '2026-12-26'
  }
];

export const DEFAULT_INDIA_PRESET_ID: IndiaPhotoPresetId = 'ibps';

export function getIndiaPhotoPresetById(id: IndiaPhotoPresetId): IndiaPhotoPresetConfig {
  return INDIA_PHOTO_PRESETS.find((p) => p.id === id) ?? INDIA_PHOTO_PRESETS[0];
}

export function isIndiaExportFormatAllowed(
  preset: IndiaPhotoPresetConfig,
  format: ExportFormatType
): boolean {
  return preset.allowedFormats.includes(format);
}

export function resolveActiveIndiaExportFormat(
  preset: IndiaPhotoPresetConfig,
  downloadPreset: DownloadPreset,
  lastExportFormat?: ExportFormatType
): ExportFormatType {
  if (lastExportFormat && isIndiaExportFormatAllowed(preset, lastExportFormat)) {
    return lastExportFormat;
  }
  const fromDl: ExportFormatType =
    downloadPreset === 'high_png' ? 'png' : downloadPreset === 'std_webp' ? 'webp' : 'jpg';
  if (isIndiaExportFormatAllowed(preset, fromDl)) {
    return fromDl;
  }
  return preset.allowedFormats[0] ?? 'jpg';
}
