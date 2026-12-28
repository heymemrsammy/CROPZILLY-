import React, { useEffect, useRef, useState } from 'react';
import {
  Columns2,
  Download,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  SplitSquareHorizontal,
  X
} from 'lucide-react';
import { applyAutoEnhanceAndHdrRgba } from '../utils/hdEnhance';
import type { HdUpscaleResult } from '../services/hdUpscaler';

interface HdCompareModalProps {
  open: boolean;
  beforeCanvas: HTMLCanvasElement | null;
  result: HdUpscaleResult | null;
  autoEnhance: boolean;
  onAutoEnhanceChange: (val: boolean) => void;
  hdrLook: number;
  onHdrLookChange: (val: number) => void;
  onDownload: (format: 'png' | 'jpg') => void;
  onClose: () => void;
}

const ZOOM_MIN = 1;
const ZOOM_MAX = 8;

export const HdCompareModal: React.FC<HdCompareModalProps> = ({
  open,
  beforeCanvas,
  result,
  autoEnhance,
  onAutoEnhanceChange,
  hdrLook,
  onHdrLookChange,
  onDownload,
  onClose
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'side'>('split');
  const [splitPct, setSplitPct] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);

  const dragRef = useRef<{ mode: 'none' | 'pan' | 'split'; startX: number; startY: number; startPanX: number; startPanY: number }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0
  });
  const stageBoxRef = useRef<HTMLDivElement | null>(null);

  // Build lightweight preview data URL of BEFORE image once per result
  useEffect(() => {
    if (!open || !beforeCanvas) {
      setBeforeUrl(null);
      return;
    }
    setBeforeUrl(beforeCanvas.toDataURL('image/png'));
  }, [open, beforeCanvas]);

  // Apply Auto Enhance + HDR look live to a preview copy (never re-runs ESRGAN or BG removal)
  useEffect(() => {
    if (!open || !result) {
      setAfterUrl(null);
      return;
    }
    const timer = window.setTimeout(() => {
      const src = result.canvas;
      const previewLong = Math.min(1600, Math.max(src.width, src.height));
      const scale = previewLong / Math.max(src.width, src.height);
      const pw = Math.max(1, Math.round(src.width * scale));
      const ph = Math.max(1, Math.round(src.height * scale));
      const tmp = document.createElement('canvas');
      tmp.width = pw;
      tmp.height = ph;
      const ctx = tmp.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, pw, ph);
      if (autoEnhance || hdrLook > 0) {
        const imgData = ctx.getImageData(0, 0, pw, ph);
        const enhanced = applyAutoEnhanceAndHdrRgba(imgData.data, pw, ph, autoEnhance, hdrLook);
        imgData.data.set(enhanced);
        ctx.putImageData(imgData, 0, 0);
      }
      setAfterUrl(tmp.toDataURL('image/jpeg', 0.94));
    }, 35);
    return () => window.clearTimeout(timer);
  }, [open, result, autoEnhance, hdrLook]);

  useEffect(() => {
    if (zoom <= 1.01) setPan({ x: 0, y: 0 });
  }, [zoom]);

  if (!open || !result) return null;

  const aspect = result.width / Math.max(1, result.height);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
    setZoom((z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Number((z * factor).toFixed(2)))));
  };

  const handlePanStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.mode === 'split') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { mode: 'pan', startX: e.clientX, startY: e.clientY, startPanX: pan.x, startPanY: pan.y };
  };

  const handlePanMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.mode === 'split' && stageBoxRef.current) {
      const rect = stageBoxRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      setSplitPct(Math.max(0, Math.min(100, pct)));
      return;
    }
    if (dragRef.current.mode === 'pan') {
      setPan({
        x: dragRef.current.startPanX + (e.clientX - dragRef.current.startX),
        y: dragRef.current.startPanY + (e.clientY - dragRef.current.startY)
      });
    }
  };

  const handlePointerEnd = () => {
    dragRef.current.mode = 'none';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden animate-studio-fade">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              Before / After Zoom — {result.width} × {result.height} px
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
              Model: {result.modelId} • {(result.elapsedMs / 1000).toFixed(1)}s
              {result.fellBack ? ` (fallback from ${result.requestedModel})` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 transition-colors ${
                  viewMode === 'split'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <SplitSquareHorizontal className="w-3.5 h-3.5" /> Split
              </button>
              <button
                type="button"
                onClick={() => setViewMode('side')}
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 transition-colors ${
                  viewMode === 'side'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" /> Side by Side
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interactive Stage */}
        <div
          onWheel={handleWheel}
          className="relative flex-1 min-h-[340px] sm:min-h-[460px] bg-slate-200/80 dark:bg-slate-950 overflow-hidden flex items-center justify-center p-4 select-none"
        >
          {viewMode === 'split' ? (
            <div
              ref={stageBoxRef}
              onPointerDown={handlePanStart}
              onPointerMove={handlePanMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className="relative rounded-xl overflow-hidden shadow-2xl ring-1 ring-slate-900/15 dark:ring-white/10 bg-checkered cursor-grab active:cursor-grabbing touch-none"
              style={{
                aspectRatio: `${aspect}`,
                width: '100%',
                maxWidth: aspect >= 1 ? '680px' : `min(100%, calc(58vh * ${aspect.toFixed(4)}))`
              }}
            >
              {/* After layer (full) */}
              {afterUrl && (
                <img
                  src={afterUrl}
                  alt="Upscaled high resolution preview"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: 'center center'
                  }}
                />
              )}
              {/* Before layer (clipped left side) */}
              {beforeUrl && (
                <div
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                >
                  <img
                    src={beforeUrl}
                    alt="Original resolution preview"
                    draggable={false}
                    className="w-full h-full object-contain"
                    style={{
                      transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                      transformOrigin: 'center center'
                    }}
                  />
                </div>
              )}

              {/* Labels */}
              <span className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-semibold">
                Before ({beforeCanvas?.width}×{beforeCanvas?.height})
              </span>
              <span className="pointer-events-none absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-blue-600/90 text-white text-[10px] font-semibold">
                After ({result.width}×{result.height})
              </span>

              {/* Draggable Divider */}
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  stageBoxRef.current?.setPointerCapture(e.pointerId);
                  dragRef.current.mode = 'split';
                }}
                style={{ left: `${splitPct}%` }}
                className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.6)] cursor-ew-resize z-10 flex items-center justify-center"
              >
                <div className="w-7 h-7 rounded-full bg-white text-slate-900 shadow-lg border border-slate-300 flex items-center justify-center text-[10px] font-bold">
                  ⇄
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-4xl">
              {[
                { label: `Before (${beforeCanvas?.width}×${beforeCanvas?.height})`, url: beforeUrl, badge: 'bg-slate-900/85' },
                { label: `After (${result.width}×${result.height})`, url: afterUrl, badge: 'bg-blue-600/90' }
              ].map((pane) => (
                <div
                  key={pane.label}
                  onPointerDown={handlePanStart}
                  onPointerMove={handlePanMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  className="relative rounded-xl overflow-hidden shadow-xl ring-1 ring-slate-900/15 dark:ring-white/10 bg-checkered cursor-grab active:cursor-grabbing touch-none mx-auto w-full"
                  style={{
                    aspectRatio: `${aspect}`,
                    maxWidth: aspect >= 1 ? '440px' : `min(100%, calc(52vh * ${aspect.toFixed(4)}))`
                  }}
                >
                  {pane.url && (
                    <img
                      src={pane.url}
                      alt={pane.label}
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none"
                      style={{
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        transformOrigin: 'center center'
                      }}
                    />
                  )}
                  <span className={`pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-white text-[10px] font-semibold ${pane.badge}`}>
                    {pane.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom controls: Enhance + Zoom + Download */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoEnhance}
                onChange={(e) => onAutoEnhanceChange(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
              />
              Auto Enhance
            </label>

            <div className="flex items-center gap-2 min-w-[165px]">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">HDR Look</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={hdrLook}
                onChange={(e) => onHdrLookChange(Number(e.target.value))}
                className="studio-slider flex-1"
              />
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 w-7 text-right">{hdrLook}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
              <button
                type="button"
                aria-label="Zoom out comparison"
                onClick={() => setZoom((z) => Math.max(ZOOM_MIN, Number((z > 2 ? z - 1 : z - 0.5).toFixed(2))))}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-200 min-w-[44px] text-center">
                {zoom.toFixed(1)}×
              </span>
              <button
                type="button"
                aria-label="Zoom in comparison"
                onClick={() => setZoom((z) => Math.min(ZOOM_MAX, Number((z >= 2 ? z + 1 : z + 0.5).toFixed(2))))}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              {zoom !== 1 && (
                <button
                  type="button"
                  aria-label="Reset comparison zoom"
                  onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
                  className="p-1.5 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 border-l border-slate-200 dark:border-slate-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDownload('png')}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> PNG
            </button>
            <button
              type="button"
              onClick={() => onDownload('jpg')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> JPG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
