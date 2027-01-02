import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Eye,
  Heart,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Sparkles,
  Square,
  X
} from 'lucide-react';
import type { BgColorType, CropTransform } from '../types';
import { computeCropSourceRect } from '../utils/maskProcessing';
import { getBackgroundColorHex } from '../utils/imageUtils';
import type { PhotoTransformSettings } from '../utils/photoEffects';
import {
  applyTemplateLookToRgba,
  createTemplateLookStateFromPreset,
  DEFAULT_TEMPLATE_LOOK_SLIDERS,
  DEFAULT_TEMPLATE_LOOK_STATE,
  hasActiveTemplateLook,
  loadTemplateFavourites,
  PHOTO_LOOK_PRESETS,
  saveTemplateFavourites,
  toggleTemplateFavouriteList,
  type PhotoLookId,
  type PhotoLookPreset,
  type TemplateLookSliders,
  type TemplateLookState
} from '../utils/templateLooks';
import {
  BACKGROUND_CATEGORY_META,
  BACKGROUND_CATEGORY_ORDER,
  BACKGROUND_COLOR_SWATCHES,
  BACKGROUND_DESIGN_PRESETS,
  DEFAULT_BACKGROUND_SLIDERS,
  computePersonShadowParams,
  createBackgroundStateFromPreset,
  drawCodeBackgroundOnContext,
  getBackgroundPresetById,
  hasActiveTemplateBackground,
  loadBackgroundFavourites,
  saveBackgroundFavourites,
  toggleBackgroundFavouriteList,
  type BackgroundDesignId,
  type BackgroundDesignPreset,
  type TemplateBackgroundState
} from '../utils/templateBackgrounds';
import {
  DEFAULT_TEMPLATE_FRAME_STATE,
  FRAME_COLOR_SWATCHES,
  TEMPLATE_FRAME_PRESETS,
  createFrameStateFromPreset,
  getFramePresetById,
  hasActiveTemplateFrame,
  loadFrameFavourites,
  renderFramedPhotoCanvas,
  saveFrameFavourites,
  toggleFrameFavouriteList,
  type TemplateFrameId,
  type TemplateFramePreset,
  type TemplateFrameState
} from '../utils/templateFrames';
import { HorizontalScrollRow } from './HorizontalScrollRow';

type TemplateTabId = 'looks' | 'backgrounds' | 'frames';

export interface TemplatesModalProps {
  sourceCanvas: HTMLCanvasElement | null;
  bgColor: BgColorType;
  customColor: string;
  crop: CropTransform;
  photoTransform: PhotoTransformSettings;
  targetWidth: number;
  targetHeight: number;
  value: TemplateLookState;
  backgroundValue: TemplateBackgroundState;
  frameValue?: TemplateFrameState;
  isSensitivePreset?: boolean;
  requiredPlainHex?: string | null;
  onApply: (
    nextLook: TemplateLookState,
    nextBg: TemplateBackgroundState,
    nextFrame: TemplateFrameState
  ) => void;
  onReset: () => void;
  onClose: () => void;
}

interface LookThumbnailProps {
  preset: PhotoLookPreset;
  baseImageData: ImageData | null;
  selected: boolean;
  isFavourite: boolean;
  onSelect: () => void;
  onToggleFavourite: (e: React.MouseEvent) => void;
}

const LookThumbnailCard: React.FC<LookThumbnailProps> = ({
  preset,
  baseImageData,
  selected,
  isFavourite,
  onSelect,
  onToggleFavourite
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !baseImageData) return;
    const { width, height, data } = baseImageData;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewState = createTemplateLookStateFromPreset(preset.id, 85);
    const outRgba = applyTemplateLookToRgba(data, width, height, previewState);
    const imgData = new ImageData(new Uint8ClampedArray(outRgba), width, height);
    ctx.putImageData(imgData, 0, 0);
  }, [baseImageData, preset.id]);

  return (
    <div
      className={`group relative rounded-xl border p-1.5 transition-colors bg-white dark:bg-slate-800/80 ${
        selected
          ? 'border-blue-600 ring-2 ring-blue-500/30 bg-blue-50/40 dark:bg-blue-950/30'
          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
      }`}
    >
      <button
        type="button"
        data-testid={`template-look-card-${preset.id}`}
        aria-pressed={selected}
        onClick={onSelect}
        className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
      >
        <div className="relative aspect-[4/5] w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
          {baseImageData ? (
            <canvas
              ref={canvasRef}
              aria-label={`${preset.name} preview`}
              className="w-full h-full object-contain"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-400" />
          )}

          {selected && (
            <span className="absolute bottom-1.5 left-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow">
              <Check className="w-3 h-3" />
            </span>
          )}
        </div>

        <div className="mt-1.5 px-0.5">
          <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight">
            {preset.name}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
            {preset.tagline}
          </div>
        </div>
      </button>

      <button
        type="button"
        data-testid={`template-fav-${preset.id}`}
        aria-label={isFavourite ? `Remove ${preset.name} from favourites` : `Add ${preset.name} to favourites`}
        aria-pressed={isFavourite}
        onClick={onToggleFavourite}
        className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
          isFavourite
            ? 'bg-rose-600 text-white shadow'
            : 'bg-slate-900/60 text-white/90 hover:bg-slate-900/85'
        }`}
      >
        <Heart className={`w-3 h-3 ${isFavourite ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
};

interface FrameThumbnailProps {
  preset: TemplateFramePreset;
  basePhotoCanvas: HTMLCanvasElement | null;
  selected: boolean;
  isFavourite: boolean;
  activeState: TemplateFrameState;
  onSelect: () => void;
  onToggleFavourite: (e: React.MouseEvent) => void;
}

const FrameThumbnailCard: React.FC<FrameThumbnailProps> = ({
  preset,
  basePhotoCanvas,
  selected,
  isFavourite,
  activeState,
  onSelect,
  onToggleFavourite
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !basePhotoCanvas) return;
    const frameState = selected
      ? activeState
      : createFrameStateFromPreset(preset.id, {
          nameText: activeState.nameText,
          dateText: activeState.dateText
        });
    const framed = renderFramedPhotoCanvas(basePhotoCanvas, frameState);
    if (canvas.width !== framed.width || canvas.height !== framed.height) {
      canvas.width = framed.width;
      canvas.height = framed.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, framed.width, framed.height);
    ctx.drawImage(framed, 0, 0);
  }, [preset.id, basePhotoCanvas, selected, activeState]);

  return (
    <div
      className={`group relative rounded-xl border p-1.5 transition-colors bg-white dark:bg-slate-800/80 ${
        selected
          ? 'border-blue-600 ring-2 ring-blue-500/30 bg-blue-50/40 dark:bg-blue-950/30'
          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
      }`}
    >
      <button
        type="button"
        data-testid={`template-frame-card-${preset.id}`}
        aria-pressed={selected}
        onClick={onSelect}
        className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
      >
        <div className="relative aspect-[4/5] w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 flex items-center justify-center p-1.5">
          {basePhotoCanvas ? (
            <canvas
              ref={canvasRef}
              aria-label={`${preset.name} frame preview`}
              className="max-w-full max-h-full object-contain"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-400" />
          )}

          {selected && (
            <span className="absolute bottom-1.5 left-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow">
              <Check className="w-3 h-3" />
            </span>
          )}
        </div>

        <div className="mt-1.5 px-0.5">
          <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight">
            {preset.name}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
            {preset.subtitle}
          </div>
        </div>
      </button>

      <button
        type="button"
        data-testid={`template-frame-fav-${preset.id}`}
        aria-label={isFavourite ? `Remove ${preset.name} from favourites` : `Add ${preset.name} to favourites`}
        aria-pressed={isFavourite}
        onClick={onToggleFavourite}
        className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
          isFavourite
            ? 'bg-rose-600 text-white shadow'
            : 'bg-slate-900/60 text-white/90 hover:bg-slate-900/85'
        }`}
      >
        <Heart className={`w-3 h-3 ${isFavourite ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
};

interface BgThumbnailProps {
  preset: BackgroundDesignPreset;
  cutoutThumbCanvas: HTMLCanvasElement | null;
  selected: boolean;
  isFavourite: boolean;
  activeColor?: string;
  onSelect: () => void;
  onToggleFavourite: (e: React.MouseEvent) => void;
}

const BackgroundThumbnailCard: React.FC<BgThumbnailProps> = ({
  preset,
  cutoutThumbCanvas,
  selected,
  isFavourite,
  activeColor,
  onSelect,
  onToggleFavourite
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = cutoutThumbCanvas ? cutoutThumbCanvas.width : 104;
    const h = cutoutThumbCanvas ? cutoutThumbCanvas.height : 130;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const thumbState = createBackgroundStateFromPreset(preset.id, true);
    if (selected && activeColor) thumbState.sliders.color = activeColor;
    drawCodeBackgroundOnContext(ctx, w, h, thumbState);

    if (cutoutThumbCanvas) {
      ctx.save();
      const sh = computePersonShadowParams(w, h);
      ctx.shadowColor = sh.shadowColor;
      ctx.shadowBlur = sh.shadowBlur;
      ctx.shadowOffsetX = sh.shadowOffsetX;
      ctx.shadowOffsetY = sh.shadowOffsetY;
      ctx.drawImage(cutoutThumbCanvas, 0, 0, w, h);
      ctx.restore();
    }
  }, [preset.id, cutoutThumbCanvas, selected, activeColor]);

  return (
    <div
      className={`group relative rounded-xl border p-1.5 transition-colors bg-white dark:bg-slate-800/80 ${
        selected
          ? 'border-blue-600 ring-2 ring-blue-500/30 bg-blue-50/40 dark:bg-blue-950/30'
          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
      }`}
    >
      <button
        type="button"
        data-testid={`template-bg-card-${preset.id}`}
        aria-pressed={selected}
        onClick={onSelect}
        className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
      >
        <div className="relative aspect-[4/5] w-full rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            aria-label={`${preset.name} background preview`}
            className="w-full h-full object-contain"
          />

          {selected && (
            <span className="absolute bottom-1.5 left-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow">
              <Check className="w-3 h-3" />
            </span>
          )}
        </div>

        <div className="mt-1.5 px-0.5">
          <span className="block text-[11px] font-bold text-slate-900 dark:text-white leading-tight">
            {preset.name}
          </span>
        </div>
      </button>

      <button
        type="button"
        data-testid={`template-bg-fav-${preset.id}`}
        aria-label={isFavourite ? `Remove ${preset.name} from favourites` : `Add ${preset.name} to favourites`}
        aria-pressed={isFavourite}
        onClick={onToggleFavourite}
        className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
          isFavourite
            ? 'bg-rose-600 text-white shadow'
            : 'bg-slate-900/60 text-white/90 hover:bg-slate-900/85'
        }`}
      >
        <Heart className={`w-3 h-3 ${isFavourite ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
};

interface SliderConfig {
  key: keyof TemplateLookSliders;
  label: string;
  min: number;
  max: number;
}

const SLIDER_CONTROLS: SliderConfig[] = [
  { key: 'brightness', label: 'Brightness', min: -50, max: 50 },
  { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  { key: 'warmth', label: 'Warmth', min: -50, max: 50 },
  { key: 'tint', label: 'Tint', min: -50, max: 50 },
  { key: 'highlights', label: 'Highlights', min: -50, max: 50 },
  { key: 'shadows', label: 'Shadows', min: -50, max: 50 },
  { key: 'sharpness', label: 'Sharpness', min: 0, max: 100 }
];

function renderScaledCutoutCanvas(
  sourceCanvas: HTMLCanvasElement,
  crop: CropTransform,
  photoTransform: PhotoTransformSettings,
  targetWidth: number,
  targetHeight: number,
  maxBox: number
): HTMLCanvasElement | null {
  try {
    const safeTargetW = Math.max(1, targetWidth);
    const safeTargetH = Math.max(1, targetHeight);
    const scale = Math.min(maxBox / safeTargetW, maxBox / safeTargetH);
    const w = Math.max(24, Math.round(safeTargetW * scale));
    const h = Math.max(24, Math.round(safeTargetH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const rect = computeCropSourceRect(sourceCanvas.width, sourceCanvas.height, w, h, crop);
    const rotateTotal = (crop.rotation || 0) + (photoTransform.rotateDeg || 0) + (photoTransform.straightenDeg || 0);
    const flipX = Boolean(photoTransform.flipX);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (Math.abs(rotateTotal) > 0.01 || flipX) {
      ctx.translate(w / 2, h / 2);
      if (Math.abs(rotateTotal) > 0.01) ctx.rotate((rotateTotal * Math.PI) / 180);
      if (flipX) ctx.scale(-1, 1);
      ctx.translate(-w / 2, -h / 2);
    }
    ctx.drawImage(sourceCanvas, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, w, h);
    ctx.restore();
    return canvas;
  } catch {
    return null;
  }
}

function renderScaledBaseImageData(
  sourceCanvas: HTMLCanvasElement,
  bgColor: BgColorType,
  customColor: string,
  crop: CropTransform,
  photoTransform: PhotoTransformSettings,
  targetWidth: number,
  targetHeight: number,
  maxBox: number,
  backgroundState?: TemplateBackgroundState | null
): ImageData | null {
  try {
    const safeTargetW = Math.max(1, targetWidth);
    const safeTargetH = Math.max(1, targetHeight);
    const scale = Math.min(maxBox / safeTargetW, maxBox / safeTargetH);
    const w = Math.max(24, Math.round(safeTargetW * scale));
    const h = Math.max(24, Math.round(safeTargetH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const useCodeBg = Boolean(backgroundState && hasActiveTemplateBackground(backgroundState));
    if (useCodeBg && backgroundState) {
      drawCodeBackgroundOnContext(ctx, w, h, backgroundState);
    } else {
      ctx.fillStyle = getBackgroundColorHex(bgColor, customColor) || '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }

    const cutout = renderScaledCutoutCanvas(sourceCanvas, crop, photoTransform, targetWidth, targetHeight, maxBox);
    if (cutout) {
      ctx.save();
      if (useCodeBg && backgroundState?.sliders.shadow) {
        const sh = computePersonShadowParams(w, h);
        ctx.shadowColor = sh.shadowColor;
        ctx.shadowBlur = sh.shadowBlur;
        ctx.shadowOffsetX = sh.shadowOffsetX;
        ctx.shadowOffsetY = sh.shadowOffsetY;
      }
      ctx.drawImage(cutout, 0, 0, w, h);
      ctx.restore();
    }

    return ctx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  sourceCanvas,
  bgColor,
  customColor,
  crop,
  photoTransform,
  targetWidth,
  targetHeight,
  value,
  backgroundValue,
  frameValue,
  isSensitivePreset = false,
  requiredPlainHex = null,
  onApply,
  onReset,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<TemplateTabId>('looks');
  const [draft, setDraft] = useState<TemplateLookState>(() => ({
    templateId: value.templateId,
    strength: value.strength,
    sliders: { ...value.sliders }
  }));
  const [showBefore, setShowBefore] = useState(false);
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [favourites, setFavourites] = useState<PhotoLookId[]>(() => loadTemplateFavourites());

  const [bgDraft, setBgDraft] = useState<TemplateBackgroundState>(() => ({
    backgroundId: backgroundValue.backgroundId,
    sliders: { ...backgroundValue.sliders }
  }));
  const [bgShowBefore, setBgShowBefore] = useState(false);
  const [bgFavouritesOnly, setBgFavouritesOnly] = useState(false);
  const [bgFavourites, setBgFavourites] = useState<BackgroundDesignId[]>(() => loadBackgroundFavourites());

  const [frameDraft, setFrameDraft] = useState<TemplateFrameState>(() => ({
    ...(frameValue ?? DEFAULT_TEMPLATE_FRAME_STATE)
  }));
  const [frameShowBefore, setFrameShowBefore] = useState(false);
  const [frameFavouritesOnly, setFrameFavouritesOnly] = useState(false);
  const [frameFavourites, setFrameFavourites] = useState<string[]>(() => loadFrameFavourites());

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const framePreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const thumbCutoutCanvas = useMemo(
    () => (sourceCanvas ? renderScaledCutoutCanvas(sourceCanvas, crop, photoTransform, targetWidth, targetHeight, 110) : null),
    [sourceCanvas, crop, photoTransform, targetWidth, targetHeight]
  );

  const stageCutoutCanvas = useMemo(
    () => (sourceCanvas ? renderScaledCutoutCanvas(sourceCanvas, crop, photoTransform, targetWidth, targetHeight, 280) : null),
    [sourceCanvas, crop, photoTransform, targetWidth, targetHeight]
  );

  const thumbBaseData = useMemo(
    () =>
      sourceCanvas
        ? renderScaledBaseImageData(
            sourceCanvas,
            bgColor,
            customColor,
            crop,
            photoTransform,
            targetWidth,
            targetHeight,
            110,
            hasActiveTemplateBackground(bgDraft) ? bgDraft : null
          )
        : null,
    [sourceCanvas, bgColor, customColor, crop, photoTransform, targetWidth, targetHeight, bgDraft]
  );

  const stageBaseData = useMemo(
    () =>
      sourceCanvas
        ? renderScaledBaseImageData(
            sourceCanvas,
            bgColor,
            customColor,
            crop,
            photoTransform,
            targetWidth,
            targetHeight,
            280,
            hasActiveTemplateBackground(bgDraft) ? bgDraft : null
          )
        : null,
    [sourceCanvas, bgColor, customColor, crop, photoTransform, targetWidth, targetHeight, bgDraft]
  );

  useEffect(() => {
    if (activeTab !== 'looks') return;
    const canvas = previewCanvasRef.current;
    if (!canvas || !stageBaseData) return;
    const { width, height, data } = stageBaseData;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rgba = showBefore ? data : applyTemplateLookToRgba(data, width, height, draft);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  }, [activeTab, stageBaseData, draft, showBefore]);

  useEffect(() => {
    if (activeTab !== 'backgrounds' || isSensitivePreset) return;
    const canvas = bgPreviewCanvasRef.current;
    if (!canvas) return;
    const w = stageCutoutCanvas ? stageCutoutCanvas.width : 224;
    const h = stageCutoutCanvas ? stageCutoutCanvas.height : 280;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!bgShowBefore && hasActiveTemplateBackground(bgDraft)) {
      drawCodeBackgroundOnContext(ctx, w, h, bgDraft);
    } else {
      ctx.fillStyle = getBackgroundColorHex(bgColor, customColor) || '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }

    if (stageCutoutCanvas) {
      ctx.save();
      if (!bgShowBefore && hasActiveTemplateBackground(bgDraft) && bgDraft.sliders.shadow) {
        const sh = computePersonShadowParams(w, h);
        ctx.shadowColor = sh.shadowColor;
        ctx.shadowBlur = sh.shadowBlur;
        ctx.shadowOffsetX = sh.shadowOffsetX;
        ctx.shadowOffsetY = sh.shadowOffsetY;
      }
      ctx.drawImage(stageCutoutCanvas, 0, 0, w, h);
      ctx.restore();
    }

    if (!bgShowBefore && hasActiveTemplateLook(draft)) {
      try {
        const imgData = ctx.getImageData(0, 0, w, h);
        const looked = applyTemplateLookToRgba(imgData.data, w, h, draft);
        imgData.data.set(looked);
        ctx.putImageData(imgData, 0, 0);
      } catch {
        /* keep preview buffer intact */
      }
    }
  }, [activeTab, isSensitivePreset, stageCutoutCanvas, bgColor, customColor, bgDraft, bgShowBefore, draft]);

  const thumbFrameBaseCanvas = useMemo(() => {
    if (!thumbBaseData) return null;
    const c = document.createElement('canvas');
    c.width = thumbBaseData.width;
    c.height = thumbBaseData.height;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const rgba = hasActiveTemplateLook(draft)
      ? applyTemplateLookToRgba(thumbBaseData.data, thumbBaseData.width, thumbBaseData.height, draft)
      : thumbBaseData.data;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), thumbBaseData.width, thumbBaseData.height), 0, 0);
    return c;
  }, [thumbBaseData, draft]);

  const stageFrameBaseCanvas = useMemo(() => {
    if (!stageBaseData) return null;
    const c = document.createElement('canvas');
    c.width = stageBaseData.width;
    c.height = stageBaseData.height;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const rgba = hasActiveTemplateLook(draft)
      ? applyTemplateLookToRgba(stageBaseData.data, stageBaseData.width, stageBaseData.height, draft)
      : stageBaseData.data;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), stageBaseData.width, stageBaseData.height), 0, 0);
    return c;
  }, [stageBaseData, draft]);

  useEffect(() => {
    if (activeTab !== 'frames' || isSensitivePreset) return;
    const canvas = framePreviewCanvasRef.current;
    if (!canvas || !stageFrameBaseCanvas) return;
    const rendered =
      !frameShowBefore && hasActiveTemplateFrame(frameDraft)
        ? renderFramedPhotoCanvas(stageFrameBaseCanvas, frameDraft)
        : stageFrameBaseCanvas;
    if (canvas.width !== rendered.width || canvas.height !== rendered.height) {
      canvas.width = rendered.width;
      canvas.height = rendered.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, rendered.width, rendered.height);
    ctx.drawImage(rendered, 0, 0);
  }, [activeTab, isSensitivePreset, stageFrameBaseCanvas, frameDraft, frameShowBefore]);

  const visiblePresets = useMemo(
    () => (favouritesOnly ? PHOTO_LOOK_PRESETS.filter((p) => favourites.includes(p.id)) : PHOTO_LOOK_PRESETS),
    [favouritesOnly, favourites]
  );

  const visibleFrames = useMemo(
    () =>
      frameFavouritesOnly
        ? TEMPLATE_FRAME_PRESETS.filter((p) => frameFavourites.includes(p.id))
        : TEMPLATE_FRAME_PRESETS,
    [frameFavouritesOnly, frameFavourites]
  );

  const visibleBgByCategory = useMemo(
    () =>
      BACKGROUND_CATEGORY_ORDER.map((category) => ({
        category,
        label: BACKGROUND_CATEGORY_META[category].label,
        items: BACKGROUND_DESIGN_PRESETS.filter(
          (p) => p.category === category && (!bgFavouritesOnly || bgFavourites.includes(p.id))
        )
      })).filter((g) => g.items.length > 0),
    [bgFavouritesOnly, bgFavourites]
  );

  const selectedBgPreset = bgDraft.backgroundId ? getBackgroundPresetById(bgDraft.backgroundId) : null;
  const selectedFramePreset =
    frameDraft.presetId !== 'none' ? getFramePresetById(frameDraft.presetId) ?? null : null;

  const handleSelectLook = (id: PhotoLookId) => {
    setDraft(createTemplateLookStateFromPreset(id, draft.strength > 0 ? draft.strength : 80));
    setShowBefore(false);
  };

  const handleToggleFav = (e: React.MouseEvent, id: PhotoLookId) => {
    e.stopPropagation();
    const next = toggleTemplateFavouriteList(favourites, id);
    setFavourites(next);
    saveTemplateFavourites(next);
  };

  const handleSelectBg = (id: BackgroundDesignId) => {
    setBgDraft(createBackgroundStateFromPreset(id, bgDraft.sliders.shadow));
    setBgShowBefore(false);
  };

  const handleToggleBgFav = (e: React.MouseEvent, id: BackgroundDesignId) => {
    e.stopPropagation();
    const next = toggleBackgroundFavouriteList(bgFavourites, id);
    setBgFavourites(next);
    saveBackgroundFavourites(next);
  };

  const handleSelectFrame = (id: TemplateFrameId) => {
    setFrameDraft(
      createFrameStateFromPreset(id, {
        nameText: frameDraft.nameText,
        dateText: frameDraft.dateText
      })
    );
    setFrameShowBefore(false);
  };

  const handleToggleFrameFav = (e: React.MouseEvent, id: TemplateFrameId) => {
    e.stopPropagation();
    const next = toggleFrameFavouriteList(frameFavourites, id);
    setFrameFavourites(next);
    saveFrameFavourites(next);
  };

  const handleRemoveFrame = () => {
    setFrameDraft((prev) => ({ ...prev, presetId: 'none' }));
    setFrameShowBefore(false);
  };

  const handleResetSelectedBg = () => {
    if (!bgDraft.backgroundId) return;
    setBgDraft(createBackgroundStateFromPreset(bgDraft.backgroundId, true));
    setBgShowBefore(false);
  };

  const handleClearBg = () => {
    setBgDraft({ backgroundId: null, sliders: { ...DEFAULT_BACKGROUND_SLIDERS } });
    setBgShowBefore(false);
  };

  const handleResetAll = () => {
    setDraft({ templateId: null, strength: DEFAULT_TEMPLATE_LOOK_STATE.strength, sliders: { ...DEFAULT_TEMPLATE_LOOK_SLIDERS } });
    setBgDraft({ backgroundId: null, sliders: { ...DEFAULT_BACKGROUND_SLIDERS } });
    setFrameDraft({ ...DEFAULT_TEMPLATE_FRAME_STATE });
    setShowBefore(false);
    setBgShowBefore(false);
    setFrameShowBefore(false);
    onReset();
  };

  const isLookDirty = hasActiveTemplateLook(draft);
  const isBgDirty = hasActiveTemplateBackground(bgDraft);
  const isFrameDirty = hasActiveTemplateFrame(frameDraft);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Templates"
      data-testid="templates-modal"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-2 sm:p-4 overflow-hidden"
    >
      <div className="w-full max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                Studio Templates
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Drawn on-device in code — faces, clothes, and masks are never changed
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close templates"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Category Tabs — fits cleanly on 390px mobile */}
        <div className="px-2.5 sm:px-4 pt-2.5 pb-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 sm:gap-2 shrink-0 bg-slate-50/70 dark:bg-slate-900/50">
          <button
            type="button"
            data-testid="templates-tab-looks"
            onClick={() => setActiveTab('looks')}
            className={`flex-1 sm:flex-initial justify-center px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'looks'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span>Looks</span>
            <span className="text-[10px] opacity-80">10</span>
          </button>

          <button
            type="button"
            data-testid="templates-tab-backgrounds"
            onClick={() => setActiveTab('backgrounds')}
            className={`flex-1 sm:flex-initial justify-center px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'backgrounds'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span>Backgrounds</span>
            <span className="text-[10px] opacity-80">20</span>
          </button>

          <button
            type="button"
            data-testid="templates-tab-frames"
            onClick={() => setActiveTab('frames')}
            className={`flex-1 sm:flex-initial justify-center px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'frames'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <Square className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span>Frames</span>
            <span className="text-[10px] opacity-80">10</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-3 sm:p-4">
          {activeTab === 'looks' ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-w-0">
              <div className="md:col-span-7 min-w-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">10 Photo Looks</span>
                  <button
                    type="button"
                    data-testid="templates-favourites-filter"
                    onClick={() => setFavouritesOnly((f) => !f)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                      favouritesOnly
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Heart className={`w-3 h-3 ${favouritesOnly ? 'fill-current' : ''}`} />
                    Favourites ({favourites.length})
                  </button>
                </div>

                {visiblePresets.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No favourite looks saved yet. Tap the heart icon on any look to save it here.
                  </div>
                ) : (
                  <HorizontalScrollRow
                    testId="templates-looks-row"
                    ariaLabel="Photo looks templates"
                    scrollStepPx={280}
                  >
                    {visiblePresets.map((preset) => (
                      <div key={preset.id} className="w-[126px] sm:w-[138px] shrink-0">
                        <LookThumbnailCard
                          preset={preset}
                          baseImageData={thumbBaseData}
                          selected={draft.templateId === preset.id}
                          isFavourite={favourites.includes(preset.id)}
                          onSelect={() => handleSelectLook(preset.id)}
                          onToggleFavourite={(e) => handleToggleFav(e, preset.id)}
                        />
                      </div>
                    ))}
                  </HorizontalScrollRow>
                )}
              </div>

              <div className="md:col-span-5 space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {draft.templateId ? PHOTO_LOOK_PRESETS.find((p) => p.id === draft.templateId)?.name ?? 'Custom Look' : 'No look selected'}
                  </span>
                  <button
                    type="button"
                    data-testid="templates-before-after"
                    onClick={() => setShowBefore((b) => !b)}
                    disabled={!isLookDirty}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 transition-colors ${
                      showBefore
                        ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    {showBefore ? 'Before' : 'Before / After'}
                  </button>
                </div>

                <div className="w-full h-44 sm:h-52 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden p-2 relative">
                  {stageBaseData ? (
                    <canvas ref={previewCanvasRef} aria-label="Live template look preview" className="max-w-full max-h-full object-contain rounded shadow-xs" />
                  ) : (
                    <span className="text-xs text-slate-400">Preview unavailable</span>
                  )}
                  {showBefore && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-bold uppercase tracking-wide">
                      Before
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <label htmlFor="template-strength-input" className="font-bold text-slate-700 dark:text-slate-200">Strength</label>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">{draft.strength}%</span>
                  </div>
                  <input
                    id="template-strength-input"
                    type="range"
                    data-testid="template-strength-slider"
                    min={0}
                    max={100}
                    step={1}
                    value={draft.strength}
                    onChange={(e) => setDraft((prev) => ({ ...prev, strength: Number(e.target.value) }))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                  {SLIDER_CONTROLS.map((cfg) => (
                    <div key={cfg.key}>
                      <div className="flex justify-between text-[10px] mb-0.5">
                        <label htmlFor={`template-slider-${cfg.key}`} className="font-medium text-slate-600 dark:text-slate-300">{cfg.label}</label>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {draft.sliders[cfg.key] > 0 && cfg.min < 0 ? `+${draft.sliders[cfg.key]}` : draft.sliders[cfg.key]}
                        </span>
                      </div>
                      <input
                        id={`template-slider-${cfg.key}`}
                        type="range"
                        data-testid={`template-slider-${cfg.key}`}
                        min={cfg.min}
                        max={cfg.max}
                        step={1}
                        value={draft.sliders[cfg.key]}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setDraft((prev) => ({ ...prev, sliders: { ...prev.sliders, [cfg.key]: val } }));
                        }}
                        className="studio-slider w-full"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : activeTab === 'backgrounds' ? (
            isSensitivePreset ? (
              <div data-testid="templates-bg-sensitive-notice" className="py-10 px-4 max-w-md mx-auto text-center space-y-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edited photos may be rejected</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Decorative backgrounds are hidden for visa, passport, and test presets. Only the required plain colour is allowed.
                </p>
                {requiredPlainHex && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600" style={{ backgroundColor: requiredPlainHex }} />
                    Required colour: <span className="font-mono">{requiredPlainHex}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-w-0">
                <div className="md:col-span-7 min-w-0 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">20 Code-Drawn Backgrounds</span>
                    <button
                      type="button"
                      data-testid="templates-bg-favourites-filter"
                      onClick={() => setBgFavouritesOnly((f) => !f)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                        bgFavouritesOnly
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Heart className={`w-3 h-3 ${bgFavouritesOnly ? 'fill-current' : ''}`} />
                      Favourites ({bgFavourites.length})
                    </button>
                  </div>

                  {visibleBgByCategory.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      No favourite backgrounds saved yet. Tap the heart icon on any background to save it here.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {visibleBgByCategory.map((group) => (
                        <div key={group.category} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                              {group.label}
                            </h3>
                            <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                              {group.items.length}
                            </span>
                          </div>
                          <HorizontalScrollRow
                            testId={`templates-bg-row-${group.category}`}
                            ariaLabel={`${group.label} backgrounds`}
                            scrollStepPx={260}
                          >
                            {group.items.map((preset) => (
                              <div key={preset.id} className="w-[120px] sm:w-[132px] shrink-0">
                                <BackgroundThumbnailCard
                                  preset={preset}
                                  cutoutThumbCanvas={thumbCutoutCanvas}
                                  selected={bgDraft.backgroundId === preset.id}
                                  isFavourite={bgFavourites.includes(preset.id)}
                                  activeColor={bgDraft.backgroundId === preset.id ? bgDraft.sliders.color : undefined}
                                  onSelect={() => handleSelectBg(preset.id)}
                                  onToggleFavourite={(e) => handleToggleBgFav(e, preset.id)}
                                />
                              </div>
                            ))}
                          </HorizontalScrollRow>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="md:col-span-5 space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3 md:sticky md:top-0 self-start">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {selectedBgPreset ? selectedBgPreset.name : 'Original backdrop'}
                    </span>
                    <button
                      type="button"
                      data-testid="templates-bg-before-after"
                      onClick={() => setBgShowBefore((b) => !b)}
                      disabled={!isBgDirty}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 transition-colors shrink-0 ${
                        bgShowBefore
                          ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                      {bgShowBefore ? 'Before' : 'Before / After'}
                    </button>
                  </div>

                  <div className="w-full h-48 sm:h-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden p-2 relative">
                    <canvas ref={bgPreviewCanvasRef} aria-label="Live background design preview" className="max-w-full max-h-full object-contain rounded shadow-xs" />
                    {bgShowBefore && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-bold uppercase tracking-wide">
                        Before
                      </span>
                    )}
                  </div>

                  {!selectedBgPreset ? (
                    <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                      Select any background on the left to customize colour, blur, brightness, pattern size, and shadow.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Background Controls</span>
                        <button
                          type="button"
                          data-testid="templates-bg-reset-controls"
                          onClick={handleResetSelectedBg}
                          className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="template-bg-color-input" className="text-[11px] font-medium text-slate-700 dark:text-slate-200">Colour</label>
                          <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">{bgDraft.sliders.color}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            id="template-bg-color-input"
                            type="color"
                            data-testid="template-bg-color-picker"
                            value={bgDraft.sliders.color}
                            onChange={(e) => {
                              const nextColor = e.target.value.toUpperCase();
                              setBgDraft((prev) => ({ ...prev, sliders: { ...prev.sliders, color: nextColor } }));
                              setBgShowBefore(false);
                            }}
                            className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer bg-transparent shrink-0"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {BACKGROUND_COLOR_SWATCHES.map((hex) => {
                              const isActive = bgDraft.sliders.color.toUpperCase() === hex.toUpperCase();
                              return (
                                <button
                                  key={hex}
                                  type="button"
                                  aria-label={`Set background colour ${hex}`}
                                  onClick={() => {
                                    setBgDraft((prev) => ({ ...prev, sliders: { ...prev.sliders, color: hex } }));
                                    setBgShowBefore(false);
                                  }}
                                  className={`w-5 h-5 rounded-full border transition-transform ${
                                    isActive ? 'border-blue-600 ring-2 ring-blue-500/40 scale-110' : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: hex }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <label htmlFor="template-bg-blur-input" className="font-medium text-slate-700 dark:text-slate-200">Blur</label>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{bgDraft.sliders.blur}</span>
                        </div>
                        <input
                          id="template-bg-blur-input"
                          type="range"
                          data-testid="template-bg-blur-slider"
                          min={0}
                          max={24}
                          step={1}
                          value={bgDraft.sliders.blur}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setBgDraft((prev) => ({ ...prev, sliders: { ...prev.sliders, blur: val } }));
                            setBgShowBefore(false);
                          }}
                          className="studio-slider w-full"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <label htmlFor="template-bg-brightness-input" className="font-medium text-slate-700 dark:text-slate-200">Brightness</label>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {bgDraft.sliders.brightness > 0 ? `+${bgDraft.sliders.brightness}` : bgDraft.sliders.brightness}
                          </span>
                        </div>
                        <input
                          id="template-bg-brightness-input"
                          type="range"
                          data-testid="template-bg-brightness-slider"
                          min={-50}
                          max={50}
                          step={1}
                          value={bgDraft.sliders.brightness}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setBgDraft((prev) => ({ ...prev, sliders: { ...prev.sliders, brightness: val } }));
                            setBgShowBefore(false);
                          }}
                          className="studio-slider w-full"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <label htmlFor="template-bg-pattern-input" className="font-medium text-slate-700 dark:text-slate-200">Pattern Size</label>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{bgDraft.sliders.patternSize}</span>
                        </div>
                        <input
                          id="template-bg-pattern-input"
                          type="range"
                          data-testid="template-bg-pattern-slider"
                          min={10}
                          max={100}
                          step={1}
                          disabled={!selectedBgPreset.supportsPatternSize}
                          value={bgDraft.sliders.patternSize}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setBgDraft((prev) => ({ ...prev, sliders: { ...prev.sliders, patternSize: val } }));
                            setBgShowBefore(false);
                          }}
                          className="studio-slider w-full disabled:opacity-40"
                        />
                        {!selectedBgPreset.supportsPatternSize && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Available on Pattern, Texture, and Gold on Black backgrounds.
                          </p>
                        )}
                      </div>

                      <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          data-testid="template-bg-shadow-toggle"
                          checked={bgDraft.sliders.shadow}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setBgDraft((prev) => ({ ...prev, sliders: { ...prev.sliders, shadow: checked } }));
                            setBgShowBefore(false);
                          }}
                          className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                          Soft shadow behind person
                        </span>
                      </label>

                      <button
                        type="button"
                        data-testid="templates-clear-bg-btn"
                        onClick={handleClearBg}
                        className="w-full py-1.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        Use Original Step-2 Backdrop
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          ) : isSensitivePreset ? (
            <div data-testid="templates-frames-sensitive-notice" className="py-10 px-4 max-w-md mx-auto text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edited photos may be rejected</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Frames are hidden on visa, passport, and test presets so official photos stay compliant.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-w-0">
              <div className="md:col-span-7 min-w-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">10 Portrait Frames</span>
                  <button
                    type="button"
                    data-testid="templates-frames-favourites-filter"
                    onClick={() => setFrameFavouritesOnly((f) => !f)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                      frameFavouritesOnly
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Heart className={`w-3 h-3 ${frameFavouritesOnly ? 'fill-current' : ''}`} />
                    Favourites ({frameFavourites.length})
                  </button>
                </div>

                {visibleFrames.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No favourite frames saved yet. Tap the heart icon on any frame to save it here.
                  </div>
                ) : (
                  <HorizontalScrollRow
                    testId="templates-frames-row"
                    ariaLabel="Portrait frame templates"
                    scrollStepPx={280}
                  >
                    {visibleFrames.map((preset) => (
                      <div key={preset.id} className="w-[126px] sm:w-[138px] shrink-0">
                        <FrameThumbnailCard
                          preset={preset}
                          basePhotoCanvas={thumbFrameBaseCanvas}
                          selected={frameDraft.presetId === preset.id}
                          isFavourite={frameFavourites.includes(preset.id)}
                          activeState={frameDraft}
                          onSelect={() => handleSelectFrame(preset.id)}
                          onToggleFavourite={(e) => handleToggleFrameFav(e, preset.id)}
                        />
                      </div>
                    ))}
                  </HorizontalScrollRow>
                )}
              </div>

              <div className="md:col-span-5 space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3 md:sticky md:top-0 self-start">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {selectedFramePreset ? selectedFramePreset.name : 'No frame selected'}
                  </span>
                  <button
                    type="button"
                    data-testid="templates-frame-before-after"
                    onClick={() => setFrameShowBefore((b) => !b)}
                    disabled={!isFrameDirty}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 transition-colors shrink-0 ${
                      frameShowBefore
                        ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    {frameShowBefore ? 'Before' : 'Before / After'}
                  </button>
                </div>

                <div className="w-full h-48 sm:h-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden p-2.5 relative">
                  {stageFrameBaseCanvas ? (
                    <canvas
                      ref={framePreviewCanvasRef}
                      aria-label="Live frame preview"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">Preview unavailable</span>
                  )}
                  {frameShowBefore && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-bold uppercase tracking-wide">
                      Before
                    </span>
                  )}
                </div>

                {!selectedFramePreset ? (
                  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                    Tap any frame on the left to adjust width, colour, or optional caption text.
                  </div>
                ) : (
                  <div className="space-y-3 pt-1 border-t border-slate-200 dark:border-slate-800">
                    {selectedFramePreset.unofficial && (
                      <p className="text-[10px] font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5 leading-snug">
                        Decorative mockup only — clearly marked &ldquo;UNOFFICIAL&rdquo; and not valid for official ID use.
                      </p>
                    )}

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <label htmlFor="template-frame-width-input" className="font-medium text-slate-700 dark:text-slate-200">
                          Frame Width
                        </label>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {frameDraft.width}
                        </span>
                      </div>
                      <input
                        id="template-frame-width-input"
                        type="range"
                        data-testid="template-frame-width-slider"
                        min={2}
                        max={30}
                        step={1}
                        value={frameDraft.width}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setFrameDraft((prev) => ({ ...prev, width: val }));
                          setFrameShowBefore(false);
                        }}
                        className="studio-slider w-full"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="template-frame-color-input" className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                          Frame Colour
                        </label>
                        <span className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                          {frameDraft.color}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          id="template-frame-color-input"
                          type="color"
                          data-testid="template-frame-color-picker"
                          value={frameDraft.color}
                          onChange={(e) => {
                            const nextColor = e.target.value.toUpperCase();
                            setFrameDraft((prev) => ({ ...prev, color: nextColor }));
                            setFrameShowBefore(false);
                          }}
                          className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer bg-transparent shrink-0"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {FRAME_COLOR_SWATCHES.map((hex) => {
                            const isActive = frameDraft.color.toUpperCase() === hex.toUpperCase();
                            return (
                              <button
                                key={hex}
                                type="button"
                                aria-label={`Set frame colour ${hex}`}
                                onClick={() => {
                                  setFrameDraft((prev) => ({ ...prev, color: hex }));
                                  setFrameShowBefore(false);
                                }}
                                className={`w-5 h-5 rounded-full border transition-transform ${
                                  isActive ? 'border-blue-600 ring-2 ring-blue-500/40 scale-110' : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {selectedFramePreset.supportsText && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="template-frame-name-input" className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-0.5">
                            Name (optional)
                          </label>
                          <input
                            id="template-frame-name-input"
                            type="text"
                            data-testid="template-frame-name-input"
                            maxLength={42}
                            placeholder="Your Name"
                            value={frameDraft.nameText}
                            onChange={(e) => {
                              setFrameDraft((prev) => ({ ...prev, nameText: e.target.value }));
                              setFrameShowBefore(false);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label htmlFor="template-frame-date-input" className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-0.5">
                            Date / Note (optional)
                          </label>
                          <input
                            id="template-frame-date-input"
                            type="text"
                            data-testid="template-frame-date-input"
                            maxLength={32}
                            placeholder={selectedFramePreset.unofficial ? 'Not valid for ID' : '2026-12-28'}
                            value={frameDraft.dateText}
                            onChange={(e) => {
                              setFrameDraft((prev) => ({ ...prev, dateText: e.target.value }));
                              setFrameShowBefore(false);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      data-testid="templates-remove-frame-btn"
                      onClick={handleRemoveFrame}
                      className="w-full py-2 px-3 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-[11px] font-semibold text-red-700 dark:text-red-300 transition-colors"
                    >
                      Remove frame
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            data-testid="templates-reset-btn"
            onClick={handleResetAll}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset All
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="templates-apply-btn"
              onClick={() => { onApply(draft, bgDraft, frameDraft); onClose(); }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
