import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CropTransform } from '../types';
import {
  clampSplitPercent,
  renderThumbnailPreviewCanvas,
  type BackgroundBackdropSpec,
  type PreviewRenderExtras
} from '../utils/backgroundStudio';

interface BackgroundStudioThumbnailProps {
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
  originalPhoto?: HTMLImageElement | HTMLCanvasElement | null;
  spec: BackgroundBackdropSpec;
  splitRightSpec?: BackgroundBackdropSpec;
  splitPct?: number;
  targetWidth: number;
  targetHeight: number;
  crop: CropTransform;
  extras?: PreviewRenderExtras;
  longSidePx?: number;
  className?: string;
}

// Monotonic source identity tokens so cache entries invalidate accurately when a new canvas/image arrives
const sourceIdMap = new WeakMap<object, number>();
let nextSourceId = 1;
function getSourceToken(el: HTMLCanvasElement | HTMLImageElement | null | undefined): string {
  if (!el) return '0';
  let id = sourceIdMap.get(el);
  if (!id) {
    id = nextSourceId++;
    sourceIdMap.set(el, id);
  }
  const w = el instanceof HTMLImageElement ? el.naturalWidth || el.width : el.width;
  const h = el instanceof HTMLImageElement ? el.naturalHeight || el.height : el.height;
  return `${id}:${w}x${h}`;
}

// Small bounded LRU cache of rendered thumbnail pixels to make tab switches and scrolling instant
const THUMB_CACHE_LIMIT = 48;
const thumbCache = new Map<string, ImageData>();

function readThumbCache(key: string): ImageData | null {
  const hit = thumbCache.get(key);
  if (!hit) return null;
  // Refresh recency
  thumbCache.delete(key);
  thumbCache.set(key, hit);
  return hit;
}

function writeThumbCache(key: string, data: ImageData): void {
  if (thumbCache.has(key)) thumbCache.delete(key);
  thumbCache.set(key, data);
  while (thumbCache.size > THUMB_CACHE_LIMIT) {
    const oldestKey = thumbCache.keys().next().value;
    if (oldestKey === undefined) break;
    thumbCache.delete(oldestKey);
  }
}

// Shared FIFO scheduler: renders at most 2 thumbnails per animation frame so the UI never freezes
type QueueEntry = { key: symbol; run: () => void };
const renderQueue: QueueEntry[] = [];
const queuedKeys = new Set<symbol>();
let flushRafId: number | null = null;
const THUMBS_PER_FRAME = 2;

function flushRenderQueue() {
  flushRafId = null;
  let ran = 0;
  while (ran < THUMBS_PER_FRAME && renderQueue.length > 0) {
    const job = renderQueue.shift()!;
    queuedKeys.delete(job.key);
    try {
      job.run();
    } catch {
      /* ignore individual detached thumbnail failures */
    }
    ran++;
  }
  if (renderQueue.length > 0) {
    flushRafId = requestAnimationFrame(flushRenderQueue);
  }
}

function enqueueThumbnailRender(key: symbol, run: () => void): () => void {
  if (queuedKeys.has(key)) {
    const idx = renderQueue.findIndex((e) => e.key === key);
    if (idx !== -1) renderQueue.splice(idx, 1);
    queuedKeys.delete(key);
  }
  queuedKeys.add(key);
  renderQueue.push({ key, run });
  if (flushRafId === null && typeof requestAnimationFrame === 'function') {
    flushRafId = requestAnimationFrame(flushRenderQueue);
  } else if (typeof requestAnimationFrame !== 'function') {
    flushRenderQueue();
  }
  return () => {
    if (!queuedKeys.has(key)) return;
    queuedKeys.delete(key);
    const idx = renderQueue.findIndex((e) => e.key === key);
    if (idx !== -1) renderQueue.splice(idx, 1);
  };
}

function buildSpecKey(spec: BackgroundBackdropSpec | undefined): string {
  if (!spec) return 'none';
  if (spec.mode === 'solid') return `s:${spec.solidHex ?? 'clear'}`;
  if (spec.mode === 'gradient' && spec.gradient) {
    return `g:${spec.gradient.style}:${spec.gradient.innerHex}:${spec.gradient.outerHex}`;
  }
  if (spec.mode === 'image') {
    const imgTok = getSourceToken(spec.customImage ?? null);
    return `i:${imgTok}`;
  }
  return spec.mode;
}

function buildCssPlaceholderStyle(spec: BackgroundBackdropSpec): React.CSSProperties | undefined {
  if (spec.mode === 'solid' && spec.solidHex) {
    return { backgroundColor: spec.solidHex };
  }
  if (spec.mode === 'gradient' && spec.gradient) {
    return {
      background:
        spec.gradient.style === 'radial'
          ? `radial-gradient(circle at 50% 38%, ${spec.gradient.innerHex}, ${spec.gradient.outerHex})`
          : `linear-gradient(180deg, ${spec.gradient.innerHex}, ${spec.gradient.outerHex})`
    };
  }
  return undefined;
}

/**
 * Renders a crisp preview thumbnail lazily when scrolled into view, capped in backing
 * resolution, scheduled 2-per-frame to prevent main-thread spikes, and LRU-cached.
 */
export const BackgroundStudioThumbnail: React.FC<BackgroundStudioThumbnailProps> = ({
  sourceCanvas,
  originalPhoto = null,
  spec,
  splitRightSpec,
  splitPct,
  targetWidth,
  targetHeight,
  crop,
  extras,
  longSidePx = 128,
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const jobKeyRef = useRef<symbol>(Symbol('thumb'));
  const [measuredSize, setMeasuredSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [isVisible, setIsVisible] = useState<boolean>(
    () => typeof IntersectionObserver === 'undefined'
  );
  const [hasRenderedCanvas, setHasRenderedCanvas] = useState(false);

  const safeRatio =
    targetWidth > 0 && targetHeight > 0 ? targetWidth / targetHeight : 4 / 5;
  const fallbackW =
    safeRatio >= 1
      ? Math.max(24, Math.round(longSidePx))
      : Math.max(24, Math.round(longSidePx * safeRatio));
  const fallbackH =
    safeRatio >= 1
      ? Math.max(24, Math.round(longSidePx / safeRatio))
      : Math.max(24, Math.round(longSidePx));

  // Only measure & render once near the viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        }
      },
      { rootMargin: '120px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      if (nextW > 0 && nextH > 0) {
        setMeasuredSize((prev) =>
          prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH }
        );
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isVisible, safeRatio]);

  // Keep thumbnail backing size sharp yet bounded (<= 1.5x DPR on mobile, <= 2x on desktop, <= 220px side)
  const isMobileVp = typeof window !== 'undefined' && window.innerWidth < 768;
  const dprCap = isMobileVp ? 1.5 : 2;
  const dpr =
    typeof window !== 'undefined'
      ? Math.min(Math.max(window.devicePixelRatio || 1, 1), dprCap)
      : 1;
  const displayW = measuredSize.w > 0 ? measuredSize.w : fallbackW;
  const displayH = measuredSize.h > 0 ? measuredSize.h : fallbackH;
  const maxThumbLong = isMobileVp ? 168 : 220;
  const rawBackingW = Math.max(24, Math.round(displayW * dpr));
  const rawBackingH = Math.max(24, Math.round(displayH * dpr));
  const backingScale =
    Math.max(rawBackingW, rawBackingH) > maxThumbLong
      ? maxThumbLong / Math.max(rawBackingW, rawBackingH)
      : 1;
  const backingW = Math.max(24, Math.round(rawBackingW * backingScale));
  const backingH = Math.max(24, Math.round(rawBackingH * backingScale));

  const cacheKey = useMemo(() => {
    if (!sourceCanvas) return '';
    const cropKey = `${crop.zoom.toFixed(2)},${crop.centerX.toFixed(2)},${crop.centerY.toFixed(2)},${crop.rotation}`;
    const extrasKey = extras
      ? `${extras.photoTransform?.flipX ? 1 : 0}:${extras.photoTransform?.rotateDeg ?? 0}:${extras.photoTransform?.straightenDeg ?? 0}:${extras.softLight?.enabled ? extras.softLight.strength : 0}:${extras.photoAdjust ? `${extras.photoAdjust.brightness},${extras.photoAdjust.contrast},${extras.photoAdjust.warmth}` : ''}`
      : '';
    return [
      getSourceToken(sourceCanvas),
      getSourceToken(originalPhoto),
      buildSpecKey(spec),
      buildSpecKey(splitRightSpec),
      splitPct ?? '',
      targetWidth,
      targetHeight,
      backingW,
      backingH,
      cropKey,
      extrasKey
    ].join('|');
  }, [
    sourceCanvas,
    originalPhoto,
    spec,
    splitRightSpec,
    splitPct,
    targetWidth,
    targetHeight,
    backingW,
    backingH,
    crop,
    extras
  ]);

  useEffect(() => {
    if (!isVisible || !sourceCanvas || !cacheKey) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const cached = readThumbCache(cacheKey);
    if (cached && cached.width === backingW && cached.height === backingH) {
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.putImageData(cached, 0, 0);
        setHasRenderedCanvas(true);
        return;
      }
    }

    const cancel = enqueueThumbnailRender(jobKeyRef.current, () => {
      const targetCanvas = canvasRef.current;
      if (!targetCanvas) return;
      if (targetCanvas.width !== backingW || targetCanvas.height !== backingH) {
        targetCanvas.width = backingW;
        targetCanvas.height = backingH;
      }
      renderThumbnailPreviewCanvas(
        targetCanvas,
        sourceCanvas,
        spec,
        targetWidth,
        targetHeight,
        crop,
        extras,
        splitRightSpec,
        splitPct,
        originalPhoto
      );
      try {
        const ctx = targetCanvas.getContext('2d');
        if (ctx) {
          writeThumbCache(cacheKey, ctx.getImageData(0, 0, backingW, backingH));
        }
      } catch {
        /* ignore tainted canvas readback errors */
      }
      setHasRenderedCanvas(true);
    });

    return cancel;
  }, [
    isVisible,
    sourceCanvas,
    originalPhoto,
    cacheKey,
    spec,
    splitRightSpec,
    splitPct,
    targetWidth,
    targetHeight,
    backingW,
    backingH,
    crop,
    extras
  ]);

  const isTransparent =
    spec.mode === 'solid' && !spec.solidHex && !splitRightSpec;

  const pct = typeof splitPct === 'number' ? clampSplitPercent(splitPct) : null;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden select-none ${
        isTransparent ? 'bg-checkered' : 'bg-slate-100 dark:bg-slate-800'
      } ${className}`}
      style={{
        aspectRatio: `${fallbackW} / ${fallbackH}`,
        ...(!sourceCanvas || !hasRenderedCanvas ? buildCssPlaceholderStyle(spec) : undefined)
      }}
    >
      {sourceCanvas && isVisible ? (
        <canvas
          ref={canvasRef}
          width={backingW}
          height={backingH}
          style={{ width: `${displayW}px`, height: `${displayH}px` }}
          className={`block max-w-full max-h-full transition-opacity duration-150 ${
            hasRenderedCanvas ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : null}

      {pct !== null && splitRightSpec && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.55)]"
          style={{ left: `${pct}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white text-slate-800 border border-slate-300 shadow-sm flex items-center justify-center text-[9px] font-bold">
            ↔
          </div>
        </div>
      )}
    </div>
  );
};

export default BackgroundStudioThumbnail;
