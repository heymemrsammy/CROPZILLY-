import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardPaste,
  FileText,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Sparkles
} from 'lucide-react';
import type { BgColorType, CropTransform, DownloadPreset, PresetSizeId, StudioStepId } from '../types';
import type {
  BackgroundBackdropSpec,
  PresetBackgroundPolicy,
  PreviewRenderExtras
} from '../utils/backgroundStudio';
import { renderThumbnailPreviewCanvas } from '../utils/backgroundStudio';
import type { ExportFormatType } from '../utils/usPhotoPresets';
import {
  SAMPLE_FORM_RULE_SNIPPETS,
  buildApplyPatchFromParsedRules,
  parseFormRulesText,
  type FormRulesApplyPatch
} from '../utils/formRulesParser';
import {
  DEFAULT_CSS_PX_PER_MM,
  ID_CARD_HEIGHT_MM,
  ID_CARD_WIDTH_MM,
  MAX_PX_PER_MM,
  MIN_PX_PER_MM,
  clearSavedPxPerMm,
  computeDisplayedPhysicalBox,
  generateRulerTicks,
  getCardSizePx,
  loadSavedPxPerMm,
  resolvePhotoPhysicalMm,
  round1,
  savePxPerMm
} from '../utils/screenCalibration';
import type { SmartTipItem } from '../utils/smartTips';
import {
  DocumentPreviewCardContent,
  SharePresetCardContent,
  SmartTipsGrid
} from './StudioExtrasParts345';

export interface StudioExtrasSectionProps {
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
  originalPhoto: HTMLImageElement | null;
  backdropSpec: BackgroundBackdropSpec;
  crop: CropTransform;
  extras: PreviewRenderExtras;
  selectedPreset: PresetSizeId;
  customWidth: number;
  customHeight: number;
  customUnit: 'mm' | 'cm' | 'inch' | 'px';
  outputWidthPx: number;
  outputHeightPx: number;
  bgPolicy: PresetBackgroundPolicy;
  activeStep: StudioStepId;
  exportFormat: ExportFormatType;
  downloadPreset: DownloadPreset;
  customTargetKb: number;
  bgColor: BgColorType;
  customColor: string;
  sharedPresetNotice?: string[] | null;
  onApplyFormRules: (patch: FormRulesApplyPatch) => void;
  onShowMeTip: (tip: SmartTipItem) => void;
}

type RealSizePreviewMode = 'current' | 'stamp' | 'passport' | 'us_visa';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);
  return reduced;
}

function useAnimatedCounter(target: number | null, reduced: boolean): number | null {
  const [display, setDisplay] = useState<number | null>(target);
  const prevRef = useRef<number>(target ?? 0);

  useEffect(() => {
    if (target === null) {
      setDisplay(null);
      prevRef.current = 0;
      return;
    }
    if (reduced) {
      setDisplay(target);
      prevRef.current = target;
      return;
    }
    const startVal = prevRef.current;
    const delta = target - startVal;
    if (delta === 0) {
      setDisplay(target);
      return;
    }
    const duration = 360;
    const startTime = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + delta * eased));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);

  return display;
}

interface TiltGlassCardProps {
  children: React.ReactNode;
  className?: string;
  testId?: string;
  reduced: boolean;
}

function TiltGlassCard({ children, className = '', testId, reduced }: TiltGlassCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || reduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    el.style.setProperty('--rx', `${(-y * 2.4).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * 2.8).toFixed(2)}deg`);
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  return (
    <div
      data-testid={testId}
      className={`cz-extras-reveal min-w-0 ${visible ? 'cz-extras-reveal-in' : ''} ${className}`}
    >
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="group cz-extras-tilt cz-extras-grad-border shadow-[0_18px_50px_-24px_rgba(30,41,59,0.28)] dark:shadow-[0_18px_50px_-24px_rgba(2,6,23,0.72)]"
      >
        <div className="cz-extras-glass p-5 sm:p-6 flex flex-col">
          {children}
        </div>
      </div>
    </div>
  );
}

interface RealSizePhotoCanvasProps {
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
  originalPhoto: HTMLImageElement | null;
  backdropSpec: BackgroundBackdropSpec;
  crop: CropTransform;
  extras: PreviewRenderExtras;
  displayWidthPx: number;
  displayHeightPx: number;
  targetWidthPx: number;
  targetHeightPx: number;
}

function RealSizePhotoCanvas({
  sourceCanvas,
  originalPhoto,
  backdropSpec,
  crop,
  extras,
  displayWidthPx,
  displayHeightPx,
  targetWidthPx,
  targetHeightPx
}: RealSizePhotoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceCanvas) return;
    const dpr = Math.min(3, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
    const safeW = Math.max(1, Math.round(displayWidthPx));
    const safeH = Math.max(1, Math.round(displayHeightPx));
    const backingW = Math.max(1, Math.round(safeW * dpr));
    const backingH = Math.max(1, Math.round(safeH * dpr));

    if (canvas.width !== backingW) canvas.width = backingW;
    if (canvas.height !== backingH) canvas.height = backingH;

    renderThumbnailPreviewCanvas(
      canvas,
      sourceCanvas,
      backdropSpec,
      targetWidthPx,
      targetHeightPx,
      crop,
      extras,
      undefined,
      undefined,
      originalPhoto
    );
  }, [
    sourceCanvas,
    originalPhoto,
    backdropSpec,
    crop,
    extras,
    displayWidthPx,
    displayHeightPx,
    targetWidthPx,
    targetHeightPx
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: `${displayWidthPx}px`,
        height: `${displayHeightPx}px`
      }}
      className="block rounded-sm shadow-md border border-slate-300/80 dark:border-slate-600/80"
      aria-label="User photo displayed at calibrated printed size"
    />
  );
}

export function StudioExtrasSection({
  sourceCanvas,
  originalPhoto,
  backdropSpec,
  crop,
  extras,
  selectedPreset,
  customWidth,
  customHeight,
  customUnit,
  outputWidthPx,
  outputHeightPx,
  bgPolicy,
  activeStep,
  exportFormat,
  downloadPreset,
  customTargetKb,
  bgColor,
  customColor,
  sharedPresetNotice,
  onApplyFormRules,
  onShowMeTip
}: StudioExtrasSectionProps) {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isOffscreen, setIsOffscreen] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsOffscreen(false);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsOffscreen(!entry.isIntersecting);
        }
      },
      { rootMargin: '120px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // --- Tool 1: Paste Your Form Rules ---
  const [rulesInput, setRulesInput] = useState('');
  const [appliedSummary, setAppliedSummary] = useState<string[] | null>(null);
  const [appliedSkipped, setAppliedSkipped] = useState<string[]>([]);

  const parsed = useMemo(() => parseFormRulesText(rulesInput), [rulesInput]);
  const animatedMaxKb = useAnimatedCounter(parsed.fileSize?.maxKb ?? null, reduced);

  const handleApply = () => {
    if (!parsed.hasAnyMatch) return;
    const patch = buildApplyPatchFromParsedRules(parsed, bgPolicy);
    onApplyFormRules(patch);
    setAppliedSummary(patch.appliedLabels);
    setAppliedSkipped(patch.skippedNotes);
  };

  // --- Tool 2: Real Size on Screen ---
  const [pxPerMm, setPxPerMm] = useState<number>(() => loadSavedPxPerMm() ?? DEFAULT_CSS_PX_PER_MM);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [hasSavedCal, setHasSavedCal] = useState<boolean>(() => loadSavedPxPerMm() !== null);
  const [previewMode, setPreviewMode] = useState<RealSizePreviewMode>('current');
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageInnerWidth, setStageInnerWidth] = useState(320);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      setStageInnerWidth(Math.max(120, el.clientWidth - 36));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cardSizePx = useMemo(() => getCardSizePx(pxPerMm), [pxPerMm]);
  const cardOverflows = stageInnerWidth > 0 && cardSizePx.widthPx > stageInnerWidth;

  const activePhysical = useMemo(() => {
    if (previewMode === 'stamp') {
      return resolvePhotoPhysicalMm('stamp', 20, 25, 'mm', 236, 295);
    }
    if (previewMode === 'passport') {
      return resolvePhotoPhysicalMm('passport', 35, 45, 'mm', 413, 531);
    }
    if (previewMode === 'us_visa') {
      return resolvePhotoPhysicalMm('us_visa', 2, 2, 'inch', 600, 600);
    }
    return resolvePhotoPhysicalMm(
      selectedPreset,
      customWidth,
      customHeight,
      customUnit,
      outputWidthPx,
      outputHeightPx
    );
  }, [previewMode, selectedPreset, customWidth, customHeight, customUnit, outputWidthPx, outputHeightPx]);

  const photoBox = useMemo(
    () => computeDisplayedPhysicalBox(activePhysical.widthMm, activePhysical.heightMm, pxPerMm, stageInnerWidth),
    [activePhysical.widthMm, activePhysical.heightMm, pxPerMm, stageInnerWidth]
  );

  const rulerTicks = useMemo(
    () => generateRulerTicks(activePhysical.widthMm, pxPerMm),
    [activePhysical.widthMm, pxPerMm]
  );

  const targetRenderDims = useMemo(() => {
    if (previewMode === 'stamp') return { w: 236, h: 295 };
    if (previewMode === 'passport') return { w: 413, h: 531 };
    if (previewMode === 'us_visa') return { w: 600, h: 600 };
    return { w: Math.max(1, outputWidthPx), h: Math.max(1, outputHeightPx) };
  }, [previewMode, outputWidthPx, outputHeightPx]);

  const handleSaveCal = () => {
    const ok = savePxPerMm(pxPerMm);
    setHasSavedCal(ok);
    setSavedNotice(ok ? 'Calibration saved on this device.' : 'Storage unavailable — active for this session.');
    window.setTimeout(() => setSavedNotice(null), 3200);
  };

  const handleResetCal = () => {
    clearSavedPxPerMm();
    setHasSavedCal(false);
    setPxPerMm(DEFAULT_CSS_PX_PER_MM);
    setSavedNotice('Reset to default screen density.');
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  return (
    <section
      ref={sectionRef}
      id="studio-extras"
      data-testid="studio-extras-section"
      aria-label="Form rules parser and real size screen preview"
      className={`relative overflow-hidden border-t border-slate-200/80 dark:border-slate-800/80 bg-gradient-to-b from-slate-50 via-indigo-50/40 to-sky-50/35 dark:from-slate-950 dark:via-slate-900/95 dark:to-slate-950 py-10 sm:py-14 px-4 sm:px-6 lg:px-8 ${
        isOffscreen ? 'cz-offscreen' : ''
      }`}
    >
      {/* Ambient aurora glow layers (transform + opacity only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-indigo-400/25 dark:bg-indigo-500/20 blur-3xl cz-extras-aurora-a"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-12 h-80 w-80 rounded-full bg-sky-400/25 dark:bg-sky-500/18 blur-3xl cz-extras-aurora-b"
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="mb-7 sm:mb-9 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-indigo-600 dark:text-sky-400">
              Studio Helper Tools
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Check rules &amp; preview real print size
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-300">
              Paste your application requirements to apply matching settings instantly, then verify how big your photo will look when printed.
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Runs locally in your browser. Your photo never leaves this screen.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 1) Paste Your Form Rules */}
          <TiltGlassCard className="lg:col-span-6" testId="form-rules-card" reduced={reduced}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm cz-extras-icon-anim">
                  <ClipboardPaste className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    1. Paste Your Form Rules
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Rule-based parser — no AI, instant and transparent
                  </p>
                </div>
              </div>
              {parsed.fileSize && animatedMaxKb !== null && (
                <div
                  data-testid="form-rules-kb-counter"
                  className="text-right shrink-0"
                  aria-live="polite"
                >
                  <div className="text-xl font-extrabold tabular-nums text-indigo-600 dark:text-sky-400 leading-none">
                    {animatedMaxKb} <span className="text-xs font-semibold">KB</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {parsed.fileSize.minKb ? `${parsed.fileSize.minKb}–${parsed.fileSize.maxKb} KB range` : 'max limit'}
                  </div>
                </div>
              )}
            </div>

            <label
              htmlFor="cz-form-rules-input"
              className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Paste instructions from your exam, visa, or job portal
            </label>
            <textarea
              id="cz-form-rules-input"
              data-testid="form-rules-input"
              rows={3}
              value={rulesInput}
              onChange={(e) => {
                setRulesInput(e.target.value);
                setAppliedSummary(null);
                setAppliedSkipped([]);
              }}
              placeholder='Example: "JPG, 35x45 mm, under 30 KB, white background"'
              className="w-full resize-y rounded-xl border border-slate-300/90 dark:border-slate-700 bg-white/90 dark:bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 dark:focus:ring-sky-400/50"
            />

            <div className="mt-2.5 flex flex-wrap gap-1.5 items-center">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                Try:
              </span>
              {SAMPLE_FORM_RULE_SNIPPETS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setRulesInput(sample.text);
                    setAppliedSummary(null);
                    setAppliedSkipped([]);
                  }}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-sky-400 hover:text-indigo-700 dark:hover:text-sky-300 transition-colors cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
              {rulesInput && (
                <button
                  type="button"
                  onClick={() => {
                    setRulesInput('');
                    setAppliedSummary(null);
                    setAppliedSkipped([]);
                  }}
                  className="ml-auto text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Parsed breakdown */}
            <div className="mt-4 flex-1 space-y-3" aria-live="polite">
              <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500 dark:text-sky-400" />
                  Understood rules
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Size</dt>
                    <dd
                      data-testid="parsed-size"
                      className={`font-semibold ${parsed.size ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500 font-normal'}`}
                    >
                      {parsed.size ? parsed.size.label : 'Not found'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">File limit</dt>
                    <dd
                      data-testid="parsed-filesize"
                      className={`font-semibold ${parsed.fileSize ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500 font-normal'}`}
                    >
                      {parsed.fileSize ? parsed.fileSize.label : 'Not found'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Format</dt>
                    <dd
                      data-testid="parsed-format"
                      className={`font-semibold ${parsed.format ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500 font-normal'}`}
                    >
                      {parsed.format ? parsed.format.label : 'Not found'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Background</dt>
                    <dd
                      data-testid="parsed-background"
                      className={`font-semibold flex items-center gap-1.5 ${parsed.background ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500 font-normal'}`}
                    >
                      {parsed.background && parsed.background.hex && (
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: parsed.background.hex }}
                          className="inline-block h-3.5 w-3.5 rounded-sm border border-slate-400/70 shrink-0"
                        />
                      )}
                      <span>{parsed.background ? parsed.background.label : 'Not found'}</span>
                    </dd>
                  </div>
                </dl>
              </div>

              {parsed.unrecognized.length > 0 && (
                <div
                  data-testid="form-rules-unrecognized"
                  className="rounded-xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="font-semibold">Could not apply automatically (check manually):</p>
                    <ul className="mt-1 list-disc list-inside space-y-0.5">
                      {parsed.unrecognized.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {parsed.background && bgPolicy.isStrictOfficial && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Note: The active official preset locks its required background colour, so Apply will keep that background unchanged.
                </p>
              )}

              {appliedSummary && (
                <div
                  data-testid="form-rules-applied-msg"
                  className="rounded-xl border border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-50/90 dark:bg-emerald-950/35 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2"
                >
                  <Check className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="font-semibold">
                      {appliedSummary.length > 0
                        ? `Applied to studio: ${appliedSummary.join(' · ')}`
                        : 'No editable settings changed.'}
                    </p>
                    {appliedSkipped.map((note) => (
                      <p key={note} className="mt-0.5 text-emerald-800/90 dark:text-emerald-200/90">
                        {note}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                Supports mm, cm, inch, px, KB/MB limits, JPG/PNG/WebP/PDF, colours &amp; hex codes.
              </p>
              <button
                type="button"
                data-testid="form-rules-apply-btn"
                disabled={!parsed.hasAnyMatch}
                onClick={handleApply}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-500 hover:to-sky-500 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
              >
                <Check className="h-4 w-4" />
                Apply to Studio
              </button>
            </div>
          </TiltGlassCard>

          {/* 2) Real Size on Screen */}
          <TiltGlassCard className="lg:col-span-6" testId="real-size-card" reduced={reduced}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm cz-extras-icon-anim">
                  <Ruler className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    2. Real Size on Screen
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Match the box to a bank/ID card ({ID_CARD_WIDTH_MM} × {ID_CARD_HEIGHT_MM} mm)
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {pxPerMm.toFixed(2)} <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">px/mm</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {hasSavedCal ? 'Saved on device' : 'Default scale'}
                </div>
              </div>
            </div>

            {/* Calibration stage */}
            <div
              ref={stageRef}
              className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/85 dark:bg-slate-900/65 p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Step A — Place a real bank or ID card against the box
                </span>
              </div>

              <div className="overflow-x-auto pb-1">
                <div
                  data-testid="calibration-card-box"
                  style={{
                    width: `${cardSizePx.widthPx}px`,
                    height: `${cardSizePx.heightPx}px`
                  }}
                  className="relative mx-auto rounded-lg border-2 border-dashed border-indigo-500/80 dark:border-sky-400/80 bg-gradient-to-br from-indigo-500/12 via-sky-500/10 to-transparent flex flex-col items-center justify-center text-center p-2 transition-none"
                >
                  <div className="h-5 w-7 rounded-sm border border-amber-500/70 bg-amber-300/40 dark:bg-amber-400/25 mb-1.5" aria-hidden="true" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Bank / ID Card
                  </span>
                  <span className="text-[10px] font-medium tabular-nums text-slate-600 dark:text-slate-300 mt-0.5">
                    {ID_CARD_WIDTH_MM} × {ID_CARD_HEIGHT_MM} mm
                  </span>
                </div>
              </div>

              {cardOverflows && (
                <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                  Card box is wider than this viewport — scroll sideways inside the box area to measure edge to edge.
                </p>
              )}

              <div className="mt-3.5 flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Shrink calibration card"
                  onClick={() => setPxPerMm((v) => Math.max(MIN_PX_PER_MM, Number((v - 0.05).toFixed(2))))}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  data-testid="calibration-slider"
                  aria-label="Screen calibration pixels per millimeter"
                  min={MIN_PX_PER_MM}
                  max={MAX_PX_PER_MM}
                  step={0.01}
                  value={pxPerMm}
                  onChange={(e) => setPxPerMm(Number(e.target.value))}
                  className="w-full accent-indigo-600 dark:accent-sky-400 cursor-pointer"
                />
                <button
                  type="button"
                  aria-label="Grow calibration card"
                  onClick={() => setPxPerMm((v) => Math.min(MAX_PX_PER_MM, Number((v + 0.05).toFixed(2))))}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="calibration-save-btn"
                    onClick={handleSaveCal}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3 py-1.5 text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save calibration
                  </button>
                  <button
                    type="button"
                    data-testid="calibration-reset-btn"
                    onClick={handleResetCal}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
                {savedNotice && (
                  <span data-testid="calibration-notice" className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    {savedNotice}
                  </span>
                )}
              </div>
            </div>

            {/* True printed size preview */}
            <div className="mt-4 flex-1 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/75 dark:bg-slate-900/50 p-4 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Step B — True printed size preview
                </span>
                <div className="flex flex-wrap gap-1" role="tablist" aria-label="Choose size to inspect">
                  {(
                    [
                      ['current', 'Current'],
                      ['stamp', 'Stamp'],
                      ['passport', 'Passport'],
                      ['us_visa', '2×2 in']
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={previewMode === id}
                      onClick={() => setPreviewMode(id)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        previewMode === id
                          ? 'bg-indigo-600 text-white dark:bg-sky-500 dark:text-slate-950'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto flex-1 flex flex-col items-center justify-center py-2">
                <div
                  data-testid="real-size-photo-frame"
                  className="inline-flex flex-col items-start"
                >
                  {/* Top mm ruler */}
                  <div
                    style={{ width: `${photoBox.widthPx}px` }}
                    className="relative h-5 border-b border-slate-400/80 dark:border-slate-500/80 mb-1"
                    aria-hidden="true"
                  >
                    {rulerTicks.map((tick) => (
                      <div
                        key={tick.mm}
                        style={{ left: `${tick.offsetPx}px` }}
                        className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center"
                      >
                        {tick.isMajor && (
                          <span className="text-[9px] tabular-nums text-slate-500 dark:text-slate-400 leading-none mb-0.5">
                            {tick.mm}
                          </span>
                        )}
                        <span
                          className={`w-px bg-slate-500/80 dark:bg-slate-400/80 ${
                            tick.isMajor ? 'h-2' : 'h-1'
                          }`}
                        />
                      </div>
                    ))}
                  </div>

                  <RealSizePhotoCanvas
                    sourceCanvas={sourceCanvas}
                    originalPhoto={originalPhoto}
                    backdropSpec={backdropSpec}
                    crop={crop}
                    extras={extras}
                    displayWidthPx={photoBox.widthPx}
                    displayHeightPx={photoBox.heightPx}
                    targetWidthPx={targetRenderDims.w}
                    targetHeightPx={targetRenderDims.h}
                  />
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span data-testid="real-size-label" className="font-semibold tabular-nums">
                  {activePhysical.label} ({round1(photoBox.widthPx)} × {round1(photoBox.heightPx)} CSS px)
                </span>
                {photoBox.overflowsContainer && (
                  <span className="text-[11px] text-amber-700 dark:text-amber-300">
                    True width exceeds this panel — scroll sideways instead of shrinking.
                  </span>
                )}
              </div>
              {activePhysical.note && (
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                  {activePhysical.note}
                </p>
              )}
            </div>
          </TiltGlassCard>
        </div>

        {/* Parts 3 & 4: Sample Documents + Share This Preset */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <TiltGlassCard className="lg:col-span-6" testId="doc-preview-card" reduced={reduced}>
            <DocumentPreviewCardContent
              sourceCanvas={sourceCanvas}
              originalPhoto={originalPhoto}
              backdropSpec={backdropSpec}
              crop={crop}
              extras={extras}
              targetWidthPx={outputWidthPx}
              targetHeightPx={outputHeightPx}
            />
          </TiltGlassCard>

          <TiltGlassCard className="lg:col-span-6" testId="share-preset-card" reduced={reduced}>
            <SharePresetCardContent
              selectedPreset={selectedPreset}
              customWidth={customWidth}
              customHeight={customHeight}
              customUnit={customUnit}
              exportFormat={exportFormat}
              downloadPreset={downloadPreset}
              customTargetKb={customTargetKb}
              bgColor={bgColor}
              customColor={customColor}
              sharedNotice={sharedPresetNotice}
            />
          </TiltGlassCard>
        </div>

        {/* Part 5: Smart Tips & Tricks */}
        <SmartTipsGrid activeStep={activeStep} onShowMeTip={onShowMeTip} />
      </div>
    </section>
  );
}

export default StudioExtrasSection;
