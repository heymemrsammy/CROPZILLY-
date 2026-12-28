import React, { useEffect, useRef } from 'react';
import type { CropTransform } from '../types';
import {
  clampSplitPercent,
  renderThumbnailPreviewCanvas,
  type BackgroundBackdropSpec,
  type PreviewRenderExtras
} from '../utils/backgroundStudio';

interface BackgroundStudioThumbnailProps {
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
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

export const BackgroundStudioThumbnail: React.FC<BackgroundStudioThumbnailProps> = ({
  sourceCanvas,
  spec,
  splitRightSpec,
  splitPct,
  targetWidth,
  targetHeight,
  crop,
  extras,
  longSidePx = 96,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const safeRatio =
    targetWidth > 0 && targetHeight > 0 ? targetWidth / targetHeight : 4 / 5;
  const thumbW =
    safeRatio >= 1
      ? Math.max(24, Math.round(longSidePx))
      : Math.max(24, Math.round(longSidePx * safeRatio));
  const thumbH =
    safeRatio >= 1
      ? Math.max(24, Math.round(longSidePx / safeRatio))
      : Math.max(24, Math.round(longSidePx));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceCanvas) return;
    if (canvas.width !== thumbW || canvas.height !== thumbH) {
      canvas.width = thumbW;
      canvas.height = thumbH;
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
      splitPct
    );
  }, [
    sourceCanvas,
    spec,
    splitRightSpec,
    splitPct,
    targetWidth,
    targetHeight,
    thumbW,
    thumbH,
    crop,
    extras
  ]);

  const isTransparent =
    spec.mode === 'solid' && !spec.solidHex && !splitRightSpec;

  const pct = typeof splitPct === 'number' ? clampSplitPercent(splitPct) : null;

  return (
    <div
      className={`relative overflow-hidden select-none ${
        isTransparent ? 'bg-checkered' : 'bg-slate-100 dark:bg-slate-800'
      } ${className}`}
      style={{ aspectRatio: `${thumbW} / ${thumbH}` }}
    >
      {sourceCanvas ? (
        <canvas
          ref={canvasRef}
          width={thumbW}
          height={thumbH}
          className="w-full h-full block object-contain"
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
