import React, { useEffect, useMemo, useState } from 'react';
import { Check, Columns2, Grid2X2, ShieldAlert, X } from 'lucide-react';
import type { CropTransform } from '../types';
import {
  clampSplitPercent,
  type BackgroundBackdropSpec,
  type BackgroundPreviewOption,
  type PresetBackgroundPolicy,
  type PreviewCountOption,
  type PreviewRenderExtras,
  type StudioGradientConfig
} from '../utils/backgroundStudio';
import { BackgroundStudioThumbnail } from './BackgroundStudioThumbnail';

interface BackgroundCompareModalProps {
  open: boolean;
  onClose: () => void;
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
  targetWidth: number;
  targetHeight: number;
  crop: CropTransform;
  extras?: PreviewRenderExtras;
  policy: PresetBackgroundPolicy;
  previewCount: PreviewCountOption;
  onPreviewCountChange: (count: PreviewCountOption) => void;
  previewOptions: BackgroundPreviewOption[];
  activeOptionId: string | null;
  customBgImage: HTMLImageElement | null;
  studioGradient: StudioGradientConfig;
  onApplyOption: (opt: BackgroundPreviewOption) => void;
}

function optionToBackdropSpec(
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

export const BackgroundCompareModal: React.FC<BackgroundCompareModalProps> = ({
  open,
  onClose,
  sourceCanvas,
  targetWidth,
  targetHeight,
  crop,
  extras,
  policy,
  previewCount,
  onPreviewCountChange,
  previewOptions,
  activeOptionId,
  customBgImage,
  studioGradient,
  onApplyOption
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'split'>('grid');
  const [leftId, setLeftId] = useState<string>('');
  const [rightId, setRightId] = useState<string>('');
  const [splitPct, setSplitPct] = useState<number>(50);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (previewOptions.length === 0) return;
    if (!previewOptions.some((o) => o.id === leftId)) {
      setLeftId(previewOptions[0].id);
    }
    if (!previewOptions.some((o) => o.id === rightId)) {
      setRightId((previewOptions[1] ?? previewOptions[0]).id);
    }
  }, [previewOptions, leftId, rightId]);

  const leftOption = useMemo(
    () => previewOptions.find((o) => o.id === leftId) ?? previewOptions[0] ?? null,
    [previewOptions, leftId]
  );
  const rightOption = useMemo(
    () =>
      previewOptions.find((o) => o.id === rightId) ??
      previewOptions[1] ??
      previewOptions[0] ??
      null,
    [previewOptions, rightId]
  );

  if (!open) return null;

  const canSplit = previewOptions.length >= 2;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen Background Compare"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/75 overflow-y-auto animate-studio-fade"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Background Compare
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Preview colours with your current crop, brush mask, and lighting edits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Grid2X2 className="w-3.5 h-3.5" />
                Grid
              </button>
              <button
                type="button"
                disabled={!canSplit}
                onClick={() => setViewMode('split')}
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 transition-colors disabled:opacity-40 ${
                  viewMode === 'split'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Split Slider
              </button>
            </div>

            {viewMode === 'grid' && !policy.isStrictOfficial && (
              <div
                aria-label="Preview count"
                className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-[11px] font-semibold"
              >
                {([4, 6, 8] as PreviewCountOption[]).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => onPreviewCountChange(cnt)}
                    className={`px-2 py-1 rounded-md tabular-nums transition-colors ${
                      previewCount === cnt
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close compare modal"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {policy.isStrictOfficial && policy.warningText && (
          <div className="shrink-0 mx-4 sm:mx-5 mt-3 px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>{policy.warningText}</span>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
          {viewMode === 'grid' ? (
            <div
              data-testid="compare-modal-grid"
              className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
            >
              {previewOptions.map((opt) => {
                const isSelected = activeOptionId === opt.id;
                const spec = optionToBackdropSpec(opt, studioGradient, customBgImage);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onApplyOption(opt)}
                    className={`group text-left rounded-xl border p-2 transition-all duration-150 ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:border-blue-400'
                    }`}
                  >
                    <BackgroundStudioThumbnail
                      sourceCanvas={sourceCanvas}
                      spec={spec}
                      targetWidth={targetWidth}
                      targetHeight={targetHeight}
                      crop={crop}
                      extras={extras}
                      longSidePx={220}
                      className="w-full rounded-lg border border-slate-200/80 dark:border-slate-700"
                    />
                    <div className="mt-2 flex items-center justify-between gap-1.5">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {opt.label}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {opt.mode === 'gradient'
                            ? 'Soft Gradient'
                            : opt.mode === 'image'
                            ? 'Custom Photo'
                            : opt.hex ?? 'Transparent'}
                        </div>
                      </div>
                      {isSelected && (
                        <span className="shrink-0 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : leftOption && rightOption ? (
            <div className="max-w-xl mx-auto space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Left (A)
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      aria-label="Left comparison colour"
                      value={leftOption.id}
                      onChange={(e) => setLeftId(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
                    >
                      {previewOptions.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label} {o.hex ? `(${o.hex})` : ''}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onApplyOption(leftOption)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-[11px] font-semibold shrink-0"
                    >
                      Use A
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Right (B)
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      aria-label="Right comparison colour"
                      value={rightOption.id}
                      onChange={(e) => setRightId(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
                    >
                      {previewOptions.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label} {o.hex ? `(${o.hex})` : ''}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onApplyOption(rightOption)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-[11px] font-semibold shrink-0"
                    >
                      Use B
                    </button>
                  </div>
                </div>
              </div>

              <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 p-3 flex justify-center">
                <div
                  className="relative w-full max-w-[340px] cursor-ew-resize"
                  onPointerDown={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
                    setSplitPct(clampSplitPercent(pct));
                  }}
                >
                  <BackgroundStudioThumbnail
                    sourceCanvas={sourceCanvas}
                    spec={optionToBackdropSpec(leftOption, studioGradient, customBgImage)}
                    splitRightSpec={optionToBackdropSpec(
                      rightOption,
                      studioGradient,
                      customBgImage
                    )}
                    splitPct={splitPct}
                    targetWidth={targetWidth}
                    targetHeight={targetHeight}
                    crop={crop}
                    extras={extras}
                    longSidePx={320}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700"
                  />
                  <div className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-semibold">
                    {leftOption.label}
                  </div>
                  <div className="pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-semibold">
                    {rightOption.label}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                  <span className="font-semibold">Split Position</span>
                  <span className="font-mono tabular-nums">{splitPct}%</span>
                </div>
                <input
                  type="range"
                  aria-label="Full-screen split slider position"
                  min={5}
                  max={95}
                  value={splitPct}
                  onChange={(e) => setSplitPct(clampSplitPercent(Number(e.target.value)))}
                  className="studio-slider w-full"
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="shrink-0 px-4 sm:px-5 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/80">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Switching colours never re-runs AI background removal.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default BackgroundCompareModal;
