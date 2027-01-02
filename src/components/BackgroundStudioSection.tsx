import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Columns2,
  ImagePlus,
  Maximize2,
  Pipette,
  ShieldAlert,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import type { BgColorType, CropTransform } from '../types';
import {
  MORE_GRADIENT_BACKGROUND_OPTIONS,
  MORE_SOLID_BACKGROUND_OPTIONS,
  STUDIO_GRADIENT_PRESETS,
  clampSplitPercent,
  normalizeHexColor,
  resolveSolidHexFromState,
  type BackgroundBackdropSpec,
  type BackgroundFillMode,
  type BackgroundPreviewOption,
  type PresetBackgroundPolicy,
  type PreviewCountOption,
  type PreviewRenderExtras,
  type StudioGradientConfig
} from '../utils/backgroundStudio';
import { loadImageWithExifFix } from '../utils/imageUtils';
import { BackgroundStudioThumbnail } from './BackgroundStudioThumbnail';
import { HorizontalScrollRow } from './HorizontalScrollRow';

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperInstance {
  open: (options?: { signal?: AbortSignal }) => Promise<EyeDropperResult>;
}

interface WindowWithEyeDropper extends Window {
  EyeDropper?: new () => EyeDropperInstance;
}

export interface BackgroundStudioSectionProps {
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
  originalPhoto?: HTMLImageElement | HTMLCanvasElement | null;
  targetWidth: number;
  targetHeight: number;
  crop: CropTransform;
  extras?: PreviewRenderExtras;
  bgColor: BgColorType;
  customColor: string;
  backgroundFillMode: BackgroundFillMode;
  studioGradient: StudioGradientConfig;
  customBgImage: HTMLImageElement | null;
  customBgImageName: string | null;
  previewCount: PreviewCountOption;
  previewOptions: BackgroundPreviewOption[];
  policy: PresetBackgroundPolicy;
  recentColors: string[];
  savedColors: string[];
  eyedropperActive: boolean;
  onSelectPreviewOption: (opt: BackgroundPreviewOption) => void;
  onApplySolidHex: (hex: string) => void;
  onFillModeChange: (mode: BackgroundFillMode) => void;
  onStudioGradientChange: (grad: StudioGradientConfig) => void;
  onCustomBgImageChange: (img: HTMLImageElement | null, name: string | null) => void;
  onPreviewCountChange: (count: PreviewCountOption) => void;
  onToggleSaveColor: (hex: string) => void;
  onToggleCanvasEyedropper: (active: boolean) => void;
  onOpenCompareModal: () => void;
}

function getOptionSpec(
  opt: BackgroundPreviewOption,
  studioGradient: StudioGradientConfig,
  customBgImage: HTMLImageElement | null
): BackgroundBackdropSpec {
  if (opt.mode === 'gradient') {
    return {
      mode: 'gradient',
      solidHex: opt.hex,
      gradient: opt.gradient ?? studioGradient
    };
  }
  if (opt.mode === 'image') {
    return {
      mode: 'image',
      solidHex: '#FFFFFF',
      customImage: customBgImage
    };
  }
  return {
    mode: 'solid',
    solidHex: opt.hex
  };
}

export const BackgroundStudioSection: React.FC<BackgroundStudioSectionProps> = ({
  sourceCanvas,
  originalPhoto = null,
  targetWidth,
  targetHeight,
  crop,
  extras,
  bgColor,
  customColor,
  backgroundFillMode,
  studioGradient,
  customBgImage,
  customBgImageName,
  previewCount,
  previewOptions,
  policy,
  recentColors,
  savedColors,
  eyedropperActive,
  onSelectPreviewOption,
  onApplySolidHex,
  onFillModeChange,
  onStudioGradientChange,
  onCustomBgImageChange,
  onPreviewCountChange,
  onToggleSaveColor,
  onToggleCanvasEyedropper,
  onOpenCompareModal
}) => {
  const customImageInputRef = useRef<HTMLInputElement | null>(null);
  const currentSolidHex = resolveSolidHexFromState(bgColor, customColor) ?? '#FFFFFF';

  const [hexInput, setHexInput] = useState(currentSolidHex);
  const [hexError, setHexError] = useState<string | null>(null);
  const [bgImageError, setBgImageError] = useState<string | null>(null);
  const [inlineSplitOpen, setInlineSplitOpen] = useState(false);
  const [splitLeftId, setSplitLeftId] = useState<string>('');
  const [splitRightId, setSplitRightId] = useState<string>('');
  const [splitPct, setSplitPct] = useState<number>(50);

  useEffect(() => {
    setHexInput(currentSolidHex);
    setHexError(null);
  }, [currentSolidHex]);

  useEffect(() => {
    if (previewOptions.length === 0) return;
    if (!previewOptions.some((o) => o.id === splitLeftId)) {
      setSplitLeftId(previewOptions[0].id);
    }
    if (!previewOptions.some((o) => o.id === splitRightId)) {
      setSplitRightId((previewOptions[1] ?? previewOptions[0]).id);
    }
  }, [previewOptions, splitLeftId, splitRightId]);

  const activeOptionId = useMemo(() => {
    if (backgroundFillMode === 'gradient') {
      const gradMatch =
        previewOptions.find(
          (o) => o.mode === 'gradient' && o.gradient?.id === studioGradient.id
        ) ??
        MORE_GRADIENT_BACKGROUND_OPTIONS.find(
          (o) => o.mode === 'gradient' && o.gradient?.id === studioGradient.id
        );
      return gradMatch?.id ?? 'gradient';
    }
    if (backgroundFillMode === 'image') {
      return 'custom_image';
    }
    const activeHex = resolveSolidHexFromState(bgColor, customColor);
    const matched = previewOptions.find(
      (o) =>
        o.mode === 'solid' &&
        (activeHex === null ? o.hex === null : o.hex === activeHex)
    );
    return matched?.id ?? null;
  }, [backgroundFillMode, studioGradient.id, bgColor, customColor, previewOptions]);

  const splitLeftOption =
    previewOptions.find((o) => o.id === splitLeftId) ?? previewOptions[0] ?? null;
  const splitRightOption =
    previewOptions.find((o) => o.id === splitRightId) ??
    previewOptions[1] ??
    previewOptions[0] ??
    null;

  const isSavedCurrent =
    backgroundFillMode === 'solid' && savedColors.includes(currentSolidHex);

  const handleHexSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeHexColor(hexInput);
    if (!norm) {
      setHexError('Enter 3 or 6 hex digits, e.g. #D6EAF8');
      return;
    }
    setHexError(null);
    onApplySolidHex(norm);
  };

  const handleEyedropperClick = async () => {
    if (policy.isStrictOfficial) return;
    const win = window as WindowWithEyeDropper;
    if (typeof win.EyeDropper === 'function') {
      try {
        const dropper = new win.EyeDropper();
        const result = await dropper.open();
        const norm = normalizeHexColor(result.sRGBHex);
        if (norm) {
          onToggleCanvasEyedropper(false);
          onApplySolidHex(norm);
          return;
        }
      } catch {
        // Fallback to in-canvas click sampler if aborted or unavailable
      }
    }
    onToggleCanvasEyedropper(!eyedropperActive);
  };

  const handleCustomBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBgImageError(null);
    try {
      const img = await loadImageWithExifFix(file);
      onCustomBgImageChange(img, file.name);
      onFillModeChange('image');
    } catch {
      setBgImageError('Could not read the selected background image.');
    }
  };

  return (
    <section
      data-testid="background-studio-section"
      className="p-4 lg:p-5 space-y-3 lg:space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[11px] lg:text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Background Studio
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          {previewOptions.length >= 2 && (
            <button
              type="button"
              onClick={() => setInlineSplitOpen((v) => !v)}
              aria-pressed={inlineSplitOpen}
              className={`px-2 py-1 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                inlineSplitOpen
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Columns2 className="w-3 h-3" />
              Split
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCompareModal}
            className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
          >
            <Maximize2 className="w-3 h-3" />
            Compare
          </button>
        </div>
      </div>

      {policy.isStrictOfficial && policy.warningText && (
        <div
          data-testid="bg-studio-strict-warning"
          className="px-2.5 py-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-2 leading-snug"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>{policy.warningText}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] lg:text-xs font-medium text-slate-600 dark:text-slate-300">
          Live Previews
        </span>
        {!policy.isStrictOfficial ? (
          <div
            aria-label="Preview grid count"
            className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-[10px] lg:text-xs font-bold"
          >
            {([4, 6, 8] as PreviewCountOption[]).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => onPreviewCountChange(cnt)}
                className={`px-2 lg:px-2.5 py-0.5 lg:py-1 rounded-md tabular-nums transition-colors ${
                  previewCount === cnt
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cnt}
              </button>
            ))}
          </div>
        ) : (
          <span className="text-[10px] lg:text-xs font-semibold text-amber-700 dark:text-amber-300">
            Preset colours only
          </span>
        )}
      </div>

      <div
        data-testid="bg-studio-preview-grid"
        className={
          previewOptions.length <= 4
            ? 'flex flex-nowrap gap-2 overflow-x-auto touch-pan-x cz-hscroll pb-2 lg:grid lg:grid-cols-4 lg:gap-2 lg:overflow-x-visible lg:pb-0'
            : `grid grid-cols-2 gap-2 lg:gap-3 ${
                previewCount === 6 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
              }`
        }
      >
        {previewOptions.map((opt) => {
          const isSelected = activeOptionId === opt.id;
          const spec = getOptionSpec(opt, studioGradient, customBgImage);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectPreviewOption(opt)}
              title={opt.hex ? `${opt.label} (${opt.hex})` : opt.label}
              className={`group relative rounded-lg border p-1 text-left transition-all duration-150 ${
                previewOptions.length <= 4
                  ? 'w-[126px] shrink-0 lg:w-full lg:min-w-0 lg:max-w-[160px] lg:shrink'
                  : ''
              } ${
                isSelected
                  ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/70 dark:bg-blue-950/40'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:border-blue-400'
              }`}
            >
              <BackgroundStudioThumbnail
                sourceCanvas={sourceCanvas}
                originalPhoto={originalPhoto}
                spec={spec}
                targetWidth={targetWidth}
                targetHeight={targetHeight}
                crop={crop}
                extras={extras}
                longSidePx={148}
                className="w-full rounded-md border border-slate-200/70 dark:border-slate-700"
              />
              <div className="mt-1 px-0.5 flex items-center justify-between gap-1">
                <span className="text-[10px] lg:text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {opt.label}
                </span>
                {isSelected && (
                  <span className="w-3.5 h-3.5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {inlineSplitOpen && splitLeftOption && splitRightOption && (
        <div
          data-testid="inline-split-compare"
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/60 p-2.5 space-y-2 animate-studio-fade"
        >
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Split left colour"
              value={splitLeftOption.id}
              onChange={(e) => setSplitLeftId(e.target.value)}
              className="w-full px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              {previewOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  A: {o.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Split right colour"
              value={splitRightOption.id}
              onChange={(e) => setSplitRightId(e.target.value)}
              className="w-full px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              {previewOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  B: {o.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className="mx-auto w-full max-w-[176px] cursor-ew-resize"
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
              setSplitPct(clampSplitPercent(pct));
            }}
          >
            <BackgroundStudioThumbnail
              sourceCanvas={sourceCanvas}
              originalPhoto={originalPhoto}
              spec={getOptionSpec(splitLeftOption, studioGradient, customBgImage)}
              splitRightSpec={getOptionSpec(
                splitRightOption,
                studioGradient,
                customBgImage
              )}
              splitPct={splitPct}
              targetWidth={targetWidth}
              targetHeight={targetHeight}
              crop={crop}
              extras={extras}
              longSidePx={190}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700"
            />
          </div>

          <input
            type="range"
            aria-label="Split compare slider"
            min={5}
            max={95}
            value={splitPct}
            onChange={(e) => setSplitPct(clampSplitPercent(Number(e.target.value)))}
            className="studio-slider w-full"
          />

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onSelectPreviewOption(splitLeftOption)}
              className="py-1 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-200 truncate"
            >
              Use {splitLeftOption.label}
            </button>
            <button
              type="button"
              onClick={() => onSelectPreviewOption(splitRightOption)}
              className="py-1 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-200 truncate"
            >
              Use {splitRightOption.label}
            </button>
          </div>
        </div>
      )}

      {!policy.isStrictOfficial && (
        <div
          data-testid="bg-studio-more-backgrounds"
          className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                More Backgrounds
              </span>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                {MORE_SOLID_BACKGROUND_OPTIONS.length} solids
                {policy.allowGradient ? ` + ${MORE_GRADIENT_BACKGROUND_OPTIONS.length} gradients` : ''}
              </span>
            </div>
            <p
              data-testid="bg-studio-plain-colour-note"
              className="text-[10px] text-amber-800 dark:text-amber-300/90 leading-snug"
            >
              Official forms usually need a plain colour (such as white or light blue). Check your portal notice before using gradients or decorative shades.
            </p>
          </div>

          <div className="space-y-1">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Solid Colours ({MORE_SOLID_BACKGROUND_OPTIONS.length})
            </span>
            <HorizontalScrollRow
              testId="bg-more-solids-row"
              ariaLabel="More solid background colours"
              scrollStepPx={260}
            >
              {MORE_SOLID_BACKGROUND_OPTIONS.map((opt) => {
                const isSelected =
                  backgroundFillMode === 'solid' &&
                  opt.hex !== null &&
                  currentSolidHex === opt.hex;
                const spec = getOptionSpec(opt, studioGradient, customBgImage);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`more-bg-${opt.id}`}
                    onClick={() => onSelectPreviewOption(opt)}
                    title={`${opt.label} (${opt.hex})`}
                    className={`group relative w-[80px] lg:w-[88px] shrink-0 rounded-lg border p-1 text-left transition-all duration-150 ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/70 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:border-blue-400'
                    }`}
                  >
                    <BackgroundStudioThumbnail
                      sourceCanvas={sourceCanvas}
                      originalPhoto={originalPhoto}
                      spec={spec}
                      targetWidth={targetWidth}
                      targetHeight={targetHeight}
                      crop={crop}
                      extras={extras}
                      longSidePx={120}
                      className="w-full rounded border border-slate-200/70 dark:border-slate-700"
                    />
                    <div className="mt-1 px-0.5 flex items-center justify-between gap-0.5">
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {opt.label}
                      </span>
                      {isSelected && (
                        <span className="w-3 h-3 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                          <Check className="w-2 h-2" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </HorizontalScrollRow>
          </div>

          {policy.allowGradient && (
            <div className="space-y-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Soft Studio Gradients ({MORE_GRADIENT_BACKGROUND_OPTIONS.length})
              </span>
              <HorizontalScrollRow
                testId="bg-more-gradients-row"
                ariaLabel="Soft studio gradient backgrounds"
                scrollStepPx={260}
              >
                {MORE_GRADIENT_BACKGROUND_OPTIONS.map((opt) => {
                  const isSelected =
                    backgroundFillMode === 'gradient' &&
                    opt.gradient?.id === studioGradient.id;
                  const spec = getOptionSpec(opt, studioGradient, customBgImage);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`more-bg-${opt.id}`}
                      onClick={() => onSelectPreviewOption(opt)}
                      title={opt.label}
                      className={`group relative w-[80px] lg:w-[88px] shrink-0 rounded-lg border p-1 text-left transition-all duration-150 ${
                        isSelected
                          ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/70 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:border-blue-400'
                      }`}
                    >
                      <BackgroundStudioThumbnail
                        sourceCanvas={sourceCanvas}
                        originalPhoto={originalPhoto}
                        spec={spec}
                        targetWidth={targetWidth}
                        targetHeight={targetHeight}
                        crop={crop}
                        extras={extras}
                        longSidePx={120}
                        className="w-full rounded border border-slate-200/70 dark:border-slate-700"
                      />
                      <div className="mt-1 px-0.5 flex items-center justify-between gap-0.5">
                        <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {opt.label}
                        </span>
                        {isSelected && (
                          <span className="w-3 h-3 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-2 h-2" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </HorizontalScrollRow>
            </div>
          )}
        </div>
      )}

      {!policy.isStrictOfficial && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => onFillModeChange('solid')}
              className={`py-1 rounded-md transition-colors ${
                backgroundFillMode === 'solid'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Solid
            </button>
            {policy.allowGradient && (
              <button
                type="button"
                onClick={() => onFillModeChange('gradient')}
                className={`py-1 rounded-md inline-flex items-center justify-center gap-1 transition-colors ${
                  backgroundFillMode === 'gradient'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                Gradient
              </button>
            )}
            {policy.allowCustomImage && (
              <button
                type="button"
                onClick={() => onFillModeChange('image')}
                className={`py-1 rounded-md inline-flex items-center justify-center gap-1 transition-colors ${
                  backgroundFillMode === 'image'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <ImagePlus className="w-3 h-3" />
                Image
              </button>
            )}
          </div>

          {backgroundFillMode === 'solid' && (
            <div className="space-y-2.5">
              <form onSubmit={handleHexSubmit} className="flex items-center gap-1.5 lg:gap-2">
                <label
                  title="Colour picker"
                  className="w-8 h-8 lg:w-10 lg:h-10 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer shrink-0 overflow-hidden shadow-xs"
                  style={{ backgroundColor: currentSolidHex }}
                >
                  <input
                    type="color"
                    aria-label="Background colour picker"
                    value={currentSolidHex}
                    onChange={(e) => {
                      const norm = normalizeHexColor(e.target.value);
                      if (norm) onApplySolidHex(norm);
                    }}
                    className="sr-only"
                  />
                </label>

                <input
                  type="text"
                  aria-label="Hex colour input"
                  value={hexInput}
                  maxLength={7}
                  onChange={(e) => {
                    setHexInput(e.target.value);
                    if (hexError) setHexError(null);
                  }}
                  placeholder="#FFFFFF"
                  className="flex-1 min-w-0 px-2.5 lg:px-3 py-1.5 lg:py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs lg:text-sm font-mono text-slate-800 dark:text-slate-100 uppercase"
                />

                <button
                  type="submit"
                  className="px-2.5 lg:px-3.5 py-1.5 lg:py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-[11px] lg:text-xs font-semibold shrink-0"
                >
                  Apply
                </button>

                <button
                  type="button"
                  onClick={handleEyedropperClick}
                  aria-pressed={eyedropperActive}
                  title="Pick colour from photo"
                  aria-label="Eyedropper colour sampler"
                  className={`p-1.5 lg:p-2 rounded-lg border shrink-0 transition-colors ${
                    eyedropperActive
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <Pipette className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSaveColor(currentSolidHex)}
                  aria-pressed={isSavedCurrent}
                  title={isSavedCurrent ? 'Remove saved colour' : 'Save colour'}
                  aria-label={isSavedCurrent ? 'Remove saved colour' : 'Save colour'}
                  className={`p-1.5 lg:p-2 rounded-lg border shrink-0 transition-colors ${
                    isSavedCurrent
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSavedCurrent ? 'fill-current' : ''}`} />
                </button>
              </form>

              {eyedropperActive && (
                <div className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-[11px] lg:text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between gap-2">
                  <span>Click any spot on the main photo canvas to sample its colour.</span>
                  <button
                    type="button"
                    onClick={() => onToggleCanvasEyedropper(false)}
                    className="font-semibold underline shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {hexError && (
                <p className="text-[11px] lg:text-xs text-red-600 dark:text-red-400">{hexError}</p>
              )}

              {savedColors.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] lg:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Saved Colours
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 lg:gap-2">
                    {savedColors.map((hex) => (
                      <div key={hex} className="inline-flex items-center group">
                        <button
                          type="button"
                          onClick={() => onApplySolidHex(hex)}
                          title={`Use saved ${hex}`}
                          aria-label={`Use saved colour ${hex}`}
                          className={`w-6 h-6 lg:w-9 lg:h-9 rounded-md border transition-transform hover:scale-105 ${
                            currentSolidHex === hex
                              ? 'border-blue-600 ring-2 ring-blue-600/25'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                        <button
                          type="button"
                          onClick={() => onToggleSaveColor(hex)}
                          title={`Remove ${hex}`}
                          aria-label={`Remove saved colour ${hex}`}
                          className="ml-0.5 text-slate-400 hover:text-red-500 p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {recentColors.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] lg:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Recent Colours
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 lg:gap-2">
                    {recentColors.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onApplySolidHex(hex)}
                        title={`Recent ${hex}`}
                        aria-label={`Use recent colour ${hex}`}
                        className={`w-6 h-6 lg:w-9 lg:h-9 rounded-full border transition-transform hover:scale-105 ${
                          currentSolidHex === hex
                            ? 'border-blue-600 ring-2 ring-blue-600/25'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {backgroundFillMode === 'gradient' && policy.allowGradient && (
            <div data-testid="bg-studio-gradient-panel" className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 lg:gap-2">
                {STUDIO_GRADIENT_PRESETS.map((g) => {
                  const active = studioGradient.id === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onStudioGradientChange({ ...g })}
                      className={`p-1.5 lg:p-2 rounded-lg border text-left flex items-center gap-2 transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span
                        className="w-5 h-5 lg:w-7 lg:h-7 rounded-md border border-slate-300 dark:border-slate-600 shrink-0"
                        style={{
                          background:
                            g.style === 'radial'
                              ? `radial-gradient(circle at 50% 35%, ${g.innerHex}, ${g.outerHex})`
                              : `linear-gradient(180deg, ${g.innerHex}, ${g.outerHex})`
                        }}
                      />
                      <span className="text-[11px] lg:text-xs font-semibold truncate">{g.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span>Center</span>
                  <input
                    type="color"
                    value={studioGradient.innerHex}
                    onChange={(e) =>
                      onStudioGradientChange({
                        ...studioGradient,
                        innerHex: e.target.value.toUpperCase()
                      })
                    }
                    className="w-6 h-6 rounded border border-slate-300 dark:border-slate-600 cursor-pointer"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span>Edge</span>
                  <input
                    type="color"
                    value={studioGradient.outerHex}
                    onChange={(e) =>
                      onStudioGradientChange({
                        ...studioGradient,
                        outerHex: e.target.value.toUpperCase()
                      })
                    }
                    className="w-6 h-6 rounded border border-slate-300 dark:border-slate-600 cursor-pointer"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onStudioGradientChange({
                      ...studioGradient,
                      style: studioGradient.style === 'radial' ? 'vertical' : 'radial'
                    })
                  }
                  className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-200"
                >
                  {studioGradient.style === 'radial' ? 'Radial' : 'Vertical'}
                </button>
              </div>
            </div>
          )}

          {backgroundFillMode === 'image' && policy.allowCustomImage && (
            <div data-testid="bg-studio-custom-image-panel" className="space-y-2">
              <input
                ref={customImageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/jpg"
                onChange={handleCustomBgUpload}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => customImageInputRef.current?.click()}
                  className="flex-1 py-2 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {customBgImage ? 'Change Backdrop Photo' : 'Upload Backdrop Photo'}
                </button>
                {customBgImage && (
                  <button
                    type="button"
                    onClick={() => {
                      onCustomBgImageChange(null, null);
                      onFillModeChange('solid');
                    }}
                    title="Clear custom backdrop"
                    aria-label="Clear custom backdrop"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {customBgImage && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                  Active backdrop: <span className="font-semibold">{customBgImageName || 'Custom image'}</span> ({customBgImage.naturalWidth || customBgImage.width}×{customBgImage.naturalHeight || customBgImage.height} px)
                </p>
              )}
              {bgImageError && (
                <p className="text-[11px] text-red-600 dark:text-red-400">{bgImageError}</p>
              )}
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                Stays on your device. For official passport or visa photos, switch back to a plain solid colour.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default BackgroundStudioSection;
