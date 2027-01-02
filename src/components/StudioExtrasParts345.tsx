import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowUpRight,
  Briefcase,
  Check,
  Copy,
  Download,
  FileBadge2,
  FileSpreadsheet,
  HardDrive,
  Lightbulb,
  Printer,
  QrCode,
  Scissors,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  UserCheck
} from 'lucide-react';
import type { BgColorType, CropTransform, DownloadPreset, PresetSizeId, StudioStepId } from '../types';
import type {
  BackgroundBackdropSpec,
  PreviewRenderExtras
} from '../utils/backgroundStudio';
import { renderThumbnailPreviewCanvas } from '../utils/backgroundStudio';
import type { ExportFormatType } from '../utils/usPhotoPresets';
import {
  buildSharePresetUrl,
  buildSharedPresetPayload,
  describeSharedPreset
} from '../utils/sharePreset';
import {
  STEP_DISPLAY_LABELS,
  getSmartTipsForStep,
  type SmartTipIconId,
  type SmartTipItem
} from '../utils/smartTips';

type DocPreviewId = 'form' | 'admit' | 'cv';

interface DocPhotoCanvasProps {
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
  originalPhoto: HTMLImageElement | null;
  backdropSpec: BackgroundBackdropSpec;
  crop: CropTransform;
  extras: PreviewRenderExtras;
  targetWidthPx: number;
  targetHeightPx: number;
  displayWidthPx: number;
  displayHeightPx: number;
  className?: string;
}

function DocPhotoCanvas({
  sourceCanvas,
  originalPhoto,
  backdropSpec,
  crop,
  extras,
  targetWidthPx,
  targetHeightPx,
  displayWidthPx,
  displayHeightPx,
  className = ''
}: DocPhotoCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !sourceCanvas) return;
    const dpr = Math.min(3, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));
    const bw = Math.max(1, Math.round(displayWidthPx * dpr));
    const bh = Math.max(1, Math.round(displayHeightPx * dpr));
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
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
  }, [sourceCanvas, originalPhoto, backdropSpec, crop, extras, targetWidthPx, targetHeightPx, displayWidthPx, displayHeightPx]);

  return (
    <canvas
      ref={ref}
      style={{ width: `${displayWidthPx}px`, height: `${displayHeightPx}px` }}
      className={`block object-cover ${className}`}
      aria-label="Your photo placed inside a sample document preview"
    />
  );
}

function SampleWatermark() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      <span className="rotate-[-20deg] text-3xl sm:text-4xl font-black tracking-[0.28em] uppercase text-slate-900/[0.06] dark:text-white/[0.07]">
        SAMPLE
      </span>
    </div>
  );
}

function TipIcon({ id }: { id: SmartTipIconId }) {
  switch (id) {
    case 'brush':
      return <Scissors className="h-4 w-4" />;
    case 'hair':
      return <Sparkles className="h-4 w-4" />;
    case 'light':
      return <Sun className="h-4 w-4" />;
    case 'contrast':
      return <SlidersHorizontal className="h-4 w-4" />;
    case 'print':
      return <Printer className="h-4 w-4" />;
    case 'kb':
      return <HardDrive className="h-4 w-4" />;
    case 'bg':
      return <UserCheck className="h-4 w-4" />;
    case 'crop':
    default:
      return <Lightbulb className="h-4 w-4" />;
  }
}

export interface DocumentPreviewCardProps {
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
  originalPhoto: HTMLImageElement | null;
  backdropSpec: BackgroundBackdropSpec;
  crop: CropTransform;
  extras: PreviewRenderExtras;
  targetWidthPx: number;
  targetHeightPx: number;
}

export function DocumentPreviewCardContent({
  sourceCanvas,
  originalPhoto,
  backdropSpec,
  crop,
  extras,
  targetWidthPx,
  targetHeightPx
}: DocumentPreviewCardProps) {
  const [activeDoc, setActiveDoc] = useState<DocPreviewId>('form');

  const photoAspect = Math.max(0.65, Math.min(1.25, targetWidthPx / Math.max(1, targetHeightPx)));
  const slotW = 74;
  const slotH = Math.round(slotW / photoAspect);
  const clampedSlotH = Math.max(66, Math.min(104, slotH));

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm cz-extras-icon-anim">
            <FileSpreadsheet className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
              3. See It on a Document
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Preview how your photo sits on real layouts (all marked Sample)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Sample document type">
          {(
            [
              ['form', 'Form'],
              ['admit', 'Admit Card'],
              ['cv', 'CV']
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              data-testid={`doc-tab-${id}`}
              aria-selected={activeDoc === id}
              onClick={() => setActiveDoc(id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeDoc === id
                  ? 'bg-indigo-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Animated Sample Mockup Frame */}
      <div
        key={activeDoc}
        data-testid={`doc-preview-${activeDoc}`}
        className="cz-doc-enter relative rounded-xl border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-950/90 p-4 sm:p-5 shadow-inner overflow-hidden min-h-[240px]"
      >
        <SampleWatermark />

        {/* Visible Sample label on every layout */}
        <div className="relative z-10 flex items-center justify-between gap-2 pb-2.5 mb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            {activeDoc === 'form' && <FileSpreadsheet className="h-3.5 w-3.5 text-indigo-600 dark:text-sky-400" />}
            {activeDoc === 'admit' && <FileBadge2 className="h-3.5 w-3.5 text-indigo-600 dark:text-sky-400" />}
            {activeDoc === 'cv' && <Briefcase className="h-3.5 w-3.5 text-indigo-600 dark:text-sky-400" />}
            <span>
              {activeDoc === 'form'
                ? 'Application Form'
                : activeDoc === 'admit'
                ? 'Exam Admit Card'
                : 'Curriculum Vitae'}
            </span>
          </div>
          <span
            data-testid="doc-sample-marker"
            className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700 dark:text-amber-300 border border-amber-400/70 dark:border-amber-500/60 bg-amber-50/90 dark:bg-amber-950/50 px-2 py-0.5 rounded"
          >
            Sample
          </span>
        </div>

        {activeDoc === 'form' && (
          <div className="relative z-10 flex gap-4 items-start">
            <div className="flex-1 space-y-2.5 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-slate-400">Applicant Full Name</div>
                <div className="mt-0.5 h-6 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2 flex items-center text-slate-500 dark:text-slate-400">
                  Sample Applicant
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-400">Date of Birth</div>
                  <div className="mt-0.5 h-6 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2 flex items-center text-slate-400">
                    DD / MM / YYYY
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-400">Reference No.</div>
                  <div className="mt-0.5 h-6 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2 flex items-center font-mono text-[11px] text-slate-400">
                    APP-0000-00
                  </div>
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-slate-400">Mailing Address</div>
                <div className="mt-0.5 h-10 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-slate-400">
                  Street address placeholder (Sample only)
                </div>
              </div>
            </div>
            <div className="shrink-0 flex flex-col items-center">
              <div className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
                <DocPhotoCanvas
                  sourceCanvas={sourceCanvas}
                  originalPhoto={originalPhoto}
                  backdropSpec={backdropSpec}
                  crop={crop}
                  extras={extras}
                  targetWidthPx={targetWidthPx}
                  targetHeightPx={targetHeightPx}
                  displayWidthPx={slotW}
                  displayHeightPx={clampedSlotH}
                />
              </div>
              <span className="mt-1 text-[9px] uppercase tracking-wide text-slate-400">
                Affix Photo
              </span>
            </div>
          </div>
        )}

        {activeDoc === 'admit' && (
          <div className="relative z-10 flex gap-4 items-center">
            <div className="shrink-0 p-1.5 rounded-lg border-2 border-indigo-200 dark:border-sky-700/70 bg-white dark:bg-slate-900 shadow-sm">
              <DocPhotoCanvas
                sourceCanvas={sourceCanvas}
                originalPhoto={originalPhoto}
                backdropSpec={backdropSpec}
                crop={crop}
                extras={extras}
                targetWidthPx={targetWidthPx}
                targetHeightPx={targetHeightPx}
                displayWidthPx={slotW + 4}
                displayHeightPx={clampedSlotH + 4}
                className="rounded-sm"
              />
            </div>
            <div className="flex-1 space-y-2 text-xs min-w-0">
              <div className="font-bold text-slate-900 dark:text-white text-sm truncate">
                Candidate Name (Sample)
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block">Roll Number</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">000-0000</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block">Room / Seat</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">Hall A · 00</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] uppercase text-slate-400 block">Test Center</span>
                  <span className="text-slate-600 dark:text-slate-300">Sample Examination Center</span>
                </div>
              </div>
              <div className="pt-2 border-t border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-between text-[10px] text-slate-400">
                <span>Authorized Signatory (Sample)</span>
                <span className="h-3 w-16 rounded-sm bg-slate-200/80 dark:bg-slate-800" aria-hidden="true" />
              </div>
            </div>
          </div>
        )}

        {activeDoc === 'cv' && (
          <div className="relative z-10 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="shrink-0 overflow-hidden rounded-full ring-2 ring-indigo-500/40 dark:ring-sky-400/50 shadow-sm bg-white dark:bg-slate-900">
                <DocPhotoCanvas
                  sourceCanvas={sourceCanvas}
                  originalPhoto={originalPhoto}
                  backdropSpec={backdropSpec}
                  crop={crop}
                  extras={extras}
                  targetWidthPx={targetWidthPx}
                  targetHeightPx={targetHeightPx}
                  displayWidthPx={70}
                  displayHeightPx={70}
                />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Your Name (Sample CV)
                </div>
                <div className="text-xs text-indigo-600 dark:text-sky-400 font-medium">
                  Role / Profession Headline
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  email@example.com · City, Country
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400">
              <div className="space-y-1">
                <div className="font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">Skills</div>
                <div className="h-2 rounded bg-slate-200 dark:bg-slate-800 w-5/6" />
                <div className="h-2 rounded bg-slate-200 dark:bg-slate-800 w-2/3" />
                <div className="h-2 rounded bg-slate-200 dark:bg-slate-800 w-4/5" />
              </div>
              <div className="col-span-2 space-y-1.5">
                <div className="font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">Experience</div>
                <div className="h-2 rounded bg-slate-200 dark:bg-slate-800 w-full" />
                <div className="h-2 rounded bg-slate-200 dark:bg-slate-800 w-11/12" />
                <div className="h-2 rounded bg-slate-200 dark:bg-slate-800 w-3/4" />
              </div>
            </div>
          </div>
        )}
      </div>

      <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
        All previews are illustrative mockups marked Sample so you can judge framing, contrast, and background before submitting.
      </p>
    </div>
  );
}

export interface SharePresetCardProps {
  selectedPreset: PresetSizeId;
  customWidth: number;
  customHeight: number;
  customUnit: 'mm' | 'cm' | 'inch' | 'px';
  exportFormat: ExportFormatType;
  downloadPreset: DownloadPreset;
  customTargetKb: number;
  bgColor: BgColorType;
  customColor: string;
  sharedNotice?: string[] | null;
}

export function SharePresetCardContent({
  selectedPreset,
  customWidth,
  customHeight,
  customUnit,
  exportFormat,
  downloadPreset,
  customTargetKb,
  bgColor,
  customColor,
  sharedNotice
}: SharePresetCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const [copied, setCopied] = useState(false);

  const payload = useMemo(
    () =>
      buildSharedPresetPayload({
        selectedPreset,
        customWidth,
        customHeight,
        customUnit,
        exportFormat,
        downloadPreset,
        customTargetKb,
        bgColor,
        customColor
      }),
    [selectedPreset, customWidth, customHeight, customUnit, exportFormat, downloadPreset, customTargetKb, bgColor, customColor]
  );

  const summary = useMemo(() => describeSharedPreset(payload), [payload]);

  const shareUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://cropzilly.com/';
    return buildSharePresetUrl(base, payload);
  }, [payload]);

  useEffect(() => {
    let active = true;
    setQrError(false);
    QRCode.toDataURL(shareUrl, {
      width: 196,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrError(true);
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback selection copy
      const el = document.createElement('textarea');
      el.value = shareUrl;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(el);
      }
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'cropzilly-preset-qr.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm cz-extras-icon-anim">
            <Share2 className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
              4. Share This Preset
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Link &amp; QR code with settings only — never your photo
            </p>
          </div>
        </div>
      </div>

      {sharedNotice && sharedNotice.length > 0 && (
        <div
          data-testid="shared-preset-loaded-notice"
          className="mb-3 rounded-xl border border-indigo-300/80 dark:border-sky-600/70 bg-indigo-50/90 dark:bg-sky-950/40 px-3 py-2 text-xs text-indigo-900 dark:text-sky-200"
        >
          Loaded shared preset: {sharedNotice.join(' · ')}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
        {/* Crisp white-framed QR code so phone cameras scan cleanly in dark mode too */}
        <div className="shrink-0 flex flex-col items-center">
          <div className="rounded-xl bg-white p-2 border border-slate-200 dark:border-slate-700 shadow-sm">
            {qrDataUrl && !qrError ? (
              <img
                src={qrDataUrl}
                alt="QR code containing only your photo size, KB limit, format, and background colour preset"
                data-testid="share-preset-qr-img"
                className="h-32 w-32 sm:h-36 sm:w-36 block"
              />
            ) : (
              <div className="h-32 w-32 sm:h-36 sm:w-36 flex flex-col items-center justify-center text-slate-400 text-[11px] gap-1.5">
                <QrCode className="h-6 w-6" />
                <span>{qrError ? 'QR unavailable' : 'Generating...'}</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleDownloadQr}
            disabled={!qrDataUrl}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-sky-400 hover:underline disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3 w-3" />
            Save QR image
          </button>
        </div>

        <div className="flex-1 min-w-0 w-full space-y-3">
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/85 dark:bg-slate-900/60 p-3">
            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-2">
              Included in this link (your photo is never shared):
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Size</dt>
                <dd className="font-semibold text-slate-900 dark:text-white truncate">{summary.size}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">KB Limit</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">{summary.kb}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Format</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">{summary.format}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Background</dt>
                <dd className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  {summary.swatchHex && (
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: summary.swatchHex }}
                      className="inline-block h-3 w-3 rounded-sm border border-slate-400/70 shrink-0"
                    />
                  )}
                  <span className="truncate">{summary.background}</span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              data-testid="share-preset-url-input"
              aria-label="Shareable preset link"
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/70 px-3 py-2 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
            <button
              type="button"
              data-testid="share-preset-copy-btn"
              onClick={handleCopy}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:from-indigo-500 hover:to-sky-500 transition-opacity cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Anyone who opens this link or scans the QR gets your exact size, KB limit, format, and background colour, then uploads their own photo.
          </p>
        </div>
      </div>
    </div>
  );
}

export interface SmartTipsSectionProps {
  activeStep: StudioStepId;
  onShowMeTip: (tip: SmartTipItem) => void;
}

export function SmartTipsGrid({ activeStep, onShowMeTip }: SmartTipsSectionProps) {
  const [showAll, setShowAll] = useState(true);
  const tips = useMemo(() => getSmartTipsForStep(activeStep, showAll), [activeStep, showAll]);

  return (
    <div data-testid="smart-tips-section" className="mt-8 sm:mt-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm">
            <Lightbulb className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white leading-snug">
              5. Smart Tips &amp; Tricks
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Currently on <strong className="font-semibold text-indigo-700 dark:text-sky-400">{STEP_DISPLAY_LABELS[activeStep]}</strong> — tap &ldquo;Show me&rdquo; to jump straight to the real tool.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-1 self-start sm:self-auto">
          <button
            type="button"
            data-testid="tips-filter-step"
            onClick={() => setShowAll(false)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              !showAll
                ? 'bg-indigo-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            This step ({STEP_DISPLAY_LABELS[activeStep]})
          </button>
          <button
            type="button"
            data-testid="tips-filter-all"
            onClick={() => setShowAll(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              showAll
                ? 'bg-indigo-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All tips
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tips.map((tip) => {
          const isCurrent = tip.steps.includes(activeStep);
          return (
            <article
              key={tip.id}
              data-testid={`smart-tip-${tip.id}`}
              className="group cz-extras-grad-border cz-doc-enter shadow-[0_12px_34px_-22px_rgba(30,41,59,0.28)] dark:shadow-[0_12px_34px_-22px_rgba(2,6,23,0.75)]"
            >
              <div className="cz-extras-glass h-full p-4 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 dark:bg-sky-500/20 text-indigo-700 dark:text-sky-300 cz-extras-icon-anim">
                      <TipIcon id={tip.icon} />
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {tip.title}
                    </h4>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 flex-1">
                  {tip.body}
                </p>
                <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {isCurrent ? `For ${STEP_DISPLAY_LABELS[activeStep]}` : STEP_DISPLAY_LABELS[tip.step]}
                  </span>
                  <button
                    type="button"
                    data-testid={`smart-tip-show-${tip.id}`}
                    onClick={() => onShowMeTip(tip)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    {tip.actionLabel}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
