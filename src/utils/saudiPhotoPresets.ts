import type { BgColorType, DownloadPreset, PresetSizeId } from '../types';
import type { PrintSizePresetId } from './printStudioLayout';
import type { ExportFormatType } from './usPhotoPresets';

export type SaudiPhotoPresetId =
  | 'saudi_evisa'
  | 'nusuk_hajj_umrah'
  | 'iqama_print'
  | 'embassy_visa_print'
  | 'study_saudi'
  | 'saudi_cv_jobs';

export type NusukVariant = 'standard' | 'legacy_200';
export type EmbassySizeChoice = '2x2_in' | '4x6_cm';
export type SaudiUiLang = 'en' | 'ar';

export interface SaudiPhotoPresetConfig {
  id: SaudiPhotoPresetId;
  label: string;
  labelAr: string;
  shortLabel: string;
  shortLabelAr: string;
  badgeText: string;
  badgeTextAr: string;
  description: string;
  descriptionAr: string;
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
  recommendedMinKb?: number;
  recommendedMaxKb?: number;
  allowedFormats: ExportFormatType[];
  editingOffByDefault: boolean;
  highlightPrintStudio?: boolean;
  allowCustomSizeControls?: boolean;
  hijabRule: string;
  hijabRuleAr: string;
  sourceLabel: string;
  sourceUrl: string;
  lastChecked: string;
}

export const SAUDI_REJECTION_WARNING =
  'Edited photos may be rejected for Saudi visa, Hajj/Umrah, and Iqama applications.';

export const SAUDI_REJECTION_WARNING_AR =
  'قد يتم رفض الصور المعدلة في طلبات التأشيرة السعودية والحج والعمرة والإقامة.';

export const SAUDI_HIJAB_PRESERVATION_NOTE =
  'Hijab & head coverings are kept intact: automatic edge trimming stays off (0 px) and frames preserve top headroom.';

export const SAUDI_HIJAB_PRESERVATION_NOTE_AR =
  'يتم الحفاظ على الحجاب وغطاء الرأس دون قص أو تعديل تلقائي للحواف مع إبقاء هامش علوي مريح.';

export const SAUDI_PHOTO_PRESETS: SaudiPhotoPresetConfig[] = [
  {
    id: 'saudi_evisa',
    label: 'Saudi eVisa',
    labelAr: 'التأشيرة الإلكترونية السعودية',
    shortLabel: 'eVisa',
    shortLabelAr: 'تأشيرة إلكترونية',
    badgeText: '200×200 JPG • 5–100 KB • White',
    badgeTextAr: '200×200 بكسل • 5–100 ك.ب',
    description: 'Exact 200×200 px square JPG, 5–100 KB file size, plain white background.',
    descriptionAr: 'صورة مربعة بدقة 200×200 بكسل بصيغة JPG، حجم 5 إلى 100 كيلوبايت بخلفية بيضاء.',
    presetSizeId: 'custom',
    printPresetId: 'us_visa',
    defaultCustomWidth: 200,
    defaultCustomHeight: 200,
    defaultCustomUnit: 'px',
    minWidthPx: 200,
    maxWidthPx: 200,
    minHeightPx: 200,
    maxHeightPx: 200,
    requireSquare: true,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 90,
    minKb: 5,
    maxKb: 100,
    allowedFormats: ['jpg'],
    editingOffByDefault: true,
    allowCustomSizeControls: false,
    hijabRule: 'Religious head coverings may be worn if chin to forehead remains visible.',
    hijabRuleAr: 'يُسمح بالحجاب أو غطاء الرأس مع وضوح الوجه كاملاً من الجبهة إلى الذقن.',
    sourceLabel: 'Visit Saudi — eVisa Portal Guidance',
    sourceUrl: 'https://visa.visitsaudi.com/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'nusuk_hajj_umrah',
    label: 'Nusuk Hajj / Umrah',
    labelAr: 'نسك الحج والعمرة',
    shortLabel: 'Nusuk Hajj/Umrah',
    shortLabelAr: 'نسك للحج/العمرة',
    badgeText: '480×640 JPG • Aim 200–300 KB',
    badgeTextAr: '480×640 JPG • المستهدف 200–300 ك.ب',
    description:
      '480×640 px JPG up to 1 MB (aim for 200–300 KB; warns if target cannot be reached). Optional legacy 200×200 px max 18 KB.',
    descriptionAr:
      'صورة 480×640 بكسل بحد أقصى 1 ميجابايت (يُفضّل 200–300 كيلوبايت مع تنبيه عند تعذر الوصول). يتوفر خيار قديم 200×200 بحد 18 كيلوبايت.',
    presetSizeId: 'custom',
    printPresetId: 'saudi_iqama',
    defaultCustomWidth: 480,
    defaultCustomHeight: 640,
    defaultCustomUnit: 'px',
    minWidthPx: 480,
    maxWidthPx: 480,
    minHeightPx: 640,
    maxHeightPx: 640,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 250,
    minKb: 5,
    maxKb: 1024,
    recommendedMinKb: 200,
    recommendedMaxKb: 300,
    allowedFormats: ['jpg'],
    editingOffByDefault: true,
    allowCustomSizeControls: false,
    hijabRule: 'Never cut or reshape hijab or ihram/headwear borders automatically.',
    hijabRuleAr: 'لا يتم قص أو تعديل حواف الحجاب أو الإحرام أو غطاء الرأس تلقائياً.',
    sourceLabel: 'Nusuk — Hajj & Umrah Digital Portal',
    sourceUrl: 'https://hajj.nusuk.sa/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'iqama_print',
    label: 'Iqama / ID Print',
    labelAr: 'طباعة الإقامة / الهوية',
    shortLabel: 'Iqama Print',
    shortLabelAr: 'الإقامة 40×60',
    badgeText: '40×60 mm • White • Print',
    badgeTextAr: '40×60 مم • خلفية بيضاء',
    description: 'Exact 40×60 mm (472×709 px @ 300 DPI) on plain white backdrop for Iqama & ID cards.',
    descriptionAr: 'مقاس 40×60 ملم (472×709 بكسل بدقة 300 DPI) بخلفية بيضاء للإقامة والبطاقات.',
    presetSizeId: 'custom',
    printPresetId: 'saudi_iqama',
    defaultCustomWidth: 40,
    defaultCustomHeight: 60,
    defaultCustomUnit: 'mm',
    minWidthPx: 472,
    maxWidthPx: 472,
    minHeightPx: 709,
    maxHeightPx: 709,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    allowedFormats: ['jpg', 'pdf'],
    editingOffByDefault: true,
    highlightPrintStudio: true,
    allowCustomSizeControls: false,
    hijabRule: 'Keep full hijab & crown margin unobstructed with plain white behind shoulders.',
    hijabRuleAr: 'أبقِ كامل الحجاب واضحاً مع خلفية بيضاء سادة خلف الكتفين.',
    sourceLabel: 'Ministry of Interior — Resident ID Guidance',
    sourceUrl: 'https://www.moi.gov.sa/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'embassy_visa_print',
    label: 'Embassy Visa Print',
    labelAr: 'طباعة تأشيرة السفارة',
    shortLabel: 'Embassy Print',
    shortLabelAr: 'تأشيرة السفارة',
    badgeText: '2×2 in or 4×6 cm • White',
    badgeTextAr: '2×2 بوصة أو 4×6 سم',
    description: 'Choose either 2×2 inch (600×600 px) or 4×6 cm (472×709 px) on plain white for embassy print submissions.',
    descriptionAr: 'اختر مقاس 2×2 بوصة (600×600 بكسل) أو 4×6 سم (472×709 بكسل) بخلفية بيضاء للطباعة.',
    presetSizeId: 'custom',
    printPresetId: 'us_visa',
    defaultCustomWidth: 2,
    defaultCustomHeight: 2,
    defaultCustomUnit: 'inch',
    minWidthPx: 600,
    maxWidthPx: 600,
    minHeightPx: 600,
    maxHeightPx: 600,
    requireSquare: true,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'std_jpg',
    defaultTargetKb: 500,
    allowedFormats: ['jpg', 'pdf'],
    editingOffByDefault: true,
    highlightPrintStudio: true,
    allowCustomSizeControls: false,
    hijabRule: 'Plain white background with relaxed headroom for scarf or ghutra.',
    hijabRuleAr: 'خلفية بيضاء سادة مع هامش علوي مريح للحجاب أو الغترة.',
    sourceLabel: 'Saudi MOFA — Consular Visa Photo Reference',
    sourceUrl: 'https://www.mofa.gov.sa/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'study_saudi',
    label: 'Study in Saudi',
    labelAr: 'ادرس في السعودية',
    shortLabel: 'Study in Saudi',
    shortLabelAr: 'ادرس في السعودية',
    badgeText: '4×6 cm JPG • Under 100 KB',
    badgeTextAr: '4×6 سم JPG • أقل من 100 ك.ب',
    description: '4×6 cm (472×709 px @ 300 DPI), plain white background, compressed under 100 KB JPG.',
    descriptionAr: 'مقاس 4×6 سم (472×709 بكسل بدقة 300 DPI)، خلفية بيضاء، بصيغة JPG أقل من 100 كيلوبايت.',
    presetSizeId: 'custom',
    printPresetId: 'saudi_iqama',
    defaultCustomWidth: 4,
    defaultCustomHeight: 6,
    defaultCustomUnit: 'cm',
    minWidthPx: 472,
    maxWidthPx: 472,
    minHeightPx: 709,
    maxHeightPx: 709,
    requireSquare: false,
    defaultBgColor: 'white',
    defaultDownloadPreset: 'custom_kb',
    defaultTargetKb: 95,
    minKb: 5,
    maxKb: 100,
    allowedFormats: ['jpg'],
    editingOffByDefault: false,
    allowCustomSizeControls: false,
    hijabRule: 'Preserves full hijab / headwear contours against clean white backdrop.',
    hijabRuleAr: 'يحافظ على حدود الحجاب الكاملة مع خلفية بيضاء نظيفة.',
    sourceLabel: 'Ministry of Education — Study in Saudi',
    sourceUrl: 'https://studyinsaudi.moe.gov.sa/',
    lastChecked: '2026-12-26'
  },
  {
    id: 'saudi_cv_jobs',
    label: 'CV for Jobs',
    labelAr: 'سيرة ذاتية للعمل',
    shortLabel: 'CV / Jobs',
    shortLabelAr: 'السيرة الذاتية',
    badgeText: 'Custom Size • Full Editor ON',
    badgeTextAr: 'مقاس مخصص • محرر كامل',
    description: 'Editable custom dimensions with background editor on by default and JPG, PNG, WebP, or PDF exports.',
    descriptionAr: 'مقاسات مخصصة قابلة للتعديل مع تفعيل المحرر الكامل وتصدير JPG وPNG وWebP وPDF.',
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
    hijabRule: 'Natural studio edge preservation with no harsh auto-trimming.',
    hijabRuleAr: 'حفاظ طبيعي على الحواف دون قص آلي قاسٍ.',
    sourceLabel: 'Qiwa — Saudi Labour Portal Guidance',
    sourceUrl: 'https://www.qiwa.sa/',
    lastChecked: '2026-12-26'
  }
];

export const DEFAULT_SAUDI_PRESET_ID: SaudiPhotoPresetId = 'saudi_evisa';

export function getSaudiPhotoPresetById(id: SaudiPhotoPresetId): SaudiPhotoPresetConfig {
  return SAUDI_PHOTO_PRESETS.find((p) => p.id === id) ?? SAUDI_PHOTO_PRESETS[0];
}

export function resolveSaudiPresetWithVariants(
  base: SaudiPhotoPresetConfig,
  nusukVariant: NusukVariant = 'standard',
  embassySize: EmbassySizeChoice = '2x2_in'
): SaudiPhotoPresetConfig {
  if (base.id === 'nusuk_hajj_umrah' && nusukVariant === 'legacy_200') {
    return {
      ...base,
      badgeText: '200×200 JPG (Old) • Max 18 KB',
      badgeTextAr: '200×200 (قديم) • حد أقصى 18 ك.ب',
      defaultCustomWidth: 200,
      defaultCustomHeight: 200,
      defaultCustomUnit: 'px',
      minWidthPx: 200,
      maxWidthPx: 200,
      minHeightPx: 200,
      maxHeightPx: 200,
      requireSquare: true,
      defaultTargetKb: 16,
      minKb: 2,
      maxKb: 18,
      recommendedMinKb: undefined,
      recommendedMaxKb: undefined
    };
  }

  if (base.id === 'embassy_visa_print') {
    if (embassySize === '4x6_cm') {
      return {
        ...base,
        printPresetId: 'saudi_iqama',
        defaultCustomWidth: 4,
        defaultCustomHeight: 6,
        defaultCustomUnit: 'cm',
        minWidthPx: 472,
        maxWidthPx: 472,
        minHeightPx: 709,
        maxHeightPx: 709,
        requireSquare: false
      };
    }
    return {
      ...base,
      printPresetId: 'us_visa',
      defaultCustomWidth: 2,
      defaultCustomHeight: 2,
      defaultCustomUnit: 'inch',
      minWidthPx: 600,
      maxWidthPx: 600,
      minHeightPx: 600,
      maxHeightPx: 600,
      requireSquare: true
    };
  }

  return base;
}

export function isSaudiExportFormatAllowed(
  preset: SaudiPhotoPresetConfig,
  format: ExportFormatType
): boolean {
  return preset.allowedFormats.includes(format);
}

export function resolveActiveSaudiExportFormat(
  preset: SaudiPhotoPresetConfig,
  downloadPreset: DownloadPreset,
  lastExportFormat?: ExportFormatType
): ExportFormatType {
  if (lastExportFormat && isSaudiExportFormatAllowed(preset, lastExportFormat)) {
    return lastExportFormat;
  }
  const fromDl: ExportFormatType =
    downloadPreset === 'high_png' ? 'png' : downloadPreset === 'std_webp' ? 'webp' : 'jpg';
  if (isSaudiExportFormatAllowed(preset, fromDl)) {
    return fromDl;
  }
  return preset.allowedFormats[0] ?? 'jpg';
}

export function evaluateNusukTargetReachability(
  fileSizeBytes: number | null,
  nusukVariant: NusukVariant
): { warning: string | null; warningAr: string | null; status: 'ok' | 'warn' | 'idle' } {
  if (nusukVariant !== 'standard') {
    return { warning: null, warningAr: null, status: 'idle' };
  }
  if (fileSizeBytes === null || !Number.isFinite(fileSizeBytes)) {
    return { warning: null, warningAr: null, status: 'idle' };
  }
  const kb = fileSizeBytes / 1024;
  if (kb < 200) {
    return {
      status: 'warn',
      warning: `Estimated ${kb.toFixed(1)} KB is below the 200–300 KB target. Try raising KB target, adding light detail/sharpness, or keep under the 1 MB Nusuk cap.`,
      warningAr: `الحجم المتوقع ${kb.toFixed(1)} كيلوبايت أقل من النطاق المفضّل 200–300 كيلوبايت. ارفع هدف الكيلوبايت أو أبقِ الملف ضمن حد 1 ميجابايت.`
    };
  }
  if (kb > 300 && kb <= 1024) {
    return {
      status: 'warn',
      warning: `Estimated ${kb.toFixed(1)} KB is above 300 KB (still under 1 MB max). Lower custom KB to 250 KB if aiming for 200–300 KB.`,
      warningAr: `الحجم المتوقع ${kb.toFixed(1)} كيلوبايت يتجاوز 300 كيلوبايت (ما زال تحت حد 1 ميجابايت). خفّض الهدف إلى 250 كيلوبايت.`
    };
  }
  return { warning: null, warningAr: null, status: 'ok' };
}
