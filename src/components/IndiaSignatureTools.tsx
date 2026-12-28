import React, { useState, useCallback, useEffect } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  PenTool,
  Printer,
  Shield,
  Upload,
  XCircle
} from 'lucide-react';
import { loadImageWithExifFix } from '../utils/imageUtils';
import { cleanSignatureImage } from '../utils/pakistanDocumentTools';
import type { IndiaPhotoPresetId } from '../utils/indiaPhotoPresets';

type SigExamMode = 'ibps' | 'ssc' | 'upsc';

interface SigModeSpec {
  id: SigExamMode;
  label: string;
  defaultW: number;
  defaultH: number;
  lockSize: boolean;
  minKb: number;
  maxKb: number;
  hint: string;
}

const SIG_SPECS: Record<SigExamMode, SigModeSpec> = {
  ibps: {
    id: 'ibps',
    label: 'IBPS (140×60 px, 10–20 KB)',
    defaultW: 140,
    defaultH: 60,
    lockSize: true,
    minKb: 10,
    maxKb: 20,
    hint: 'Fixed 140×60 px JPG between 10 KB and 20 KB.'
  },
  ssc: {
    id: 'ssc',
    label: 'SSC (10–20 KB)',
    defaultW: 280,
    defaultH: 100,
    lockSize: false,
    minKb: 10,
    maxKb: 20,
    hint: 'SSC captures photos live; prepare your signature JPG between 10 KB and 20 KB.'
  },
  upsc: {
    id: 'upsc',
    label: 'UPSC (20–100 KB)',
    defaultW: 400,
    defaultH: 160,
    lockSize: false,
    minKb: 20,
    maxKb: 100,
    hint: 'Clear black ink signature JPG between 20 KB and 100 KB.'
  }
};

function estimateDataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] ?? '';
  return Math.round((base64.length * 3) / 4);
}

function encodeSignatureInRange(
  sourceCanvas: HTMLCanvasElement,
  targetW: number,
  targetH: number,
  minKb: number,
  maxKb: number
): { dataUrl: string; sizeBytes: number; width: number; height: number } {
  const out = document.createElement('canvas');
  out.width = Math.max(40, Math.round(targetW));
  out.height = Math.max(20, Math.round(targetH));
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, out.width, out.height);
    const scale = Math.min(out.width / sourceCanvas.width, out.height / sourceCanvas.height);
    const dw = Math.round(sourceCanvas.width * scale);
    const dh = Math.round(sourceCanvas.height * scale);
    const dx = Math.round((out.width - dw) / 2);
    const dy = Math.round((out.height - dh) / 2);
    ctx.drawImage(sourceCanvas, dx, dy, dw, dh);
  }

  const targetMidBytes = ((minKb + maxKb) / 2) * 1024;
  const maxBytes = maxKb * 1024;
  const minBytes = minKb * 1024;

  let low = 0.08;
  let high = 0.99;
  let bestUrl = out.toDataURL('image/jpeg', 0.88);
  let bestBytes = estimateDataUrlBytes(bestUrl);

  for (let i = 0; i < 8; i++) {
    const mid = (low + high) / 2;
    const url = out.toDataURL('image/jpeg', mid);
    const bytes = estimateDataUrlBytes(url);

    const bestInRange = bestBytes >= minBytes && bestBytes <= maxBytes;
    const currInRange = bytes >= minBytes && bytes <= maxBytes;
    if (currInRange && !bestInRange) {
      bestUrl = url;
      bestBytes = bytes;
    } else if (
      (currInRange && bestInRange) ||
      (!currInRange && !bestInRange)
    ) {
      if (Math.abs(bytes - targetMidBytes) < Math.abs(bestBytes - targetMidBytes)) {
        bestUrl = url;
        bestBytes = bytes;
      }
    }

    if (bytes > targetMidBytes) {
      high = mid;
    } else {
      low = mid;
    }
  }

  // If still slightly below minKb even at 0.99 quality (very plain white box), keep highest-quality output.
  if (bestBytes < minBytes) {
    const maxQ = out.toDataURL('image/jpeg', 0.99);
    const maxQBytes = estimateDataUrlBytes(maxQ);
    if (maxQBytes > bestBytes && maxQBytes <= maxBytes) {
      bestUrl = maxQ;
      bestBytes = maxQBytes;
    }
  }

  return { dataUrl: bestUrl, sizeBytes: bestBytes, width: out.width, height: out.height };
}

interface IndiaSignatureToolsProps {
  activePresetId: IndiaPhotoPresetId;
  onOpenPrintStudio: () => void;
}

export const IndiaSignatureTools: React.FC<IndiaSignatureToolsProps> = ({
  activePresetId,
  onOpenPrintStudio
}) => {
  const initialMode: SigExamMode =
    activePresetId === 'ssc' ? 'ssc' : activePresetId === 'upsc' ? 'upsc' : 'ibps';

  const [mode, setMode] = useState<SigExamMode>(initialMode);
  const [sigImg, setSigImg] = useState<HTMLImageElement | null>(null);
  const [threshold, setThreshold] = useState(180);
  const [customW, setCustomW] = useState(SIG_SPECS[initialMode].defaultW);
  const [customH, setCustomH] = useState(SIG_SPECS[initialMode].defaultH);
  const [output, setOutput] = useState<{
    dataUrl: string;
    sizeBytes: number;
    width: number;
    height: number;
  } | null>(null);

  // Sync signature tab mode when user switches between IBPS, SSC, and UPSC preset cards.
  useEffect(() => {
    if (activePresetId === 'ibps' || activePresetId === 'ssc' || activePresetId === 'upsc') {
      setMode(activePresetId);
      setCustomW(SIG_SPECS[activePresetId].defaultW);
      setCustomH(SIG_SPECS[activePresetId].defaultH);
    }
  }, [activePresetId]);

  const activeSpec = SIG_SPECS[mode];
  const targetW = activeSpec.lockSize ? activeSpec.defaultW : customW;
  const targetH = activeSpec.lockSize ? activeSpec.defaultH : customH;

  const rebuildOutput = useCallback(
    (img: HTMLImageElement, thr: number, w: number, h: number, spec: SigModeSpec) => {
      const cleaned = cleanSignatureImage(img, thr);
      setOutput(encodeSignatureInRange(cleaned, w, h, spec.minKb, spec.maxKb));
    },
    []
  );

  useEffect(() => {
    if (sigImg) {
      rebuildOutput(sigImg, threshold, targetW, targetH, activeSpec);
    }
  }, [sigImg, threshold, targetW, targetH, activeSpec, rebuildOutput]);

  const handleUploadSig = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImageWithExifFix(file);
      setSigImg(img);
    } catch {
      // ignore invalid image files
    }
  };

  const kbVal = output ? output.sizeBytes / 1024 : null;
  const kbPass = kbVal !== null && kbVal >= activeSpec.minKb && kbVal <= activeSpec.maxKb;

  return (
    <section
      data-testid="india-signature-tools"
      className="max-w-[1180px] mx-auto px-4 sm:px-6 pb-10"
    >
      <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#111e3d] text-amber-300 flex items-center justify-center shrink-0">
              <PenTool className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                India Exam Signature Resizer &amp; Cleaner (On-Device)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Clean white background, exact pixel crop, and KB range targeting for IBPS, SSC, and UPSC signatures.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPrintStudio}
            className="px-3.5 py-2 rounded-xl bg-[#111e3d] hover:bg-[#1a2e5c] border border-amber-300/40 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-amber-300" />
            <span>Open Print Studio</span>
          </button>
        </div>

        {/* SSC Live Capture Callout */}
        {activePresetId === 'ssc' && (
          <div
            data-testid="ssc-live-photo-notice"
            className="mx-5 mt-4 rounded-xl border border-amber-300/80 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-200"
          >
            <Camera className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">SSC uses live photo capture</p>
              <p className="mt-0.5 leading-snug">
                Staff Selection Commission portals capture your portrait live using a webcam or app camera during application. Use this tool to prepare only your signature JPG (10–20 KB).
              </p>
            </div>
          </div>
        )}

        {/* Exam mode tabs */}
        <div className="px-5 pt-4 flex flex-wrap gap-2">
          {(['ibps', 'ssc', 'upsc'] as SigExamMode[]).map((id) => {
            const spec = SIG_SPECS[id];
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`india-sig-tab-${id}`}
                onClick={() => {
                  setMode(id);
                  setCustomW(spec.defaultW);
                  setCustomH(spec.defaultH);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#111e3d] text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                }`}
              >
                {spec.label}
              </button>
            );
          })}
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-5 items-start">
          <div className="space-y-3.5">
            <label className="block border-2 border-dashed border-indigo-300 dark:border-indigo-800 rounded-xl p-5 text-center cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/jpg"
                onChange={handleUploadSig}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-indigo-600 dark:text-amber-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Upload Signature Photo or Scan
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {activeSpec.hint}
              </p>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Width (px)
                </span>
                <input
                  type="number"
                  min={60}
                  max={1200}
                  disabled={activeSpec.lockSize}
                  value={targetW}
                  onChange={(e) => setCustomW(Math.max(60, Math.min(1200, Number(e.target.value) || 140)))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono disabled:opacity-60"
                />
              </label>
              <label className="block text-xs">
                <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Height (px)
                </span>
                <input
                  type="number"
                  min={30}
                  max={600}
                  disabled={activeSpec.lockSize}
                  value={targetH}
                  onChange={(e) => setCustomH(Math.max(30, Math.min(600, Number(e.target.value) || 60)))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono disabled:opacity-60"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>Paper Whiten Threshold</span>
                <span className="font-mono text-indigo-700 dark:text-amber-300">{threshold}</span>
              </div>
              <input
                type="range"
                min={120}
                max={230}
                step={2}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              Processed locally in your browser — never uploaded.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3">
            {output && kbVal !== null ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Signature Output ({output.width}×{output.height} px)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-bold ${
                      kbPass
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {kbPass ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    {kbVal.toFixed(1)} KB ({activeSpec.minKb}–{activeSpec.maxKb} KB)
                  </span>
                </div>
                <div className="bg-white rounded-lg border border-slate-200 dark:border-slate-700 p-4 flex items-center justify-center">
                  <img
                    src={output.dataUrl}
                    alt="Cleaned exam signature preview"
                    className="max-h-36 object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = output.dataUrl;
                    link.download = `${mode}-signature-${output.width}x${output.height}.jpg`;
                    link.click();
                  }}
                  className="w-full py-2 px-4 rounded-xl bg-[#111e3d] hover:bg-[#1a2e5c] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-amber-300" />
                  <span>Download {mode.toUpperCase()} Signature JPG ({kbVal.toFixed(1)} KB)</span>
                </button>
                {!kbPass && (
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-snug">
                    Very plain white backgrounds compress tightly. Increase pixel dimensions (if allowed for {mode.toUpperCase()}) or slightly lower the threshold to stay inside {activeSpec.minKb}–{activeSpec.maxKb} KB.
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-10 text-center">
                Upload a signature photo signed in dark ink on plain white paper to clean shadows, resize to exact pixels, and target the {activeSpec.minKb}–{activeSpec.maxKb} KB range.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
