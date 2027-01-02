import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Crop,
  Download,
  Eraser,
  FileText,
  FlipHorizontal2,
  Image as ImageIcon,
  Paintbrush,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Type,
  Undo2,
  Upload,
  ZoomIn,
  Eye,
  Camera
} from 'lucide-react';
import type { SoftLightSettings } from '../utils/faceAnalysis';
import {
  getPhotoLookPresetById,
  hasActiveTemplateLook,
  type TemplateLookState
} from '../utils/templateLooks';
import {
  getBackgroundPresetById,
  hasActiveTemplateBackground,
  type TemplateBackgroundState
} from '../utils/templateBackgrounds';
import {
  getFramePresetById,
  hasActiveTemplateFrame,
  type TemplateFrameState
} from '../utils/templateFrames';
import {
  type BgColorType,
  type BodyEdgeSettings,
  type CropTransform,
  type DownloadPreset,
  type HairBrushSettings,
  type HairSettings,
  type PresetSizeId,
  type StudioStepId,
  type StudioToolMode
} from '../types';
import { ErrorBoundary } from './ErrorBoundary';
import {
  BackgroundStudioSection,
  type BackgroundStudioSectionProps
} from './BackgroundStudioSection';
import { STANDARD_SIZES } from '../utils/photoSizes';
import {
  HD_MODELS,
  HD_MODEL_ORDER,
  computeTargetDimensions,
  type HdModelTier,
  type HdResolutionTarget
} from '../utils/hdEnhance';
import type { HdUpscaleProgress, HdUpscaleResult } from '../services/hdUpscaler';
import type {
  BorderSettings,
  BorderStyleType,
  NameDateStripSettings,
  PhotoAdjustSettings,
  PhotoQualityReport,
  PhotoTransformSettings
} from '../utils/photoEffects';
import {
  Calendar,
  ExternalLink,
  Lock
} from 'lucide-react';
import type { CountryPageConfig } from '../utils/countryPages';
import {
  US_PHOTO_PRESETS,
  type ExportFormatType,
  type UsPhotoPresetConfig,
  type UsPhotoPresetId
} from '../utils/usPhotoPresets';
import {
  UK_PHOTO_PRESETS,
  type UkPhotoPresetConfig,
  type UkPhotoPresetId
} from '../utils/ukPhotoPresets';
import {
  SAUDI_HIJAB_PRESERVATION_NOTE,
  SAUDI_HIJAB_PRESERVATION_NOTE_AR,
  SAUDI_PHOTO_PRESETS,
  type EmbassySizeChoice,
  type NusukVariant,
  type SaudiPhotoPresetConfig,
  type SaudiPhotoPresetId,
  type SaudiUiLang
} from '../utils/saudiPhotoPresets';
import {
  PAKISTAN_PHOTO_PRESETS,
  type PakistanPhotoPresetConfig,
  type PakistanPhotoPresetId
} from '../utils/pakistanPhotoPresets';
import {
  INDIA_PHOTO_PRESETS,
  type IndiaPhotoPresetConfig,
  type IndiaPhotoPresetId
} from '../utils/indiaPhotoPresets';
import { CountryPassFailCard, CountryRejectionBanner } from './CountryGuideSection';

const STEP_ORDER: StudioStepId[] = ['upload', 'background', 'crop', 'refine', 'download'];

const STEP_TITLES: Record<StudioStepId, { title: string; subtitle: string }> = {
  upload: { title: 'Upload Photo', subtitle: 'Photo summary and replace option' },
  background: { title: 'Background & Border', subtitle: 'Backdrop color, border, and name strip' },
  crop: { title: 'Crop & Straighten', subtitle: '300 DPI sizes, zoom, rotate, and flip' },
  refine: { title: 'Refine Edges & Light', subtitle: 'Hair controls, brush, body edges, and adjust' },
  download: { title: 'Download & Print', subtitle: 'Portal KB limit, PNG, JPG, PDF, and sheets' }
};

interface StudioControlsProps {
  activeStep: StudioStepId;
  onStepChange: (step: StudioStepId) => void;
  hasCutout: boolean;
  isProcessing: boolean;
  onRequestUpload: () => void;
  uploadedFileMeta: { width: number; height: number; sizeBytes: number; type: string } | null;
  qualityReport: PhotoQualityReport | null;
  selectedPreset: PresetSizeId;
  onSelectPreset: (id: PresetSizeId) => void;
  customWidth: number;
  customHeight: number;
  customUnit: 'mm' | 'cm' | 'inch' | 'px';
  onCustomChange: (w: number, h: number, unit: 'mm' | 'cm' | 'inch' | 'px') => void;
  targetWidth: number;
  targetHeight: number;
  hairSettings: HairSettings;
  onHairSettingsChange: (next: HairSettings) => void;
  bodySettings: BodyEdgeSettings;
  onBodySettingsChange: (next: BodyEdgeSettings) => void;
  crop: CropTransform;
  onCropChange: (next: CropTransform) => void;
  onAutoCenter: () => void;
  toolMode: StudioToolMode;
  onToolModeChange: (mode: StudioToolMode) => void;
  hairBrushSettings: HairBrushSettings;
  onHairBrushSettingsChange: (next: HairBrushSettings) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onResetToAiResult: () => void;
  downloadPreset: DownloadPreset;
  onDownloadPresetChange: (preset: DownloadPreset) => void;
  customTargetKb: number;
  onCustomTargetKbChange: (kb: number) => void;
  estimatedFileInfo: { sizeBytes: number; width: number; height: number; downscaled: boolean } | null;
  onDownloadSingle: (preset: DownloadPreset) => void;
  onDownloadSinglePdf: () => void;
  onOpenPrintSheet: () => void;
  photoAdjust: PhotoAdjustSettings;
  onPhotoAdjustChange: (next: PhotoAdjustSettings) => void;
  onResetPhotoAdjust: () => void;
  photoTransform: PhotoTransformSettings;
  onPhotoTransformChange: (next: PhotoTransformSettings) => void;
  border: BorderSettings;
  onBorderChange: (next: BorderSettings) => void;
  nameDateStrip: NameDateStripSettings;
  onNameDateStripChange: (next: NameDateStripSettings) => void;
  hdTier: HdModelTier;
  onHdTierChange: (tier: HdModelTier) => void;
  hdTarget: HdResolutionTarget;
  onHdTargetChange: (target: HdResolutionTarget) => void;
  hdAutoEnhance: boolean;
  onHdAutoEnhanceChange: (val: boolean) => void;
  hdHdrLook: number;
  onHdHdrLookChange: (val: number) => void;
  hdRunning: boolean;
  hdProgress: HdUpscaleProgress | null;
  hdResult: HdUpscaleResult | null;
  hdError: string | null;
  onStartHdConvert: () => void;
  onCancelHdConvert: () => void;
  onOpenHdCompare: () => void;
  onDownloadHd: (format: 'png' | 'jpg') => void;
  hasOriginalImage?: boolean;
  countryPage?: CountryPageConfig | null;
  usPresetId?: UsPhotoPresetId;
  activeUsPreset?: UsPhotoPresetConfig | null;
  onSelectUsPreset?: (id: UsPhotoPresetId) => void;
  ukPresetId?: UkPhotoPresetId;
  activeUkPreset?: UkPhotoPresetConfig | null;
  onSelectUkPreset?: (id: UkPhotoPresetId) => void;
  saudiPresetId?: SaudiPhotoPresetId;
  activeSaudiPreset?: SaudiPhotoPresetConfig | null;
  onSelectSaudiPreset?: (id: SaudiPhotoPresetId) => void;
  pakistanPresetId?: PakistanPhotoPresetId;
  activePakistanPreset?: PakistanPhotoPresetConfig | null;
  onSelectPakistanPreset?: (id: PakistanPhotoPresetId) => void;
  indiaPresetId?: IndiaPhotoPresetId;
  activeIndiaPreset?: IndiaPhotoPresetConfig | null;
  onSelectIndiaPreset?: (id: IndiaPhotoPresetId) => void;
  nusukVariant?: NusukVariant;
  onNusukVariantChange?: (v: NusukVariant) => void;
  embassySize?: EmbassySizeChoice;
  onEmbassySizeChange?: (s: EmbassySizeChoice) => void;
  saudiLang?: SaudiUiLang;
  exportFormat?: ExportFormatType;
  onExportFormatChange?: (fmt: ExportFormatType) => void;
  editingEnabled?: boolean;
  hasEditsApplied?: boolean;
  onEnableEditing?: () => void;
  onRunBackgroundRemoval?: () => void;
  autoCenterNote?: string | null;
  canUndoAutoCenter?: boolean;
  onUndoAutoCenter?: () => void;
  softLight?: SoftLightSettings;
  onSoftLightChange?: (next: SoftLightSettings) => void;
  onResetSoftLight?: () => void;
  softLightBeforeAfter?: boolean;
  onToggleSoftLightBeforeAfter?: () => void;
  isSensitivePreset?: boolean;
  photoReportScore?: number | null;
  photoReportHasFail?: boolean;
  onOpenPhotoReport?: () => void;
  onOpenCameraCoach?: () => void;
  backgroundStudio?: BackgroundStudioSectionProps;
  templateLook?: TemplateLookState;
  templateBackgroundState?: TemplateBackgroundState;
  templateFrameState?: TemplateFrameState;
  templateBeforeAfter?: boolean;
  onOpenTemplates?: () => void;
  onResetTemplateLook?: () => void;
  onToggleTemplateBeforeAfter?: () => void;
  onOpenManualTool?: (tool: 'erase' | 'restore' | 'pen') => void;
  mobileInline?: boolean;
}

export const StudioControls: React.FC<StudioControlsProps> = ({
  activeStep,
  onStepChange,
  hasCutout,
  isProcessing,
  onRequestUpload,
  uploadedFileMeta,
  qualityReport,
  selectedPreset,
  onSelectPreset,
  customWidth,
  customHeight,
  customUnit,
  onCustomChange,
  targetWidth,
  targetHeight,
  hairSettings,
  onHairSettingsChange,
  bodySettings,
  onBodySettingsChange,
  crop,
  onCropChange,
  onAutoCenter,
  toolMode,
  onToolModeChange,
  hairBrushSettings,
  onHairBrushSettingsChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onResetToAiResult,
  downloadPreset,
  onDownloadPresetChange,
  customTargetKb,
  onCustomTargetKbChange,
  estimatedFileInfo,
  onDownloadSingle,
  onDownloadSinglePdf,
  onOpenPrintSheet,
  photoAdjust,
  onPhotoAdjustChange,
  onResetPhotoAdjust,
  photoTransform,
  onPhotoTransformChange,
  border,
  onBorderChange,
  nameDateStrip,
  onNameDateStripChange,
  hdTier,
  onHdTierChange,
  hdTarget,
  onHdTargetChange,
  hdAutoEnhance,
  onHdAutoEnhanceChange,
  hdHdrLook,
  onHdHdrLookChange,
  hdRunning,
  hdProgress,
  hdResult,
  hdError,
  onStartHdConvert,
  onCancelHdConvert,
  onOpenHdCompare,
  onDownloadHd,
  hasOriginalImage = false,
  countryPage = null,
  usPresetId,
  activeUsPreset = null,
  onSelectUsPreset,
  ukPresetId,
  activeUkPreset = null,
  onSelectUkPreset,
  saudiPresetId,
  activeSaudiPreset = null,
  onSelectSaudiPreset,
  pakistanPresetId,
  activePakistanPreset = null,
  onSelectPakistanPreset,
  indiaPresetId,
  activeIndiaPreset = null,
  onSelectIndiaPreset,
  nusukVariant = 'standard',
  onNusukVariantChange,
  embassySize = '2x2_in',
  onEmbassySizeChange,
  saudiLang = 'en',
  exportFormat = 'jpg',
  onExportFormatChange,
  editingEnabled = true,
  hasEditsApplied = false,
  onEnableEditing,
  onRunBackgroundRemoval,
  autoCenterNote = null,
  canUndoAutoCenter = false,
  onUndoAutoCenter,
  softLight,
  onSoftLightChange,
  onResetSoftLight,
  softLightBeforeAfter = false,
  onToggleSoftLightBeforeAfter,
  isSensitivePreset = false,
  photoReportScore = null,
  photoReportHasFail = false,
  onOpenPhotoReport,
  onOpenCameraCoach,
  backgroundStudio,
  templateLook,
  templateBackgroundState,
  templateFrameState,
  templateBeforeAfter = false,
  onOpenTemplates,
  onResetTemplateLook,
  onToggleTemplateBeforeAfter,
  onOpenManualTool,
  mobileInline = false
}) => {
  const isUsPage = countryPage?.id === 'us-visa';
  const isUkPage = countryPage?.id === 'uk-visa';
  const isSaudiHubPage = countryPage?.id === 'saudi-photo';
  const isSaudiAnyPage = Boolean(countryPage?.id.startsWith('saudi'));
  const isPakistanPage = countryPage?.id === 'pakistan-photo';
  const isIndiaPage = countryPage?.id === 'india-photo';
  const isSaudiAr = isSaudiHubPage && saudiLang === 'ar';
  const activeCountryPreset =
    activeUsPreset ??
    activeUkPreset ??
    activeSaudiPreset ??
    activePakistanPreset ??
    activeIndiaPreset ??
    null;
  const editingOffDefault = activeCountryPreset
    ? activeCountryPreset.editingOffByDefault
    : Boolean(countryPage?.editingOffByDefault);
  const isEditingLocked = Boolean(countryPage && editingOffDefault && !editingEnabled);
  const showRejectionWarning = Boolean(countryPage?.rejectionWarning && editingOffDefault);
  const isNoManualCrop = Boolean(activeUkPreset?.noManualCrop);
  const isPassportSeparateKb = Boolean(isUkPage && activeUkPreset?.isPassportPreset);
  const disabled = !hasCutout || isProcessing;
  const cropOrExportDisabled = !(hasCutout || (editingOffDefault && hasOriginalImage)) || isProcessing;
  const stepIdx = STEP_ORDER.indexOf(activeStep);
  const prevStep = stepIdx > 0 ? STEP_ORDER[stepIdx - 1] : null;
  const nextStep = stepIdx < STEP_ORDER.length - 1 ? STEP_ORDER[stepIdx + 1] : null;
  const header = STEP_TITLES[activeStep];

  return (
    <div className={`flex flex-col bg-white dark:bg-slate-900 transition-colors ${mobileInline ? 'w-full min-h-full' : 'h-full min-h-0'}`}>
      {/* Step header */}
      <div className={`shrink-0 border-b border-slate-200 dark:border-slate-800 ${mobileInline ? 'px-3 py-2' : 'px-4 py-3'}`}>
        <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{header.title}</h2>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{header.subtitle}</p>
      </div>

      {/* /us-photo active preset strip */}
      {isUsPage && onSelectUsPreset && (
        <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 px-0.5">
            <span>US Preset</span>
            <span className="font-mono text-teal-700 dark:text-teal-300">
              {activeUsPreset?.allowedFormats.map((f) => f.toUpperCase()).join(' / ')}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {US_PHOTO_PRESETS.map((preset) => {
              const active = usPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`studio-us-preset-${preset.id}`}
                  onClick={() => onSelectUsPreset(preset.id)}
                  className={`px-2 py-1 rounded-md border text-[10px] font-semibold truncate transition-colors ${
                    active
                      ? 'border-blue-600 bg-[#0f294d] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* /uk-photo active preset strip */}
      {isUkPage && onSelectUkPreset && (
        <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
            <span>UK Preset</span>
            <span className="font-mono text-blue-700 dark:text-sky-300">
              {activeUkPreset?.allowedFormats.map((f) => f.toUpperCase()).join(' / ')}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {UK_PHOTO_PRESETS.map((preset) => {
              const active = ukPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`studio-uk-preset-${preset.id}`}
                  onClick={() => onSelectUkPreset(preset.id)}
                  className={`px-2 py-1 rounded-md border text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-blue-600 bg-[#0f2752] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
          {activeUkPreset && (
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 px-0.5">
              <a
                href={activeUkPreset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 dark:text-sky-300 hover:underline font-medium truncate"
              >
                <span className="truncate">{activeUkPreset.sourceLabel}</span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
              </a>
              <span className="inline-flex items-center gap-1 font-mono shrink-0">
                <Calendar className="w-2.5 h-2.5" />
                {activeUkPreset.lastChecked}
              </span>
            </div>
          )}
        </div>
      )}

      {/* /saudi-photo active preset strip */}
      {isSaudiHubPage && onSelectSaudiPreset && (
        <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 px-0.5">
            <span>{isSaudiAr ? 'الإعداد السعودي' : 'Saudi Preset'}</span>
            <span className="font-mono text-emerald-800 dark:text-amber-300">
              {activeSaudiPreset?.allowedFormats.map((f) => f.toUpperCase()).join(' / ')}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {SAUDI_PHOTO_PRESETS.map((preset) => {
              const active = saudiPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`studio-saudi-preset-${preset.id}`}
                  onClick={() => onSelectSaudiPreset(preset.id)}
                  className={`px-2 py-1 rounded-md border text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-amber-400 bg-[#083827] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500'
                  }`}
                >
                  {isSaudiAr ? preset.shortLabelAr : preset.shortLabel}
                </button>
              );
            })}
          </div>
          {saudiPresetId === 'nusuk_hajj_umrah' && onNusukVariantChange && (
            <div className="flex gap-1 pt-0.5">
              <button
                type="button"
                data-testid="studio-nusuk-standard"
                onClick={() => onNusukVariantChange('standard')}
                className={`flex-1 py-1 px-1.5 rounded border text-[10px] font-semibold transition-colors ${
                  nusukVariant === 'standard'
                    ? 'border-amber-400 bg-[#0b4b35] text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                480×640 (200–300 KB)
              </button>
              <button
                type="button"
                data-testid="studio-nusuk-legacy"
                onClick={() => onNusukVariantChange('legacy_200')}
                className={`flex-1 py-1 px-1.5 rounded border text-[10px] font-semibold transition-colors ${
                  nusukVariant === 'legacy_200'
                    ? 'border-amber-400 bg-[#0b4b35] text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                Old 200×200 (≤18 KB)
              </button>
            </div>
          )}
          {saudiPresetId === 'embassy_visa_print' && onEmbassySizeChange && (
            <div className="flex gap-1 pt-0.5">
              <button
                type="button"
                data-testid="studio-embassy-2x2"
                onClick={() => onEmbassySizeChange('2x2_in')}
                className={`flex-1 py-1 px-1.5 rounded border text-[10px] font-semibold transition-colors ${
                  embassySize === '2x2_in'
                    ? 'border-amber-400 bg-[#0b4b35] text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                2×2 inch (600×600)
              </button>
              <button
                type="button"
                data-testid="studio-embassy-4x6"
                onClick={() => onEmbassySizeChange('4x6_cm')}
                className={`flex-1 py-1 px-1.5 rounded border text-[10px] font-semibold transition-colors ${
                  embassySize === '4x6_cm'
                    ? 'border-amber-400 bg-[#0b4b35] text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                4×6 cm (472×709)
              </button>
            </div>
          )}
          {activeSaudiPreset && (
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 px-0.5">
              <a
                href={activeSaudiPreset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-800 dark:text-amber-300 hover:underline font-medium truncate"
              >
                <span className="truncate">{activeSaudiPreset.sourceLabel}</span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
              </a>
              <span className="inline-flex items-center gap-1 font-mono shrink-0">
                <Calendar className="w-2.5 h-2.5" />
                {activeSaudiPreset.lastChecked}
              </span>
            </div>
          )}
        </div>
      )}

      {/* /pakistan-photo active preset strip */}
      {isPakistanPage && onSelectPakistanPreset && (
        <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-sky-50/50 dark:bg-sky-950/20 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 px-0.5">
            <span>Pakistan Preset</span>
            <span className="font-mono text-sky-700 dark:text-sky-300">
              {activePakistanPreset?.allowedFormats.map((f) => f.toUpperCase()).join(' / ')}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {PAKISTAN_PHOTO_PRESETS.map((preset) => {
              const active = pakistanPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`studio-pak-preset-${preset.id}`}
                  onClick={() => onSelectPakistanPreset(preset.id)}
                  className={`px-2 py-1 rounded-md border text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-sky-400 bg-slate-900 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
          {activePakistanPreset && (
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 px-0.5">
              <a
                href={activePakistanPreset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 dark:text-sky-300 hover:underline font-medium truncate"
              >
                <span className="truncate">{activePakistanPreset.sourceLabel}</span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
              </a>
              <span className="inline-flex items-center gap-1 font-mono shrink-0">
                <Calendar className="w-2.5 h-2.5" />
                {activePakistanPreset.lastChecked}
              </span>
            </div>
          )}
        </div>
      )}

      {/* /india-photo active preset strip */}
      {isIndiaPage && onSelectIndiaPreset && (
        <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 px-0.5">
            <span>India Preset</span>
            <span className="font-mono text-indigo-700 dark:text-amber-300">
              {activeIndiaPreset?.allowedFormats.map((f) => f.toUpperCase()).join(' / ')}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {INDIA_PHOTO_PRESETS.map((preset) => {
              const active = indiaPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`studio-india-preset-${preset.id}`}
                  onClick={() => onSelectIndiaPreset(preset.id)}
                  className={`px-2 py-1 rounded-md border text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-amber-400 bg-[#111e3d] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
          {activeIndiaPreset?.signatureSpec && (
            <p className="text-[10px] text-indigo-900 dark:text-amber-200 bg-white/80 dark:bg-slate-900/70 border border-indigo-200/80 dark:border-indigo-800 rounded px-2 py-1 leading-snug">
              <strong>{activeIndiaPreset.signatureSpec.label}:</strong> {activeIndiaPreset.signatureSpec.note}
            </p>
          )}
          {activeIndiaPreset && (
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 px-0.5">
              <a
                href={activeIndiaPreset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-700 dark:text-amber-300 hover:underline font-medium truncate"
              >
                <span className="truncate">{activeIndiaPreset.sourceLabel}</span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
              </a>
              <span className="inline-flex items-center gap-1 font-mono shrink-0">
                <Calendar className="w-2.5 h-2.5" />
                {activeIndiaPreset.lastChecked}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Scrollable active step content */}
      <div key={activeStep} className={`divide-y divide-slate-100 dark:divide-slate-800 animate-studio-fade ${mobileInline ? '' : 'flex-1 min-h-0 overflow-y-auto studio-scroll'}`}>
        {activeStep === 'upload' && (
          <section className="p-4 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">Current Portrait</p>
                  {uploadedFileMeta ? (
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {uploadedFileMeta.width}×{uploadedFileMeta.height} px • {(uploadedFileMeta.sizeBytes / 1024).toFixed(0)} KB
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Ready for replacement</p>
                  )}
                </div>
              </div>

              {qualityReport && (
                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Luma</div>
                    <div className="text-xs font-mono font-bold text-slate-900 dark:text-white mt-0.5">{qualityReport.meanLuma}</div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Sharp</div>
                    <div className="text-xs font-mono font-bold text-slate-900 dark:text-white mt-0.5">{qualityReport.laplacianVariance}</div>
                  </div>
                  <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Status</div>
                    <div className="mt-0.5 flex items-center justify-center">
                      {qualityReport.warnings.length > 0 ? (
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onRequestUpload}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4" />
              Replace / Upload New Photo
            </button>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Uploading a new photo clears current brush strokes and runs Standard background removal. Use the Background, Crop, Refine, and Download steps to edit without re-running removal.
            </p>
          </section>
        )}

        {activeStep === 'background' && (
          <>
            {isEditingLocked && countryPage && (
              <section className="p-4 space-y-3 bg-blue-50/50 dark:bg-blue-950/30">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Editing is off by default for{' '}
                    {activeCountryPreset
                      ? activeSaudiPreset && isSaudiAr
                        ? activeSaudiPreset.labelAr
                        : activeCountryPreset.label
                      : countryPage.navLabel}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Start with sizing, KB check, and Print Studio using your original photo. Enable editing only if you want background removal, colours, or adjustments.
                  </p>
                </div>
                {showRejectionWarning && countryPage.rejectionWarning && (
                  <CountryRejectionBanner
                    warning={isSaudiAr ? 'قد يتم رفض الصور المعدلة في طلبات التأشيرة السعودية والحج والعمرة والإقامة.' : countryPage.rejectionWarning}
                  />
                )}
                {isSaudiAnyPage && (
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg px-2.5 py-1.5 leading-snug">
                    {isSaudiAr ? SAUDI_HIJAB_PRESERVATION_NOTE_AR : SAUDI_HIJAB_PRESERVATION_NOTE}
                  </p>
                )}
                {onEnableEditing && (
                  <button
                    type="button"
                    onClick={onEnableEditing}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
                  >
                    Enable Background & Photo Editing
                  </button>
                )}
              </section>
            )}
            {!isEditingLocked && showRejectionWarning && countryPage?.rejectionWarning && (
              <section className="p-4 space-y-2.5">
                <CountryRejectionBanner
                  warning={isSaudiAr ? 'قد يتم رفض الصور المعدلة في طلبات التأشيرة السعودية والحج والعمرة والإقامة.' : countryPage.rejectionWarning}
                />
                {!hasCutout && onRunBackgroundRemoval && (
                  <button
                    type="button"
                    disabled={isProcessing || !hasOriginalImage}
                    onClick={onRunBackgroundRemoval}
                    className="w-full py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors disabled:opacity-40"
                  >
                    Run Background Removal
                  </button>
                )}
              </section>
            )}
            <div className={isEditingLocked ? 'opacity-50 pointer-events-none select-none' : ''}>
              <ErrorBoundary variant="feature" featureName="Background Studio">
                {backgroundStudio ? (
                  <BackgroundStudioSection {...backgroundStudio} />
                ) : null}
              </ErrorBoundary>
            </div>

            <section className="p-4 space-y-3">
              <div className="flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-slate-400" />
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Border & Name / Date</h3>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'none', label: 'No Border' },
                  { id: 'white', label: 'White' },
                  { id: 'black', label: 'Black' }
                ] as { id: BorderStyleType; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onBorderChange({ ...border, style: opt.id })}
                    className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                      border.style === opt.id
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {border.style !== 'none' && (
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Border Width</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{border.widthPx} px</span>
                  </div>
                  <input type="range" min={1} max={24} step={1} disabled={disabled} value={border.widthPx} onChange={(e) => onBorderChange({ ...border, widthPx: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={nameDateStrip.enabled}
                    disabled={disabled}
                    onChange={(e) => onNameDateStripChange({ ...nameDateStrip, enabled: e.target.checked })}
                    className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Add name & date strip below photo</span>
                </label>

                {nameDateStrip.enabled && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      placeholder="Full name (e.g. Ayesha Khan)"
                      value={nameDateStrip.name}
                      maxLength={48}
                      onChange={(e) => onNameDateStripChange({ ...nameDateStrip, name: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Date (e.g. 26 Dec 2026)"
                        value={nameDateStrip.date}
                        maxLength={32}
                        onChange={(e) => onNameDateStripChange({ ...nameDateStrip, date: e.target.value })}
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const formatted = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                          onNameDateStripChange({ ...nameDateStrip, date: formatted });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                      >
                        Today
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {activeStep === 'crop' && (
          <>
            <section className="p-4 lg:p-5 space-y-2.5 lg:space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] lg:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Photo Size (300 DPI)</h3>
                <span className="text-[11px] lg:text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">{targetWidth} × {targetHeight} px</span>
              </div>

              {isNoManualCrop && (
                <div
                  data-testid="uk-no-manual-crop-notice"
                  className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/40 p-3 space-y-1.5"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                    No Manual Crop for UK Passport Online
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                    Keep your full original photo showing head, shoulders, and upper body (minimum 600×750 px). Switch to UK Passport Print for 35×45 mm paper prints.
                  </p>
                  {(crop.zoom > 1.01 || selectedPreset !== 'original') && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPreset('original');
                        onCropChange({ centerX: 0.5, centerY: 0.5, zoom: 1, rotation: 0 });
                      }}
                      className="text-[11px] font-semibold text-blue-700 dark:text-sky-300 hover:underline"
                    >
                      Reset to uncropped frame
                    </button>
                  )}
                </div>
              )}

              {activeUsPreset && (activeUsPreset.id === 'ds160' || activeUsPreset.id === 'us_passport') && (
                <div className="space-y-1.5 pb-1">
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Square pixels ({activeUsPreset.minWidthPx}–{activeUsPreset.maxWidthPx} px):
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[600, 800, 1000, 1200].map((px) => {
                      const active = targetWidth === px && targetHeight === px;
                      return (
                        <button
                          key={px}
                          type="button"
                          onClick={() => {
                            onSelectPreset('custom');
                            onCustomChange(px, px, 'px');
                          }}
                          className={`py-1.5 px-1 rounded-md border text-[10px] font-mono font-semibold transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {px}px
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeUkPreset && activeUkPreset.allowCustomSizeControls && (
                <div className="space-y-1.5 pb-1">
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {activeUkPreset.id === 'university_id'
                      ? 'Check your university portal dimensions and adjust below:'
                      : activeUkPreset.id === 'cv_linkedin'
                      ? 'Square or portrait pixel sizes:'
                      : 'Portrait digital sizes:'}
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { w: 600, h: 750, label: '600×750' },
                      { w: 800, h: 1000, label: '800×1000' },
                      { w: 800, h: 800, label: '800×800' },
                      { w: 1200, h: 1500, label: '1200×1500' }
                    ].map((dim) => {
                      const active = targetWidth === dim.w && targetHeight === dim.h;
                      return (
                        <button
                          key={dim.label}
                          type="button"
                          onClick={() => {
                            onSelectPreset('custom');
                            onCustomChange(dim.w, dim.h, 'px');
                          }}
                          className={`py-1.5 px-1 rounded-md border text-[10px] font-mono font-semibold transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {dim.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeSaudiPreset && activeSaudiPreset.allowCustomSizeControls && (
                <div className="space-y-1.5 pb-1">
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {isSaudiAr ? 'مقاسات مخصصة للسيرة الذاتية:' : 'Custom CV / job portal dimensions:'}
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { w: 600, h: 750, label: '600×750' },
                      { w: 472, h: 709, label: '4×6 cm' },
                      { w: 800, h: 800, label: '800×800' },
                      { w: 1000, h: 1200, label: '1000×1200' }
                    ].map((dim) => {
                      const active = targetWidth === dim.w && targetHeight === dim.h;
                      return (
                        <button
                          key={dim.label}
                          type="button"
                          onClick={() => {
                            onSelectPreset('custom');
                            onCustomChange(dim.w, dim.h, 'px');
                          }}
                          className={`py-1.5 px-1 rounded-md border text-[10px] font-mono font-semibold transition-colors ${
                            active
                              ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-amber-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {dim.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activePakistanPreset && activePakistanPreset.allowCustomSizeControls && (
                <div className="space-y-1.5 pb-1">
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Quick portal pixel sizes (check advertisement / portal):
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { w: 300, h: 400, label: '300×400' },
                      { w: 350, h: 450, label: '350×450' },
                      { w: 400, h: 500, label: '400×500' },
                      { w: 600, h: 750, label: '600×750' }
                    ].map((dim) => {
                      const active = targetWidth === dim.w && targetHeight === dim.h;
                      return (
                        <button
                          key={dim.label}
                          type="button"
                          onClick={() => {
                            onSelectPreset('custom');
                            onCustomChange(dim.w, dim.h, 'px');
                          }}
                          className={`py-1.5 px-1 rounded-md border text-[10px] font-mono font-semibold transition-colors ${
                            active
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {dim.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeIndiaPreset && activeIndiaPreset.allowCustomSizeControls && (
                <div className="space-y-1.5 pb-1">
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Quick India exam pixel sizes:
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { w: 200, h: 230, label: '200×230' },
                      { w: 350, h: 450, label: '350×450' },
                      { w: 413, h: 531, label: '413×531' },
                      { w: 630, h: 810, label: '630×810' }
                    ].map((dim) => {
                      const active = targetWidth === dim.w && targetHeight === dim.h;
                      return (
                        <button
                          key={dim.label}
                          type="button"
                          onClick={() => {
                            onSelectPreset('custom');
                            onCustomChange(dim.w, dim.h, 'px');
                          }}
                          className={`py-1.5 px-1 rounded-md border text-[10px] font-mono font-semibold transition-colors ${
                            active
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-amber-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {dim.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className={`grid grid-cols-2 gap-1.5 lg:gap-2.5 ${isNoManualCrop ? 'opacity-45 pointer-events-none select-none' : ''}`}>
                {STANDARD_SIZES.map((preset) => {
                  const active = selectedPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isNoManualCrop}
                      onClick={() => onSelectPreset(preset.id)}
                      className={`px-2.5 lg:px-3 py-2 lg:py-2.5 rounded-lg border text-left transition-all ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 ring-1 ring-blue-600/20'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="text-xs lg:text-sm font-bold leading-tight">{preset.shortLabel}</div>
                      <div className="text-[10px] lg:text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">{preset.dimensionsLabel}</div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={isNoManualCrop}
                  onClick={() => onSelectPreset('custom')}
                  className={`col-span-2 px-2.5 py-2 rounded-lg border text-[11px] font-semibold flex items-center justify-between transition-all ${
                    selectedPreset === 'custom'
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span>Custom Dimensions (mm, cm, inch, px)</span>
                  <Crop className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>

              {selectedPreset === 'custom' && !isNoManualCrop && (
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 mb-1">Width</label>
                    <input type="number" min={1} value={customWidth} onChange={(e) => onCustomChange(Number(e.target.value), customHeight, customUnit)} className="w-full px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 mb-1">Height</label>
                    <input type="number" min={1} value={customHeight} onChange={(e) => onCustomChange(customWidth, Number(e.target.value), customUnit)} className="w-full px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 mb-1">Unit</label>
                    <select value={customUnit} onChange={(e) => onCustomChange(customWidth, customHeight, e.target.value as 'mm' | 'cm' | 'inch' | 'px')} className="w-full px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white">
                      <option value="mm">mm</option>
                      <option value="cm">cm</option>
                      <option value="inch">inch</option>
                      <option value="px">px</option>
                    </select>
                  </div>
                </div>
              )}

              {isUsPage && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                  Head guide on canvas: align crown to chin within the 50%–69% oval zone.
                </p>
              )}
              {isUkPage && activeUkPreset && !isNoManualCrop && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                  {activeUkPreset.headSizeRule}
                </p>
              )}
              {isSaudiAnyPage && (
                <p
                  data-testid="saudi-hijab-crop-note"
                  className="text-[11px] text-emerald-900 dark:text-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 rounded-lg px-2.5 py-1.5"
                >
                  {isSaudiAr ? SAUDI_HIJAB_PRESERVATION_NOTE_AR : SAUDI_HIJAB_PRESERVATION_NOTE}
                </p>
              )}
            </section>

            <section className="p-4 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Frame Zoom</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{crop.zoom.toFixed(2)}×</span>
                    <button
                      type="button"
                      data-testid="auto-center-btn"
                      disabled={cropOrExportDisabled || isNoManualCrop}
                      onClick={onAutoCenter}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-semibold disabled:opacity-40"
                    >
                      Auto Center
                    </button>
                    {canUndoAutoCenter && onUndoAutoCenter && (
                      <button
                        type="button"
                        data-testid="undo-auto-center-btn"
                        onClick={onUndoAutoCenter}
                        className="text-slate-600 dark:text-slate-300 hover:underline font-semibold inline-flex items-center gap-0.5"
                      >
                        <Undo2 className="w-3 h-3" /> Undo
                      </button>
                    )}
                  </div>
                </div>
                <input type="range" min={1} max={3} step={0.02} disabled={cropOrExportDisabled || isNoManualCrop} value={crop.zoom} onChange={(e) => onCropChange({ ...crop, zoom: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                {autoCenterNote && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                    {autoCenterNote}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  disabled={cropOrExportDisabled}
                  onClick={() => onPhotoTransformChange({ ...photoTransform, rotateDeg: (photoTransform.rotateDeg + 270) % 360 })}
                  className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1 disabled:opacity-40 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> -90°
                </button>
                <button
                  type="button"
                  disabled={cropOrExportDisabled}
                  onClick={() => onPhotoTransformChange({ ...photoTransform, rotateDeg: (photoTransform.rotateDeg + 90) % 360 })}
                  className="py-2 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1 disabled:opacity-40 transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5" /> +90°
                </button>
                <button
                  type="button"
                  disabled={cropOrExportDisabled}
                  onClick={() => onPhotoTransformChange({ ...photoTransform, flipX: !photoTransform.flipX })}
                  className={`py-2 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 transition-colors ${
                    photoTransform.flipX
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip
                </button>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Straighten</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{photoTransform.straightenDeg > 0 ? '+' : ''}{photoTransform.straightenDeg.toFixed(1)}°</span>
                    {photoTransform.straightenDeg !== 0 && (
                      <button type="button" onClick={() => onPhotoTransformChange({ ...photoTransform, straightenDeg: 0 })} className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">Reset</button>
                    )}
                  </div>
                </div>
                <input type="range" min={-15} max={15} step={0.5} disabled={cropOrExportDisabled} value={photoTransform.straightenDeg} onChange={(e) => onPhotoTransformChange({ ...photoTransform, straightenDeg: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
              </div>
            </section>
          </>
        )}

        {activeStep === 'refine' && (
          <>
            {isSensitivePreset ? (
              <section
                data-testid="templates-sensitive-warning"
                className="p-4 bg-amber-50/70 dark:bg-amber-950/25 border-b border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-start gap-2 rounded-lg border border-amber-300/80 dark:border-amber-800 bg-amber-100/80 dark:bg-amber-950/60 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 leading-snug">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Templates hidden for this preset:</span>{' '}
                    Edited photos may be rejected. Only the required plain colour is allowed.
                  </div>
                </div>
              </section>
            ) : (
              onOpenTemplates && (() => {
                const lookActive = Boolean(templateLook && hasActiveTemplateLook(templateLook));
                const bgActive = Boolean(
                  templateBackgroundState && hasActiveTemplateBackground(templateBackgroundState)
                );
                const frameActive = Boolean(
                  templateFrameState && hasActiveTemplateFrame(templateFrameState)
                );
                const anyTemplateActive = lookActive || bgActive || frameActive;
                const activeParts: string[] = [];
                if (lookActive && templateLook) {
                  activeParts.push(
                    `${
                      templateLook.templateId
                        ? getPhotoLookPresetById(templateLook.templateId).name
                        : 'Custom Look'
                    } (${templateLook.strength}%)`
                  );
                }
                if (bgActive && templateBackgroundState?.backgroundId) {
                  activeParts.push(
                    getBackgroundPresetById(templateBackgroundState.backgroundId).name
                  );
                }
                if (frameActive && templateFrameState && templateFrameState.presetId !== 'none') {
                  const framePreset = getFramePresetById(templateFrameState.presetId);
                  if (framePreset) activeParts.push(framePreset.name);
                }
                return (
                  <section
                    data-testid="templates-refine-section"
                    className="p-4 space-y-2.5 bg-indigo-50/40 dark:bg-indigo-950/15 border-b border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                          Templates
                        </h3>
                      </div>
                      {anyTemplateActive && onResetTemplateLook && (
                        <button
                          type="button"
                          data-testid="inline-template-reset"
                          disabled={!hasOriginalImage || isProcessing}
                          onClick={onResetTemplateLook}
                          className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                      {anyTemplateActive
                        ? `Active: ${activeParts.join(' • ')}`
                        : 'Browse 10 Looks, 20 Backgrounds & 10 Frames with live previews of your photo. Applies to download and print.'}
                    </p>

                    <button
                      type="button"
                      data-testid="open-templates-btn"
                      disabled={!hasOriginalImage || isProcessing}
                      onClick={onOpenTemplates}
                      className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Templates
                    </button>

                    {anyTemplateActive && onToggleTemplateBeforeAfter && (
                      <button
                        type="button"
                        data-testid="inline-template-before-after"
                        onClick={onToggleTemplateBeforeAfter}
                        className={`w-full py-1.5 px-3 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          templateBeforeAfter
                            ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {templateBeforeAfter ? 'Showing Before (click for After)' : 'Compare Before / After'}
                      </button>
                    )}
                  </section>
                );
              })()
            )}

            {softLight && onSoftLightChange && (
              <section
                data-testid="soft-light-section"
                className="p-4 space-y-2.5 bg-amber-50/40 dark:bg-amber-950/15 border-b border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      Soft Light Fix
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        data-testid="soft-light-toggle"
                        disabled={!hasOriginalImage || isProcessing}
                        checked={softLight.enabled}
                        onChange={(e) =>
                          onSoftLightChange({ ...softLight, enabled: e.target.checked })
                        }
                        className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-amber-600 focus:ring-amber-500"
                      />
                      <span>{softLight.enabled ? 'On' : 'Off'}</span>
                    </label>
                    {onResetSoftLight && (
                      <button
                        type="button"
                        data-testid="soft-light-reset"
                        disabled={!hasOriginalImage || isProcessing}
                        onClick={onResetSoftLight}
                        className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {isSensitivePreset && (
                  <p
                    data-testid="soft-light-warning"
                    className="text-[10px] text-amber-900 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-800 rounded-lg px-2.5 py-1.5 leading-snug"
                  >
                    Off by default for visa, passport, and test presets. Edited photos may be rejected — check your portal notice first.
                  </p>
                )}

                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                  Gently lifts one-side shadows, balances exposure and white balance. Keeps natural skin tone — no whitening, smoothing, or reshaping.
                </p>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Strength</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {softLight.strength}
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="soft-light-slider"
                    min={0}
                    max={100}
                    step={1}
                    disabled={!hasOriginalImage || isProcessing || !softLight.enabled}
                    value={softLight.strength}
                    onChange={(e) =>
                      onSoftLightChange({ ...softLight, strength: Number(e.target.value) })
                    }
                    className="studio-slider w-full disabled:opacity-40"
                  />
                </div>

                {onToggleSoftLightBeforeAfter && (
                  <button
                    type="button"
                    data-testid="soft-light-before-after"
                    disabled={!hasOriginalImage || !softLight.enabled}
                    onClick={onToggleSoftLightBeforeAfter}
                    className={`w-full py-1.5 px-3 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors ${
                      softLightBeforeAfter
                        ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {softLightBeforeAfter ? 'Showing Before (click for After)' : 'Compare Before / After'}
                  </button>
                )}
              </section>
            )}
            {isEditingLocked && countryPage && (
              <section className="p-4 space-y-3 bg-blue-50/50 dark:bg-blue-950/30">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Editing is off by default for {activeCountryPreset ? activeCountryPreset.label : countryPage.navLabel}
                </p>
                {showRejectionWarning && countryPage.rejectionWarning && (
                  <CountryRejectionBanner warning={countryPage.rejectionWarning} />
                )}
                {onEnableEditing && (
                  <button
                    type="button"
                    onClick={onEnableEditing}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
                  >
                    Enable Background & Photo Editing
                  </button>
                )}
              </section>
            )}
            <section data-tip-target="hair-controls" className={`p-4 space-y-2.5 bg-blue-50/30 dark:bg-blue-950/20 ${isEditingLocked ? 'opacity-50 pointer-events-none select-none' : ''}`}>
              {isSaudiAnyPage && (
                <div
                  data-testid="saudi-hijab-refine-note"
                  className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 px-2.5 py-2 text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug"
                >
                  {isSaudiAr ? SAUDI_HIJAB_PRESERVATION_NOTE_AR : SAUDI_HIJAB_PRESERVATION_NOTE}
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">Hair Controls</h3>
                </div>
                <button type="button" disabled={disabled} onClick={onResetToAiResult} className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 disabled:opacity-40">
                  <RotateCcw className="w-3 h-3" /> Reset to AI result
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Hair Edge Cleanup</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{hairSettings.edgeCleanupPx > 0 ? '+' : ''}{hairSettings.edgeCleanupPx.toFixed(1)} px</span>
                </div>
                <input type="range" min={-3} max={3} step={0.1} disabled={disabled} value={hairSettings.edgeCleanupPx} onChange={(e) => onHairSettingsChange({ ...hairSettings, edgeCleanupPx: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Hair Edge Softness</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{hairSettings.edgeSoftnessPx.toFixed(1)} px</span>
                </div>
                <input type="range" min={0} max={3} step={0.1} disabled={disabled} value={hairSettings.edgeSoftnessPx} onChange={(e) => onHairSettingsChange({ ...hairSettings, edgeSoftnessPx: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Hair Gap Cleaner</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{hairSettings.gapCleaner}</span>
                </div>
                <input type="range" min={0} max={100} step={1} disabled={disabled} value={hairSettings.gapCleaner} onChange={(e) => onHairSettingsChange({ ...hairSettings, gapCleaner: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Fine Strands</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{hairSettings.fineStrands}</span>
                </div>
                <input type="range" min={0} max={100} step={1} disabled={disabled} value={hairSettings.fineStrands} onChange={(e) => onHairSettingsChange({ ...hairSettings, fineStrands: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Color Spill Removal</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{hairSettings.colorSpillRemoval}</span>
                </div>
                <input type="range" min={0} max={100} step={1} disabled={disabled} value={hairSettings.colorSpillRemoval} onChange={(e) => onHairSettingsChange({ ...hairSettings, colorSpillRemoval: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
              </div>

              <div data-tip-target="hair-brush" className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      if (onOpenManualTool) {
                        onOpenManualTool('erase');
                        return;
                      }
                      onHairBrushSettingsChange({ ...hairBrushSettings, mode: 'erase-gap' });
                      onToolModeChange(toolMode === 'hair-brush' && hairBrushSettings.mode === 'erase-gap' ? 'frame' : 'hair-brush');
                    }}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-40 ${
                      toolMode === 'hair-brush' && hairBrushSettings.mode === 'erase-gap'
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Eraser className="w-3.5 h-3.5" /> Erase gap
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      if (onOpenManualTool) {
                        onOpenManualTool('restore');
                        return;
                      }
                      onHairBrushSettingsChange({ ...hairBrushSettings, mode: 'restore-strand' });
                      onToolModeChange(toolMode === 'hair-brush' && hairBrushSettings.mode === 'restore-strand' ? 'frame' : 'hair-brush');
                    }}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-40 ${
                      toolMode === 'hair-brush' && hairBrushSettings.mode === 'restore-strand'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Paintbrush className="w-3.5 h-3.5" /> Restore strand
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="font-medium text-slate-600 dark:text-slate-300">Size</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{hairBrushSettings.sizePx} px</span>
                    </div>
                    <input type="range" min={1} max={60} step={1} disabled={disabled} value={hairBrushSettings.sizePx} onChange={(e) => onHairBrushSettingsChange({ ...hairBrushSettings, sizePx: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="font-medium text-slate-600 dark:text-slate-300">Soft Edge</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{100 - hairBrushSettings.hardnessPct}%</span>
                    </div>
                    <input type="range" min={0} max={100} step={5} disabled={disabled} value={100 - hairBrushSettings.hardnessPct} onChange={(e) => onHairBrushSettingsChange({ ...hairBrushSettings, hardnessPct: 100 - Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                  </div>
                </div>

                {/* Mobile-only Undo/Redo (desktop has Undo/Redo on the left tool rail) */}
                <div className="flex items-center gap-2 lg:hidden">
                  <button type="button" disabled={!canUndo} onClick={onUndo} className="flex-1 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1 disabled:opacity-35">
                    <Undo2 className="w-3.5 h-3.5" /> Undo
                  </button>
                  <button type="button" disabled={!canRedo} onClick={onRedo} className="flex-1 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1 disabled:opacity-35">
                    <Redo2 className="w-3.5 h-3.5" /> Redo
                  </button>
                </div>
              </div>
            </section>

            <section className="p-4 lg:p-5 space-y-2.5 lg:space-y-3.5">
              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-slate-400" />
                <h3 className="text-[11px] lg:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Body, Face & Clothes Edges</h3>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:gap-4">
                <div>
                  <div className="flex justify-between text-[11px] lg:text-xs mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Edge Cleanup</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{bodySettings.cleanupPx > 0 ? '+' : ''}{bodySettings.cleanupPx.toFixed(1)}</span>
                  </div>
                  <input type="range" min={-3} max={3} step={0.1} disabled={disabled} value={bodySettings.cleanupPx} onChange={(e) => onBodySettingsChange({ ...bodySettings, cleanupPx: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] lg:text-xs mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Edge Softness</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{bodySettings.softnessPx.toFixed(1)}</span>
                  </div>
                  <input type="range" min={0} max={3} step={0.1} disabled={disabled} value={bodySettings.softnessPx} onChange={(e) => onBodySettingsChange({ ...bodySettings, softnessPx: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs lg:text-sm text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                <input type="checkbox" checked={bodySettings.spillFix} disabled={disabled} onChange={(e) => onBodySettingsChange({ ...bodySettings, spillFix: e.target.checked })} className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500" />
                <span>Body & clothes spill fix</span>
              </label>
            </section>

            <section data-tip-target="photo-adjust" className="p-4 lg:p-5 space-y-2.5 lg:space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-amber-500" />
                  <h3 className="text-[11px] lg:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Photo Adjust</h3>
                </div>
                <button type="button" disabled={disabled} onClick={onResetPhotoAdjust} className="text-[11px] lg:text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40">
                  Reset
                </button>
              </div>

              <p className="text-[11px] lg:text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-900/70 rounded-lg px-2.5 py-1.5 leading-snug">
                Note: Passport, visa, and exam forms may not allow edited photos.
              </p>

              <div className="grid grid-cols-2 gap-x-3 lg:gap-x-4 gap-y-2.5 lg:gap-y-3.5">
                <div>
                  <div className="flex justify-between text-[11px] lg:text-xs mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Brightness</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{photoAdjust.brightness}</span>
                  </div>
                  <input type="range" min={-50} max={50} step={1} disabled={disabled} value={photoAdjust.brightness} onChange={(e) => onPhotoAdjustChange({ ...photoAdjust, brightness: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] lg:text-xs mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Contrast</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{photoAdjust.contrast}</span>
                  </div>
                  <input type="range" min={-50} max={50} step={1} disabled={disabled} value={photoAdjust.contrast} onChange={(e) => onPhotoAdjustChange({ ...photoAdjust, contrast: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] lg:text-xs mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Warmth</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{photoAdjust.warmth}</span>
                  </div>
                  <input type="range" min={-50} max={50} step={1} disabled={disabled} value={photoAdjust.warmth} onChange={(e) => onPhotoAdjustChange({ ...photoAdjust, warmth: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] lg:text-xs mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Sharpness</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{photoAdjust.sharpness}</span>
                  </div>
                  <input type="range" min={0} max={100} step={1} disabled={disabled} value={photoAdjust.sharpness} onChange={(e) => onPhotoAdjustChange({ ...photoAdjust, sharpness: Number(e.target.value) })} className="studio-slider w-full disabled:opacity-40" />
                </div>
              </div>
            </section>
          </>
        )}

        {activeStep === 'download' && (
          <>
            <section className="p-4 lg:p-5 space-y-3.5 lg:space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] lg:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Export & Print</h3>
                {estimatedFileInfo && (
                  <span data-testid="live-final-kb" className="text-[11px] lg:text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {(estimatedFileInfo.sizeBytes / 1024).toFixed(1)} KB • {estimatedFileInfo.width}×{estimatedFileInfo.height}
                  </span>
                )}
              </div>

              {hasOriginalImage && onOpenPhotoReport && photoReportScore !== null && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenPhotoReport}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${
                      photoReportHasFail
                        ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
                        : photoReportScore >= 88
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                        : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <span>Photo Report</span>
                    <span className="font-mono tabular-nums">{photoReportScore}/100</span>
                  </button>
                  {onOpenCameraCoach && (
                    <button
                      type="button"
                      onClick={onOpenCameraCoach}
                      title="Retake with Live Camera Coach"
                      className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" /> Retake
                    </button>
                  )}
                </div>
              )}

              {countryPage && (
                <CountryPassFailCard
                  config={countryPage}
                  widthPx={estimatedFileInfo?.width ?? targetWidth}
                  heightPx={estimatedFileInfo?.height ?? targetHeight}
                  fileSizeBytes={estimatedFileInfo?.sizeBytes ?? null}
                  dpi={300}
                  hasPhoto={hasOriginalImage}
                  usPreset={activeUsPreset}
                  ukPreset={activeUkPreset}
                  saudiPreset={activeSaudiPreset}
                  pakistanPreset={activePakistanPreset}
                  indiaPreset={activeIndiaPreset}
                  nusukVariant={nusukVariant}
                  saudiLang={saudiLang}
                  exportFormat={exportFormat}
                  cropZoom={crop.zoom}
                  selectedPresetId={selectedPreset}
                />
              )}

              {showRejectionWarning && countryPage?.rejectionWarning && (editingEnabled || hasEditsApplied) && (
                <CountryRejectionBanner
                  warning={isSaudiAr ? 'قد يتم رفض الصور المعدلة في طلبات التأشيرة السعودية والحج والعمرة والإقامة.' : countryPage.rejectionWarning}
                />
              )}

              {!isPassportSeparateKb && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                    <span>
                      {activeCountryPreset
                        ? `${activeSaudiPreset && isSaudiAr ? activeSaudiPreset.shortLabelAr : activeCountryPreset.shortLabel} KB Target`
                        : countryPage
                        ? `${countryPage.navLabel} KB Limit`
                        : 'Portal Limit (HEC, PPSC, FPSC, NUST)'}
                    </span>
                    <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                      {downloadPreset === 'custom_kb' ? `Max ${customTargetKb} KB` : downloadPreset === 'under_50kb' ? '< 50 KB' : 'Auto'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cropOrExportDisabled || (activeCountryPreset?.minKb !== undefined && activeCountryPreset.minKb >= 50)}
                      onClick={() => {
                        onExportFormatChange?.('jpg');
                        onDownloadPresetChange('under_50kb');
                      }}
                      title={activeCountryPreset?.minKb && activeCountryPreset.minKb >= 50 ? `Minimum ${activeCountryPreset.minKb} KB for ${activeCountryPreset.label}` : 'Compress JPEG under 50 KB'}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap transition-colors disabled:opacity-40 ${
                        downloadPreset === 'under_50kb'
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      Compress under 50 KB
                    </button>
                    <div className="flex items-center gap-1 ml-auto">
                      <label htmlFor="custom-kb-input" className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Custom KB
                      </label>
                      <input
                        id="custom-kb-input"
                        type="number"
                        min={activeCountryPreset?.minKb ?? countryPage?.minKb ?? 5}
                        max={activeCountryPreset?.maxKb ?? countryPage?.maxKb ?? 10240}
                        disabled={cropOrExportDisabled}
                        value={customTargetKb}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val)) {
                            onCustomTargetKbChange(Math.max(2, Math.min(10240, val)));
                            onExportFormatChange?.('jpg');
                            onDownloadPresetChange('custom_kb');
                          }
                        }}
                        className="w-16 px-1.5 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <input
                    type="range"
                    aria-label="Custom target KB"
                    min={activeCountryPreset?.minKb ?? countryPage?.minKb ?? 5}
                    max={Math.min(1024, Math.max(200, activeCountryPreset?.maxKb ?? countryPage?.maxKb ?? 200))}
                    step={1}
                    disabled={cropOrExportDisabled}
                    value={Math.min(1024, customTargetKb)}
                    onChange={(e) => {
                      onCustomTargetKbChange(Number(e.target.value));
                      onExportFormatChange?.('jpg');
                      onDownloadPresetChange('custom_kb');
                    }}
                    className="studio-slider w-full disabled:opacity-40"
                  />
                </div>
              )}

              {activeCountryPreset ? (
                <div
                  className="space-y-2"
                  data-testid={
                    isUkPage
                      ? 'uk-download-formats'
                      : isSaudiAnyPage
                      ? 'saudi-download-formats'
                      : isPakistanPage
                      ? 'pak-download-formats'
                      : isIndiaPage
                      ? 'india-download-formats'
                      : 'us-download-formats'
                  }
                >
                  <div className="grid grid-cols-2 gap-2">
                    {activeCountryPreset.allowedFormats.includes('jpg') && (
                      <button
                        type="button"
                        disabled={cropOrExportDisabled}
                        onClick={() => {
                          onExportFormatChange?.('jpg');
                          onDownloadSingle(
                            !isPassportSeparateKb && (downloadPreset === 'under_50kb' || downloadPreset === 'custom_kb')
                              ? downloadPreset
                              : 'std_jpg'
                          );
                        }}
                        className={`${
                          isSaudiAnyPage
                            ? 'saudi-cta-animated bg-[#083827] hover:bg-[#0e4d37] border border-amber-300/40'
                            : isUkPage
                            ? 'uk-cta-animated bg-[#0f2752] hover:bg-[#173a78]'
                            : isPakistanPage
                            ? 'pak-cta-animated bg-slate-900 hover:bg-slate-800 border border-sky-400/40'
                            : isIndiaPage
                            ? 'india-cta-animated bg-[#111e3d] hover:bg-[#1a2e5c] border border-amber-300/40'
                            : 'us-cta-animated bg-[#0f294d] hover:bg-[#163a6b]'
                        } col-span-2 py-2.5 px-3 rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40`}
                      >
                        <Download className={`w-3.5 h-3.5 ${isSaudiAnyPage || isIndiaPage ? 'text-amber-300' : isUkPage || isPakistanPage ? 'text-sky-300' : 'text-teal-300'}`} />
                        {!isPassportSeparateKb && downloadPreset === 'under_50kb'
                          ? 'Download JPG (< 50 KB)'
                          : !isPassportSeparateKb && downloadPreset === 'custom_kb'
                          ? `Download JPG (Max ${customTargetKb} KB)`
                          : 'Download JPG'}
                      </button>
                    )}

                    {activeCountryPreset.allowedFormats.includes('png') && (
                      <button
                        type="button"
                        disabled={cropOrExportDisabled}
                        onClick={() => {
                          onExportFormatChange?.('png');
                          onDownloadSingle('high_png');
                        }}
                        className={`${!activeCountryPreset.allowedFormats.includes('jpg') || activeCountryPreset.allowedFormats.length === 2 ? 'col-span-2' : ''} py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors`}
                      >
                        <Download className="w-3.5 h-3.5" /> Download PNG
                      </button>
                    )}

                    {activeCountryPreset.allowedFormats.includes('webp') && (
                      <button
                        type="button"
                        disabled={cropOrExportDisabled}
                        onClick={() => {
                          onExportFormatChange?.('webp');
                          onDownloadSingle('std_webp');
                        }}
                        className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" /> Download WebP
                      </button>
                    )}

                    {activeCountryPreset.allowedFormats.includes('pdf') && (
                      <button
                        type="button"
                        disabled={cropOrExportDisabled}
                        onClick={() => {
                          onExportFormatChange?.('pdf');
                          onDownloadSinglePdf();
                        }}
                        className={`${activeCountryPreset.allowedFormats.length <= 2 || activeCountryPreset.allowedFormats.length === 4 ? 'col-span-2' : ''} py-2 px-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors`}
                      >
                        <FileText className="w-3.5 h-3.5" /> Download PDF
                      </button>
                    )}
                  </div>

                  {activeCountryPreset.allowedFormats.length === 1 && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Only {activeCountryPreset.allowedFormats[0].toUpperCase()} is offered for {activeCountryPreset.label}. Switch presets for PNG, WebP, or PDF.
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex items-stretch gap-2">
                    <button type="button" disabled={cropOrExportDisabled} onClick={() => onDownloadSingle('high_png')} className="flex-1 min-w-0 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40">
                      <Download className="w-3.5 h-3.5 shrink-0" /> High-Res PNG
                    </button>
                    {(estimatedFileInfo?.width ?? targetWidth) > 0 && (estimatedFileInfo?.height ?? targetHeight) > 0 && (
                      <span
                        data-testid="download-output-px"
                        className="shrink-0 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-[11px] font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap flex items-center justify-center"
                        title="Output dimensions in pixels"
                      >
                        {estimatedFileInfo?.width ?? targetWidth} × {estimatedFileInfo?.height ?? targetHeight} px
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button type="button" disabled={cropOrExportDisabled} onClick={onDownloadSinglePdf} className="py-2 px-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors disabled:opacity-40 whitespace-nowrap">
                      <FileText className="w-3.5 h-3.5 shrink-0" /> PDF
                    </button>
                    <button type="button" disabled={cropOrExportDisabled} onClick={() => onDownloadSingle('std_jpg')} className="py-2 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1 disabled:opacity-40 transition-colors whitespace-nowrap">
                      <Download className="w-3.5 h-3.5 shrink-0" /> JPG
                    </button>
                    <button type="button" disabled={cropOrExportDisabled} onClick={() => onDownloadSingle(downloadPreset === 'custom_kb' ? 'custom_kb' : 'under_50kb')} className="py-2 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1 disabled:opacity-40 transition-colors whitespace-nowrap">
                      <Download className="w-3.5 h-3.5 shrink-0" /> {downloadPreset === 'custom_kb' ? `<${customTargetKb}KB` : '<50KB'}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                data-tip-target="print-sheet-btn"
                disabled={cropOrExportDisabled}
                onClick={onOpenPrintSheet}
                className={`w-full py-2.5 px-4 rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40 ${
                  isUsPage
                    ? 'us-cta-animated bg-blue-600 hover:bg-blue-700 border border-teal-300/35'
                    : isUkPage
                    ? 'uk-cta-animated bg-blue-600 hover:bg-blue-700 border border-sky-300/40'
                    : isSaudiAnyPage
                    ? 'saudi-cta-animated bg-[#0b4b35] hover:bg-[#116046] border border-amber-300/40'
                    : isPakistanPage
                    ? 'pak-cta-animated bg-[#0f2752] hover:bg-[#173a78] border border-sky-300/40'
                    : isIndiaPage
                    ? 'india-cta-animated bg-[#1b2f5c] hover:bg-[#243d78] border border-amber-300/40'
                    : 'border border-slate-900 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors'
                }`}
              >
                <Printer className="w-4 h-4" />
                {activeUsPreset?.highlightPrintStudio
                  ? 'Open 2×2 Print Studio (4×6 / A4)'
                  : activeUkPreset?.highlightPrintStudio
                  ? 'Open 35×45 mm Print Studio (4×6 / A4)'
                  : activeSaudiPreset?.printPresetId === 'saudi_iqama'
                  ? 'Open 40×60 mm Print Studio (4×6 / A4)'
                  : activeSaudiPreset?.id === 'embassy_visa_print'
                  ? 'Open 2×2 in Print Studio (4×6 / A4)'
                  : activePakistanPreset?.highlightPrintStudio
                  ? 'Open 35×45 mm Print Studio (4×6 / A4)'
                  : activeIndiaPreset?.id === 'passport_seva'
                  ? 'Open Passport Seva Print Studio (4×6 / A4)'
                  : 'Generate Print Sheet (4×6 / A4)'}
              </button>

              {/* Separate Custom KB Compressor for UK Passport Presets (keeps 50 KB min passport exports separate) */}
              {isPassportSeparateKb && (
                <div
                  data-testid="uk-separate-kb-compressor"
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/60 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                      Custom KB Compressor
                    </span>
                    <span className="text-[10px] font-mono text-blue-700 dark:text-sky-300">
                      Separate from passport
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                    UK passports require at least 50 KB. Use this separate compressor for university cards or custom portals needing smaller JPEGs.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      aria-label="Separate custom target KB"
                      min={15}
                      max={500}
                      step={5}
                      disabled={cropOrExportDisabled}
                      value={Math.min(500, customTargetKb)}
                      onChange={(e) => onCustomTargetKbChange(Number(e.target.value))}
                      className="studio-slider flex-1 disabled:opacity-40"
                    />
                    <input
                      type="number"
                      aria-label="Separate custom target KB value"
                      min={10}
                      max={5120}
                      disabled={cropOrExportDisabled}
                      value={customTargetKb}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) {
                          onCustomTargetKbChange(Math.max(5, Math.min(5120, val)));
                        }
                      }}
                      className="w-16 px-1.5 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={cropOrExportDisabled}
                    onClick={() => onDownloadSingle('custom_kb')}
                    className="w-full py-1.5 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Compress &amp; Download Custom KB ({customTargetKb} KB)
                  </button>
                </div>
              )}
            </section>

            {/* High Resolution Converter (UpscalerJS — lazy loaded only when selected & started) */}
            <section className="p-4 space-y-3 bg-blue-50/25 dark:bg-blue-950/20">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    High Resolution Converter
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  {(() => {
                    const dims = computeTargetDimensions(targetWidth, targetHeight, hdTarget);
                    return `${dims.width}×${dims.height} px`;
                  })()}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Upscales your cropped photo locally using tiles (model downloads only when you convert). Does not re-run background removal.
              </p>

              {/* Model tier selector */}
              <div className="grid grid-cols-3 gap-1.5">
                {HD_MODEL_ORDER.map((tier) => {
                  const meta = HD_MODELS[tier];
                  const active = hdTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={hdRunning}
                      onClick={() => onHdTierChange(tier)}
                      title={`${meta.label} (${meta.shortDesc})`}
                      className={`py-2 px-1.5 rounded-lg border text-center transition-all disabled:opacity-50 ${
                        active
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/70 text-blue-800 dark:text-blue-200 ring-1 ring-blue-600/20'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="text-xs font-bold leading-tight">{meta.label}</div>
                      <div className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{tier === 'slim' ? 'Standard' : tier === 'medium' ? 'Balanced' : 'HD'}</div>
                    </button>
                  );
                })}
              </div>

              {/* 2K / 4K target selector */}
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { id: '2k' as HdResolutionTarget, label: '2K (2048 px)' },
                  { id: '4k' as HdResolutionTarget, label: '4K (4096 px)' }
                ]).map((opt) => {
                  const dims = computeTargetDimensions(targetWidth, targetHeight, opt.id);
                  const active = hdTarget === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={hdRunning}
                      onClick={() => onHdTargetChange(opt.id)}
                      className={`py-1.5 px-2.5 rounded-lg border text-left transition-all disabled:opacity-50 ${
                        active
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/70 text-blue-800 dark:text-blue-200'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="text-[11px] font-bold leading-tight">{opt.label}</div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{dims.width}×{dims.height}</div>
                    </button>
                  );
                })}
              </div>

              {/* Auto Enhance & HDR Look slider */}
              <div className="space-y-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
                <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <span>Auto Enhance</span>
                  <input
                    type="checkbox"
                    checked={hdAutoEnhance}
                    onChange={(e) => onHdAutoEnhanceChange(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                  />
                </label>
                <div>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="font-medium text-slate-600 dark:text-slate-300">HDR Look</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{hdHdrLook}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={hdHdrLook}
                    onChange={(e) => onHdHdrLookChange(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              {/* Convert / Progress + Cancel */}
              {hdRunning && hdProgress ? (
                <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 p-3 space-y-2 animate-studio-fade">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">{hdProgress.label}</span>
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0">{hdProgress.percent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-150"
                      style={{ width: `${hdProgress.percent}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">{hdProgress.detail}</p>
                  {hdProgress.fellBackFrom && (
                    <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      Switched from {HD_MODELS[hdProgress.fellBackFrom].modelId} to lighter {hdProgress.activeModelId}.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={onCancelHdConvert}
                    className="w-full py-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/70 text-red-700 dark:text-red-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Square className="w-3 h-3 fill-current" /> Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onStartHdConvert}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
                >
                  <Sparkles className="w-4 h-4" />
                  Convert to {hdTarget.toUpperCase()} ({HD_MODELS[hdTier].label})
                </button>
              )}

              {hdError && !hdRunning && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-[11px] text-red-800 dark:text-red-200 break-words">
                  {hdError}
                </div>
              )}

              {hdResult && !hdRunning && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/40 p-3 space-y-2 animate-studio-fade">
                  <div className="text-[11px] text-emerald-900 dark:text-emerald-200 font-semibold leading-snug">
                    Ready: <span className="font-mono">{hdResult.width}×{hdResult.height} px</span> via <span className="font-mono">{hdResult.modelId}</span>
                    {hdResult.fellBack && (
                      <span className="block text-[10px] text-amber-700 dark:text-amber-300 mt-0.5">
                        Fallback used (requested {HD_MODELS[hdResult.requestedModel].modelId})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onOpenHdCompare}
                    className="w-full py-1.5 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <ZoomIn className="w-3.5 h-3.5" /> Before / After Zoom
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDownloadHd('png')}
                      className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> {hdTarget.toUpperCase()} PNG
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadHd('jpg')}
                      className="py-1.5 px-2.5 rounded-lg border border-emerald-600/40 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> {hdTarget.toUpperCase()} JPG
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Prev / Next Step footer (hidden in mobileInline since single row sits between photo and settings) */}
      {!mobileInline && (
        <div className="shrink-0 px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!prevStep}
            onClick={() => prevStep && onStepChange(prevStep)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>

          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
            {stepIdx + 1} / {STEP_ORDER.length}
          </span>

          <button
            type="button"
            disabled={!nextStep}
            onClick={() => nextStep && onStepChange(nextStep)}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
