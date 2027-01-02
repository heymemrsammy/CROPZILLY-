import React, { useEffect, useRef, useState } from 'react';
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

/**
 * Renders a razor-sharp preview thumbnail at its exact displayed CSS size × devicePixelRatio
 * from the original photo and current mask, with high-quality smoothing and zero CSS upscaling.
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
  const [measuredSize, setMeasuredSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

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

  useEffect(() => {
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
  }, [safeRatio]);

  const dpr =
    typeof window !== 'undefined'
      ? Math.min(Math.max(window.devicePixelRatio || 1, 1), 3)
      : 1;
  const displayW = measuredSize.w > 0 ? measuredSize.w : fallbackW;
  const displayH = measuredSize.h > 0 ? measuredSize.h : fallbackH;
  const backingW = Math.max(24, Math.round(displayW * dpr));
  const backingH = Math.max(24, Math.round(displayH * dpr));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceCanvas) return;
    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }
    renderThumbnailPreviewCanvas(
      canvas,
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

  const isTransparent =
    spec.mode === 'solid' && !spec.solidHex && !splitRightSpec;

  const pct = typeof splitPct === 'number' ? clampSplitPercent(splitPct) : null;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden select-none ${
        isTransparent ? 'bg-checkered' : 'bg-slate-100 dark:bg-slate-800'
      } ${className}`}
      style={{ aspectRatio: `${fallbackW} / ${fallbackH}` }}
    >
      {sourceCanvas ? (
        <canvas
          ref={canvasRef}
          width={backingW}
          height={backingH}
          style={{ width: `${displayW}px`, height: `${displayH}px` }}
          className="block max-w-full max-h-full"
        />
      ) : (
        <div
          className="w-full h-full"
          style={
            spec.mode === 'solid' && spec.solidHex
              ? { backgroundColor: spec.solidHex }
              : spec.mode === 'gradient' && spec.gradient
              ? {
                  background:
                    spec.gradient.style === 'radial'
                      ? `radial-gradient(circle at 50% 38%, ${spec.gradient.innerHex}, ${spec.gradient.outerHex})`
                      : `linear-gradient(180deg, ${spec.gradient.innerHex}, ${spec.gradient.outerHex})`
                }
              : undefined
          }
        />
      )}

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
