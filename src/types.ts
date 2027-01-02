export type BgColorType =
  | 'transparent'
  | 'white'
  | 'lightblue'
  | 'blue'
  | 'red'
  | 'pink'
  | 'custom';

export type PresetSizeId = 'original' | 'stamp' | 'passport' | 'us_visa' | 'custom';

export interface PhotoSize {
  id: PresetSizeId;
  name: string;
  shortLabel: string;
  dimensionsLabel: string;
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  description: string;
}

export type DownloadPreset = 'high_png' | 'std_jpg' | 'std_webp' | 'under_50kb' | 'custom_kb';

export type StudioToolMode = 'frame' | 'pan' | 'hair-brush' | 'pen';

export type StudioStepId = 'upload' | 'background' | 'crop' | 'refine' | 'download';

export type HairBrushMode = 'erase-gap' | 'restore-strand';

export interface HairBrushSettings {
  mode: HairBrushMode;
  sizePx: number; // 1 to 60 px (exact image pixels so 1px works cleanly at 800%)
  hardnessPct: number; // 0 to 100 (softness = 100 - hardnessPct)
  opacityPct?: number; // 10 to 100, default 100
}

export interface HairSettings {
  edgeCleanupPx: number; // -3 to +3, default 0
  edgeSoftnessPx: number; // 0 to 3, default 0 (OFF)
  gapCleaner: number; // 0 to 100, default 0 (OFF)
  fineStrands: number; // 0 to 100, default 0 (OFF)
  colorSpillRemoval: number; // 0 to 100, default 0 (OFF; colour decontamination only, never alters alpha)
}

export interface BodyEdgeSettings {
  cleanupPx: number; // -3 to +3, default 0
  softnessPx: number; // 0 to 3, default 0 (OFF)
  spillFix: boolean; // default false (OFF)
}

export type MaskViewMode = 'matting' | 'general' | 'combined';

export type ComparisonOverlayMode = 'after' | 'before';

export interface CropTransform {
  centerX: number;
  centerY: number;
  zoom: number;
  rotation: number;
}

export interface CutoutStageTiming {
  stage: string;
  durationMs: number;
  status?: 'ok' | 'skipped' | 'failed';
  detail?: string;
}

export interface CutoutDebugInfo {
  space: string;
  endpoint: string;
  weightsFile: string;
  resolutionRequested: string;
  resolutionEffective: string;
  usedFallback: boolean;
  fallbackReason: string | null;
  engineUsed?: string;
  skippedHigherEngines?: string[];
  stageTimings?: CutoutStageTiming[];
  totalTimeMs?: number;
  uploadedFile: {
    name: string;
    type: string;
    sizeBytes: number;
    width: number;
    height: number;
    sentUnmodifiedOriginal: boolean;
  };
  returnedImage: {
    url: string;
    allUrls: string[];
    chosenIndex: number;
    width: number;
    height: number;
    mimeType: string;
    sizeBytes: number;
    hasTransparency: boolean;
    resizedToMatchInput: boolean;
  };
  rawResponseJson: string;
  hairSoftAlphaCount: number; // pixels with 10 <= alpha <= 245 inside hair region
  hairRegionPixels: number;
  fullSoftAlphaCount: number; // pixels with 10 <= alpha <= 245 across full image
  usedModelDecontaminatedRgb: boolean;
  dimensionMismatchWarning: string | null;
}

export interface CutoutData {
  origRgba: Uint8ClampedArray;
  modelCutoutRgba: Uint8ClampedArray | null; // exact RGBA returned by BiRefNet_demo (preserves server foreground decontamination)
  rawMaskPngBlob: Blob | null; // exact lossless PNG returned by the model (never JPG, never downscaled)
  mattingAlpha: Uint8Array;
  generalAlpha: Uint8Array | null;
  combinedAlpha: Uint8Array | null;
  hairRegionMask: Float32Array;
  width: number;
  height: number;
  mattingEngineLabel: string;
  generalEngineLabel: string | null;
  usedLocalFallback: boolean;
  inferenceTimeMs: number;
  debugInfo: CutoutDebugInfo;
}

export interface StudioProgress {
  stage: 'uploading' | 'extracting' | 'rendering';
  label: string;
  detail?: string;
  percent?: number;
}

export interface PrintSheetOptions {
  sheetSize: '4x6' | 'a4';
  copies: 8 | 12 | 24;
  showCutLines: boolean;
}

export interface BgColorSwatch {
  id: BgColorType;
  label: string;
  hex: string | null;
}

export const BG_COLOR_SWATCHES: BgColorSwatch[] = [
  { id: 'transparent', label: 'Transparent (PNG)', hex: null },
  { id: 'white', label: 'Pure White', hex: '#FFFFFF' },
  { id: 'lightblue', label: 'Passport Light Blue', hex: '#D6EAF8' },
  { id: 'blue', label: 'Official Royal Blue', hex: '#2563EB' },
  { id: 'red', label: 'Crimson Red', hex: '#DC2626' },
  { id: 'pink', label: 'Soft Pink', hex: '#F8B4B4' },
  { id: 'custom', label: 'Custom Color', hex: '#1E293B' }
];
