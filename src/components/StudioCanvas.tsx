import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Columns2,
  MoveHorizontal,
  Download,
  Eye,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RefreshCw,
  Scan,
  Sparkles,
  Upload,
  X
} from 'lucide-react';
import type {
  BgColorType,
  BodyEdgeSettings,
  ComparisonOverlayMode,
  CropTransform,
  CutoutData,
  HairBrushSettings,
  HairSettings,
  MaskViewMode,
  StudioProgress,
  StudioStepId,
  StudioToolMode
} from '../types';
import { applyManualHairBrushDab, computeCropSourceRect } from '../utils/maskProcessing';
import { getBackgroundColorHex } from '../utils/imageUtils';
import {
  applyPhotoAdjustmentsToRgba,
  hasActiveAdjustments,
  type BorderSettings,
  type NameDateStripSettings,
  type PhotoAdjustSettings,
  type PhotoQualityReport,
  type PhotoTransformSettings
} from '../utils/photoEffects';
import {
  applySoftLightFixToRgba,
  type FaceMetrics,
  type SoftLightSettings
} from '../utils/faceAnalysis';
import {
  paintBackdropOnContext,
  type BackgroundFillMode,
  type StudioGradientConfig
} from '../utils/backgroundStudio';
import {
  applyTemplateLookToRgba,
  hasActiveTemplateLook,
  type TemplateLookState
} from '../utils/templateLooks';
import {
  computePersonShadowParams,
  drawCodeBackgroundOnContext,
  hasActiveTemplateBackground,
  type TemplateBackgroundState
} from '../utils/templateBackgrounds';
import {
  computeFrameLayoutMetrics,
  hasActiveTemplateFrame,
  renderFramedPhotoCanvas,
  type TemplateFrameState
} from '../utils/templateFrames';
import {
  TOUCH_ZOOM_MAX,
  TOUCH_ZOOM_MIN,
  clampViewPan,
  clampViewZoom,
  computePinchTransform,
  computeZoomAroundPoint,
  getTouchDistance,
  getTouchMidpoint,
  isDoubleTap,
  type ViewPoint
} from '../utils/touchZoom';
import type { CountryGuideLines } from '../utils/countryPages';
import {
  HD_LIMIT_MESSAGE,
  computeFittedPreviewBox,
  formatEngineBadgeState,
  isQuotaOrRateLimitError,
  sanitizeUserDisplayText
} from '../utils/processingUi';
import {
  DEFAULT_PEN_SETTINGS,
  createPenStrokeId,
  renderPenStrokeOnContext,
  type PenSettings,
  type PenStroke
} from '../utils/penLayer';
import { formatDurationMs } from '../utils/mobilePerf';
import { computeProcessingFrameBox, getShortWaitingWord } from '../utils/waitingUi';
import { STUDIO_STEP_ITEMS } from './StudioStepBar';
import { UiErrorBoundary } from './UiErrorBoundary';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const ProgressMeter = lazy(() => import('./ProgressMeter'));
const WaitingMessageStrip = lazy(() => import('./WaitingMessageStrip'));
const ZillyHelperBot = lazyWithRetry(() => import('./ZillyHelperBot'), 'ZillyHelperBot');

interface StudioCanvasProps {
  originalImage: HTMLImageElement | null;
  cutoutData: CutoutData | null;
  refinedCutoutCanvas: HTMLCanvasElement | null;
  rawAiCutoutCanvas: HTMLCanvasElement | null;
  activeBaseAlpha: Uint8Array | null;
  manualDeltaRef: React.MutableRefObject<Int16Array | null>;
  bgColor: BgColorType;
  customColor: string;
  backgroundFillMode?: BackgroundFillMode;
  studioGradient?: StudioGradientConfig;
  customBgImage?: HTMLImageElement | null;
  eyedropperActive?: boolean;
  onEyedropperSample?: (hex: string) => void;
  targetWidth: number;
  targetHeight: number;
  isOriginalPreset: boolean;
  crop: CropTransform;
  onCropChange: (next: CropTransform) => void;
  toolMode: StudioToolMode;
  hairBrushSettings: HairBrushSettings;
  onBrushStrokeCommit: () => void;
  showGuides: boolean;
  showCheckerboard: boolean;
  maskView: MaskViewMode;
  onMaskViewChange: (mode: MaskViewMode) => void;
  hasMaxQuality: boolean;
  isRunningMaxQuality: boolean;
  onRunMaxQuality: () => void;
  comparisonMode: ComparisonOverlayMode;
  onToggleComparison: () => void;
  isProcessing: boolean;
  progress: StudioProgress | null;
  cloudError: string | null;
  onRetryCloud: () => void;
  onCancelProcessing?: () => void;
  onRequestUpload: () => void;
  onDownloadRawMask: () => void;
  photoAdjust: PhotoAdjustSettings;
  photoTransform: PhotoTransformSettings;
  border: BorderSettings;
  nameDateStrip: NameDateStripSettings;
  qualityReport: PhotoQualityReport | null;
  fullscreenTargetRef?: React.RefObject<HTMLDivElement | null>;
  countryGuide?: CountryGuideLines | null;
  disableCropDrag?: boolean;
  softLight?: SoftLightSettings;
  softLightBeforeAfter?: boolean;
  faceMetrics?: FaceMetrics | null;
  photoReportScore?: number | null;
  photoReportHasFail?: boolean;
  onOpenPhotoReport?: () => void;
  templateLook?: TemplateLookState;
  templateBackgroundState?: TemplateBackgroundState;
  templateFrameState?: TemplateFrameState;
  templateBeforeAfter?: boolean;
  activeStep?: StudioStepId;
  onStepChange?: (step: StudioStepId) => void;
  penLayerCanvas?: HTMLCanvasElement | null;
  penSettings?: PenSettings;
  onPenStrokeCommit?: (stroke: PenStroke) => void;
  splitCompareActive?: boolean;
  onToggleSplitCompare?: () => void;
  viewZoomOverride?: number;
  onViewZoomChange?: (zoom: number) => void;
  hideMobileStepNav?: boolean;
  compactEditingChrome?: boolean;
  floatingToolBarOpen?: boolean;
  hdLimitReached?: boolean;
  hdLimitNoticeVisible?: boolean;
  onDismissHdLimitNotice?: () => void;
  showBetterHairBtn?: boolean;
  onRunBetterHair?: () => void;
  selectedPreset?: string;
  activeCountryPath?: string | null;
  hairSettings?: HairSettings | null;
  bodySettings?: BodyEdgeSettings | null;
  onResetToAiResult?: () => void;
}

const HAIR_PARTICLES: { left: string; top: string; size: string; delay: string }[] = [
  { left: '24%', top: '18%', size: 'w-2 h-2', delay: '0s' },
  { left: '34%', top: '11%', size: 'w-1.5 h-1.5', delay: '0.35s' },
  { left: '49%', top: '9%', size: 'w-2 h-2', delay: '0.7s' },
  { left: '64%', top: '12%', size: 'w-1.5 h-1.5', delay: '0.2s' },
  { left: '75%', top: '19%', size: 'w-2 h-2', delay: '0.95s' },
  { left: '22%', top: '31%', size: 'w-1.5 h-1.5', delay: '0.55s' },
  { left: '77%', top: '32%', size: 'w-1.5 h-1.5', delay: '1.1s' },
  { left: '57%', top: '15%', size: 'w-1 h-1', delay: '0.45s' }
];

const ZOOM_MIN = TOUCH_ZOOM_MIN;
const ZOOM_MAX = TOUCH_ZOOM_MAX; // 800%

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  originalImage,
  cutoutData,
  refinedCutoutCanvas,
  rawAiCutoutCanvas,
  activeBaseAlpha,
  manualDeltaRef,
  bgColor,
  customColor,
  backgroundFillMode = 'solid',
  studioGradient,
  customBgImage = null,
  eyedropperActive = false,
  onEyedropperSample,
  targetWidth,
  targetHeight,
  isOriginalPreset,
  crop,
  onCropChange,
  toolMode,
  hairBrushSettings,
  onBrushStrokeCommit,
  showGuides,
  showCheckerboard,
  maskView,
  onMaskViewChange,
  hasMaxQuality,
  isRunningMaxQuality,
  onRunMaxQuality,
  comparisonMode,
  onToggleComparison,
  isProcessing,
  progress,
  cloudError,
  onRetryCloud,
  onCancelProcessing,
  onRequestUpload,
  onDownloadRawMask,
  photoAdjust,
  photoTransform,
  border,
  nameDateStrip,
  qualityReport,
  fullscreenTargetRef,
  countryGuide,
  disableCropDrag = false,
  softLight,
  softLightBeforeAfter = false,
  faceMetrics = null,
  photoReportScore = null,
  photoReportHasFail = false,
  onOpenPhotoReport,
  templateLook,
  templateBackgroundState,
  templateFrameState,
  templateBeforeAfter = false,
  activeStep,
  onStepChange,
  penLayerCanvas = null,
  penSettings = DEFAULT_PEN_SETTINGS,
  onPenStrokeCommit,
  splitCompareActive = false,
  onToggleSplitCompare,
  viewZoomOverride,
  onViewZoomChange,
  hideMobileStepNav = false,
  compactEditingChrome = false,
  floatingToolBarOpen = false,
  hdLimitReached = false,
  hdLimitNoticeVisible = false,
  onDismissHdLimitNotice,
  showBetterHairBtn = false,
  onRunBetterHair,
  selectedPreset = 'original',
  activeCountryPath = null,
  hairSettings = null,
  bodySettings = null,
  onResetToAiResult
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const framePreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const splitBeforeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wipeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wipeSnapshotRef = useRef<HTMLCanvasElement | null>(null);
  const wasProcessingRef = useRef(false);

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 820, height: 640 });
  const [revealWipeActive, setRevealWipeActive] = useState(false);

  const [internalZoom, setInternalZoom] = useState(1);
  const viewZoom = typeof viewZoomOverride === 'number' ? viewZoomOverride : internalZoom;
  const setViewZoom = (updater: number | ((prev: number) => number)) => {
    const next = typeof updater === 'function' ? updater(viewZoom) : updater;
    const clamped = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Number(next.toFixed(2))));
    setInternalZoom(clamped);
    onViewZoomChange?.(clamped);
  };
  const [viewPan, setViewPan] = useState<ViewPoint>({ x: 0, y: 0 });
  const [isGesturing, setIsGesturing] = useState(false);
  const viewZoomRef = useRef(viewZoom);
  const viewPanRef = useRef<ViewPoint>(viewPan);
  viewZoomRef.current = viewZoom;
  viewPanRef.current = viewPan;

  const setViewZoomAndRef = (nextRaw: number) => {
    const clamped = clampViewZoom(nextRaw);
    viewZoomRef.current = clamped;
    setInternalZoom(clamped);
    onViewZoomChange?.(clamped);
    if (clamped <= ZOOM_MIN + 0.01) {
      viewPanRef.current = { x: 0, y: 0 };
      setViewPan({ x: 0, y: 0 });
    }
  };

  const [spaceHeld, setSpaceHeld] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [elapsedProcessingMs, setElapsedProcessingMs] = useState(0);
  const [splitPct, setSplitPct] = useState(50);
  const [splitIsAnimating, setSplitIsAnimating] = useState(false);
  const splitDragRef = useRef(false);
  const [loupeState, setLoupeState] = useState<{
    active: boolean;
    stageX: number;
    stageY: number;
    canvasX: number;
    canvasY: number;
  }>({ active: false, stageX: 0, stageY: 0, canvasX: 0, canvasY: 0 });

  useEffect(() => {
    if (!isProcessing && !isRunningMaxQuality) {
      setElapsedProcessingMs(0);
      return;
    }
    const start = Date.now();
    setElapsedProcessingMs(0);
    const id = window.setInterval(() => {
      setElapsedProcessingMs(Date.now() - start);
    }, 250);
    return () => window.clearInterval(id);
  }, [isProcessing, isRunningMaxQuality]);

  useEffect(() => {
    if (!splitCompareActive) {
      setSplitIsAnimating(false);
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setSplitPct(50);
      setSplitIsAnimating(false);
      return;
    }
    setSplitIsAnimating(true);
    setSplitPct(0);
    let rafId = 0;
    rafId = window.requestAnimationFrame(() => {
      setSplitPct(50);
    });
    const timer = window.setTimeout(() => {
      setSplitIsAnimating(false);
    }, 520);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, [splitCompareActive]);

  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false
  });

  const panCropRef = useRef({ active: false, startX: 0, startY: 0, startCenterX: 0.5, startCenterY: 0.5 });
  const panViewRef = useRef({ active: false, startX: 0, startY: 0, startPanX: 0, startPanY: 0 });
  const paintRef = useRef({ active: false, lastImgX: 0, lastImgY: 0, pointerId: -1, pointerType: 'mouse' as string });
  const brushRollbackDeltaRef = useRef<Int16Array | null>(null);
  const penStrokeRef = useRef<PenStroke | null>(null);
  const activeTouchPointersRef = useRef<Set<number>>(new Set());
  const pinchStateRef = useRef<{
    active: boolean;
    startZoom: number;
    startPan: ViewPoint;
    startMidpoint: ViewPoint;
    startDistance: number;
  }>({
    active: false,
    startZoom: 1,
    startPan: { x: 0, y: 0 },
    startMidpoint: { x: 0, y: 0 },
    startDistance: 0
  });
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const singleTapStartRef = useRef<{ time: number; x: number; y: number; moved: boolean } | null>(null);
  const liveScratchRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; imgData: ImageData; width: number; height: number; srcRef: Uint8ClampedArray } | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const style = window.getComputedStyle(el);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      const w = Math.max(160, el.clientWidth - padX);
      const h = Math.max(160, el.clientHeight - padY);
      setStageSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [Boolean(originalImage), isProcessing, isRunningMaxQuality, hideMobileStepNav, compactEditingChrome, floatingToolBarOpen]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault();
        setSpaceHeld(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (viewZoom <= 1.01) setViewPan({ x: 0, y: 0 });
  }, [viewZoom]);

  const handleFitToScreen = () => {
    setViewZoom(1);
    setViewPan({ x: 0, y: 0 });
  };

  const handleToggleFullscreen = async () => {
    const el = fullscreenTargetRef?.current ?? stageRef.current;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el?.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Gracefully ignore when browser iframe blocks fullscreen
    }
  };

  const aspectRatio = targetWidth > 0 && targetHeight > 0 ? targetWidth / targetHeight : 4 / 5;
  const isBeforeMode = comparisonMode === 'before' && !showOriginal;
  const activeCutoutCanvas = isBeforeMode
    ? rawAiCutoutCanvas ?? refinedCutoutCanvas
    : refinedCutoutCanvas;
  const forceCheckerboard =
    ((backgroundFillMode === 'solid' && bgColor === 'transparent') || showCheckerboard) &&
    !showOriginal &&
    Boolean(activeCutoutCanvas);

  const showLiveTemplateFrame = Boolean(
    originalImage &&
      !showOriginal &&
      !isBeforeMode &&
      !templateBeforeAfter &&
      !splitCompareActive &&
      !isProcessing &&
      !isRunningMaxQuality &&
      toolMode === 'frame' &&
      templateFrameState &&
      hasActiveTemplateFrame(templateFrameState)
  );

  const effectivePreviewAspectRatio = (() => {
    if (showLiveTemplateFrame && templateFrameState && hasActiveTemplateFrame(templateFrameState)) {
      const baseW = Math.max(1, targetWidth || 413);
      const baseH = Math.max(1, targetHeight || 531);
      const fm = computeFrameLayoutMetrics(baseW, baseH, templateFrameState);
      return fm.canvasWidth / Math.max(1, fm.canvasHeight);
    }
    return aspectRatio;
  })();

  const drawCanvas = (liveDelta?: Int16Array | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const srcWForScale = cutoutData?.width ?? (originalImage?.naturalWidth || 900);
    const srcHForScale = cutoutData?.height ?? (originalImage?.naturalHeight || 900);
    const previewLong = Math.min(1200, Math.max(900, Math.max(srcWForScale, srcHForScale)));
    const cW = aspectRatio >= 1 ? previewLong : Math.round(previewLong * aspectRatio);
    const cH = aspectRatio >= 1 ? Math.round(previewLong / aspectRatio) : previewLong;

    if (canvas.width !== cW || canvas.height !== cH) {
      canvas.width = cW;
      canvas.height = cH;
    }

    ctx.clearRect(0, 0, cW, cH);

    const srcImg = showOriginal ? originalImage : activeCutoutCanvas ?? originalImage;
    if (!srcImg) return;

    const srcW = srcImg instanceof HTMLImageElement ? srcImg.naturalWidth || srcImg.width : srcImg.width;
    const srcH = srcImg instanceof HTMLImageElement ? srcImg.naturalHeight || srcImg.height : srcImg.height;

    if (!showOriginal && activeCutoutCanvas && !showCheckerboard) {
      const hex = getBackgroundColorHex(bgColor, customColor);
      if (
        !templateBeforeAfter &&
        templateBackgroundState &&
        hasActiveTemplateBackground(templateBackgroundState)
      ) {
        drawCodeBackgroundOnContext(ctx, cW, cH, templateBackgroundState);
      } else {
        paintBackdropOnContext(
          ctx,
          cW,
          cH,
          {
            mode: backgroundFillMode,
            solidHex: hex,
            gradient: studioGradient,
            customImage: customBgImage
          },
          false
        );
      }
    } else if (showOriginal) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, cW, cH);
    }

    const rect = computeCropSourceRect(srcW, srcH, targetWidth, targetHeight, crop);

    let drawSource: HTMLCanvasElement | HTMLImageElement = srcImg;
    if (!showOriginal && !isBeforeMode && liveDelta && cutoutData && activeBaseAlpha) {
      const baseRgb = maskView === 'matting' && cutoutData.modelCutoutRgba ? cutoutData.modelCutoutRgba : cutoutData.origRgba;
      let scratch = liveScratchRef.current;
      if (!scratch || scratch.width !== cutoutData.width || scratch.height !== cutoutData.height || scratch.srcRef !== baseRgb) {
        const temp = document.createElement('canvas');
        temp.width = cutoutData.width;
        temp.height = cutoutData.height;
        const tCtx = temp.getContext('2d');
        if (tCtx) {
          const imgData = tCtx.createImageData(cutoutData.width, cutoutData.height);
          imgData.data.set(baseRgb);
          scratch = { canvas: temp, ctx: tCtx, imgData, width: cutoutData.width, height: cutoutData.height, srcRef: baseRgb };
          liveScratchRef.current = scratch;
        }
      }
      if (scratch) {
        const n = cutoutData.width * cutoutData.height;
        const d = scratch.imgData.data;
        for (let i = 0; i < n; i++) {
          const val = activeBaseAlpha[i] + liveDelta[i];
          d[i * 4 + 3] = val < 0 ? 0 : val > 255 ? 255 : val;
        }
        scratch.ctx.putImageData(scratch.imgData, 0, 0);
        drawSource = scratch.canvas;
      }
    }

    const totalRotate = (crop.rotation || 0) + (photoTransform.rotateDeg || 0) + (photoTransform.straightenDeg || 0);
    const flipX = Boolean(photoTransform.flipX);

    ctx.save();
    ctx.imageSmoothingEnabled = viewZoom < 3;
    if (
      !showOriginal &&
      !isBeforeMode &&
      !templateBeforeAfter &&
      templateBackgroundState &&
      hasActiveTemplateBackground(templateBackgroundState) &&
      templateBackgroundState.sliders.shadow
    ) {
      const sh = computePersonShadowParams(cW, cH);
      ctx.shadowColor = sh.shadowColor;
      ctx.shadowBlur = sh.shadowBlur;
      ctx.shadowOffsetX = sh.shadowOffsetX;
      ctx.shadowOffsetY = sh.shadowOffsetY;
    }
    if (Math.abs(totalRotate) > 0.01 || flipX) {
      ctx.translate(cW / 2, cH / 2);
      if (Math.abs(totalRotate) > 0.01) ctx.rotate((totalRotate * Math.PI) / 180);
      if (flipX) ctx.scale(-1, 1);
      ctx.translate(-cW / 2, -cH / 2);
    }
    ctx.drawImage(drawSource, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, cW, cH);
    ctx.restore();

    if (!showOriginal && !softLightBeforeAfter && softLight?.enabled && softLight.strength > 0) {
      try {
        const imgData = ctx.getImageData(0, 0, cW, cH);
        const fixed = applySoftLightFixToRgba(imgData.data, cW, cH, softLight, faceMetrics);
        imgData.data.set(fixed);
        ctx.putImageData(imgData, 0, 0);
      } catch {
        /* keep unadjusted preview frame if pixel buffer fails */
      }
    }

    if (!showOriginal && hasActiveAdjustments(photoAdjust)) {
      const imgData = ctx.getImageData(0, 0, cW, cH);
      const adjusted = applyPhotoAdjustmentsToRgba(imgData.data, cW, cH, photoAdjust);
      imgData.data.set(adjusted);
      ctx.putImageData(imgData, 0, 0);
    }

    if (!showOriginal && !templateBeforeAfter && templateLook && hasActiveTemplateLook(templateLook)) {
      try {
        const imgData = ctx.getImageData(0, 0, cW, cH);
        const looked = applyTemplateLookToRgba(imgData.data, cW, cH, templateLook);
        imgData.data.set(looked);
        ctx.putImageData(imgData, 0, 0);
      } catch {
        /* keep unadjusted preview frame if pixel buffer fails */
      }
    }

    // Draw separate Pen layer (committed strokes + live in-progress stroke) in exact same crop/transform space
    const activePenStroke = penStrokeRef.current;
    if (!showOriginal && (penLayerCanvas || activePenStroke)) {
      const penSrcW = cutoutData?.width ?? (originalImage?.naturalWidth || srcW);
      const penSrcH = cutoutData?.height ?? (originalImage?.naturalHeight || srcH);
      const penRect = computeCropSourceRect(penSrcW, penSrcH, targetWidth, targetHeight, crop);
      ctx.save();
      ctx.imageSmoothingEnabled = viewZoom < 3;
      if (Math.abs(totalRotate) > 0.01 || flipX) {
        ctx.translate(cW / 2, cH / 2);
        if (Math.abs(totalRotate) > 0.01) ctx.rotate((totalRotate * Math.PI) / 180);
        if (flipX) ctx.scale(-1, 1);
        ctx.translate(-cW / 2, -cH / 2);
      }
      if (penLayerCanvas) {
        ctx.drawImage(penLayerCanvas, penRect.sx, penRect.sy, penRect.sw, penRect.sh, 0, 0, cW, cH);
      }
      if (activePenStroke) {
        ctx.save();
        ctx.scale(cW / Math.max(1, penRect.sw), cH / Math.max(1, penRect.sh));
        ctx.translate(-penRect.sx, -penRect.sy);
        renderPenStrokeOnContext(ctx, activePenStroke);
        ctx.restore();
      }
      ctx.restore();
    }

    // Render aligned Original ("Before") canvas whenever split comparison is open
    if (splitCompareActive && originalImage && splitBeforeCanvasRef.current) {
      const beforeCanvas = splitBeforeCanvasRef.current;
      if (beforeCanvas.width !== cW || beforeCanvas.height !== cH) {
        beforeCanvas.width = cW;
        beforeCanvas.height = cH;
      }
      const bCtx = beforeCanvas.getContext('2d');
      if (bCtx) {
        const origW = originalImage.naturalWidth || originalImage.width;
        const origH = originalImage.naturalHeight || originalImage.height;
        const origRect = computeCropSourceRect(origW, origH, targetWidth, targetHeight, crop);
        bCtx.clearRect(0, 0, cW, cH);
        bCtx.fillStyle = '#0f172a';
        bCtx.fillRect(0, 0, cW, cH);
        bCtx.save();
        bCtx.imageSmoothingEnabled = viewZoom < 3;
        if (Math.abs(totalRotate) > 0.01 || flipX) {
          bCtx.translate(cW / 2, cH / 2);
          if (Math.abs(totalRotate) > 0.01) bCtx.rotate((totalRotate * Math.PI) / 180);
          if (flipX) bCtx.scale(-1, 1);
          bCtx.translate(-cW / 2, -cH / 2);
        }
        bCtx.drawImage(originalImage, origRect.sx, origRect.sy, origRect.sw, origRect.sh, 0, 0, cW, cH);
        bCtx.restore();
      }
    }

    // Preserve latest pre-cutout canvas snapshot for the smooth background reveal wipe
    if ((isProcessing || !activeCutoutCanvas) && !showOriginal) {
      let snap = wipeSnapshotRef.current;
      if (!snap) {
        snap = document.createElement('canvas');
        wipeSnapshotRef.current = snap;
      }
      if (snap.width !== cW || snap.height !== cH) {
        snap.width = cW;
        snap.height = cH;
      }
      const sCtx = snap.getContext('2d');
      if (sCtx) {
        sCtx.clearRect(0, 0, cW, cH);
        sCtx.drawImage(canvas, 0, 0);
      }
    }

    // Mirror exact full-frame composition onto the live frame overlay canvas when active
    if (showLiveTemplateFrame && templateFrameState && framePreviewCanvasRef.current) {
      const framed = renderFramedPhotoCanvas(canvas, templateFrameState);
      const fDst = framePreviewCanvasRef.current;
      if (fDst.width !== framed.width || fDst.height !== framed.height) {
        fDst.width = framed.width;
        fDst.height = framed.height;
      }
      const fCtx = fDst.getContext('2d');
      if (fCtx) {
        fCtx.clearRect(0, 0, framed.width, framed.height);
        fCtx.drawImage(framed, 0, 0);
      }
    }
  };

  useEffect(() => {
    drawCanvas(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [originalImage, activeCutoutCanvas, bgColor, customColor, backgroundFillMode, studioGradient, customBgImage, targetWidth, targetHeight, crop, showOriginal, isBeforeMode, viewZoom, photoAdjust, photoTransform, showCheckerboard, softLight, softLightBeforeAfter, faceMetrics, templateLook, templateBackgroundState, templateFrameState, templateBeforeAfter, penLayerCanvas, splitCompareActive, showLiveTemplateFrame]);

  useEffect(() => {
    const runningNow = isProcessing || isRunningMaxQuality;
    if (runningNow) {
      wasProcessingRef.current = true;
      setRevealWipeActive(false);
      return;
    }
    if (wasProcessingRef.current && activeCutoutCanvas && wipeSnapshotRef.current) {
      wasProcessingRef.current = false;
      setRevealWipeActive(true);
      const timer = window.setTimeout(() => setRevealWipeActive(false), 620);
      return () => window.clearTimeout(timer);
    }
    wasProcessingRef.current = false;
  }, [isProcessing, isRunningMaxQuality, activeCutoutCanvas]);

  useEffect(() => {
    if (!revealWipeActive || !wipeCanvasRef.current || !wipeSnapshotRef.current) return;
    const dst = wipeCanvasRef.current;
    const src = wipeSnapshotRef.current;
    dst.width = src.width;
    dst.height = src.height;
    const dCtx = dst.getContext('2d');
    if (dCtx) {
      dCtx.clearRect(0, 0, dst.width, dst.height);
      dCtx.drawImage(src, 0, 0);
    }
  }, [revealWipeActive]);

  const updateLoupeFromClient = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const cRect = canvas.getBoundingClientRect();
    const sRect = stage.getBoundingClientRect();
    const normX = (clientX - cRect.left) / Math.max(1, cRect.width);
    const normY = (clientY - cRect.top) / Math.max(1, cRect.height);
    const canvasX = Math.max(0, Math.min(canvas.width, normX * canvas.width));
    const canvasY = Math.max(0, Math.min(canvas.height, normY * canvas.height));
    setLoupeState({
      active: true,
      stageX: clientX - sRect.left,
      stageY: clientY - sRect.top,
      canvasX,
      canvasY
    });
  };

  useEffect(() => {
    if (!loupeState.active || !loupeCanvasRef.current || !canvasRef.current) return;
    const src = canvasRef.current;
    const dst = loupeCanvasRef.current;
    const ctx = dst.getContext('2d');
    if (!ctx) return;
    const loupeSize = 88;
    const zoomFactor = 2.6;
    const sampleSpan = loupeSize / zoomFactor;
    const sx = loupeState.canvasX - sampleSpan / 2;
    const sy = loupeState.canvasY - sampleSpan / 2;
    ctx.clearRect(0, 0, loupeSize, loupeSize);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, loupeSize, loupeSize);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, sx, sy, sampleSpan, sampleSpan, 0, 0, loupeSize, loupeSize);
    ctx.restore();
  }, [loupeState]);

  const clientToSourceCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const srcW = cutoutData?.width ?? (originalImage?.naturalWidth || 0);
    const srcH = cutoutData?.height ?? (originalImage?.naturalHeight || 0);
    if (srcW <= 0 || srcH <= 0) return null;
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return null;

    const normX = (clientX - bounds.left) / bounds.width;
    const normY = (clientY - bounds.top) / bounds.height;
    const rect = computeCropSourceRect(srcW, srcH, targetWidth, targetHeight, crop);

    let rx = normX - 0.5;
    let ry = normY - 0.5;
    const totalRotate = (crop.rotation || 0) + (photoTransform.rotateDeg || 0) + (photoTransform.straightenDeg || 0);
    if (Math.abs(totalRotate) > 0.01) {
      const rad = (-totalRotate * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const nx = rx * cos - ry * sin;
      const ny = rx * sin + ry * cos;
      rx = nx;
      ry = ny;
    }
    if (photoTransform.flipX) rx = -rx;

    return {
      imgX: rect.sx + (rx + 0.5) * rect.sw,
      imgY: rect.sy + (ry + 0.5) * rect.sh,
      brushRadiusImgPx: Math.max(0.5, hairBrushSettings.sizePx / 2)
    };
  };

  const clientToImageCoords = (clientX: number, clientY: number) => {
    if (!cutoutData) return null;
    return clientToSourceCoords(clientX, clientY);
  };

  const effectivePanMode = toolMode === 'pan' || spaceHeld;

  const cancelActiveSingleStroke = () => {
    if (penStrokeRef.current) {
      penStrokeRef.current = null;
      drawCanvas(null);
    }
    if (paintRef.current.active) {
      if (brushRollbackDeltaRef.current && manualDeltaRef.current) {
        manualDeltaRef.current.set(brushRollbackDeltaRef.current);
      }
      brushRollbackDeltaRef.current = null;
      paintRef.current.active = false;
      drawCanvas(null);
    }
    panCropRef.current.active = false;
    panViewRef.current.active = false;
    setLoupeState((prev) => (prev.active ? { ...prev, active: false } : prev));
    setCursorPos((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!originalImage) return;
    if (e.ctrlKey || e.metaKey || viewZoom > 1 || toolMode === 'hair-brush' || toolMode === 'pen' || toolMode === 'pan') {
      e.preventDefault();
      const stage = stageRef.current;
      const ratio = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      const nextZoomRaw = viewZoomRef.current * ratio;
      if (stage) {
        const sRect = stage.getBoundingClientRect();
        const res = computeZoomAroundPoint(
          viewZoomRef.current,
          viewPanRef.current,
          nextZoomRaw,
          { x: e.clientX - (sRect.left + sRect.width / 2), y: e.clientY - (sRect.top + sRect.height / 2) },
          sRect.width,
          sRect.height,
          previewBox.width,
          previewBox.height
        );
        viewPanRef.current = res.pan;
        setViewPan(res.pan);
        setViewZoomAndRef(res.zoom);
      } else {
        setViewZoomAndRef(nextZoomRaw);
      }
    }
  };

  // Native non-passive touch & gesture listeners prevent browser page zoom while pinching on the studio stage
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !originalImage) return;

    const getStageRectAndCenter = () => {
      const r = el.getBoundingClientRect();
      return {
        width: r.width,
        height: r.height,
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2
      };
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        cancelActiveSingleStroke();
        const t1 = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        const t2 = { x: e.touches[1].clientX, y: e.touches[1].clientY };
        pinchStateRef.current = {
          active: true,
          startZoom: viewZoomRef.current,
          startPan: { ...viewPanRef.current },
          startMidpoint: getTouchMidpoint(t1, t2),
          startDistance: getTouchDistance(t1, t2)
        };
        singleTapStartRef.current = null;
        setIsGesturing(true);
      } else if (e.touches.length === 1) {
        const t = e.touches[0];
        singleTapStartRef.current = { time: Date.now(), x: t.clientX, y: t.clientY, moved: false };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 && pinchStateRef.current.active) {
        e.preventDefault();
        const t1 = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        const t2 = { x: e.touches[1].clientX, y: e.touches[1].clientY };
        const sc = getStageRectAndCenter();
        const currMid = getTouchMidpoint(t1, t2);
        const res = computePinchTransform({
          startZoom: pinchStateRef.current.startZoom,
          startPan: pinchStateRef.current.startPan,
          startMidpoint: {
            x: pinchStateRef.current.startMidpoint.x - sc.cx,
            y: pinchStateRef.current.startMidpoint.y - sc.cy
          },
          currentMidpoint: {
            x: currMid.x - sc.cx,
            y: currMid.y - sc.cy
          },
          startDistance: pinchStateRef.current.startDistance,
          currentDistance: getTouchDistance(t1, t2),
          stageWidth: sc.width,
          stageHeight: sc.height,
          contentWidth: previewBoxRef.current.width,
          contentHeight: previewBoxRef.current.height
        });
        viewPanRef.current = res.pan;
        setViewPan(res.pan);
        setViewZoomAndRef(res.zoom);
      } else if (e.touches.length === 1 && singleTapStartRef.current) {
        const t = e.touches[0];
        if (Math.hypot(t.clientX - singleTapStartRef.current.x, t.clientY - singleTapStartRef.current.y) > 10) {
          singleTapStartRef.current.moved = true;
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (pinchStateRef.current.active) {
        if (e.touches.length < 2) {
          pinchStateRef.current.active = false;
          setIsGesturing(false);
        }
        return;
      }
      if (e.touches.length === 0 && singleTapStartRef.current && !singleTapStartRef.current.moved) {
        const target = e.target as HTMLElement | null;
        if (!target?.closest('button, input, label, [role="slider"]')) {
          const now = Date.now();
          const currTap = {
            time: now,
            x: singleTapStartRef.current.x,
            y: singleTapStartRef.current.y
          };
          if (isDoubleTap(lastTapRef.current, currTap)) {
            lastTapRef.current = null;
            viewPanRef.current = { x: 0, y: 0 };
            setViewPan({ x: 0, y: 0 });
            setViewZoomAndRef(ZOOM_MIN);
          } else {
            lastTapRef.current = currTap;
          }
        }
      }
      singleTapStartRef.current = null;
    };

    const preventGesture = (e: Event) => {
      e.preventDefault();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('gesturestart', preventGesture, { passive: false });
    el.addEventListener('gesturechange', preventGesture, { passive: false });
    el.addEventListener('gestureend', preventGesture, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('gesturestart', preventGesture);
      el.removeEventListener('gesturechange', preventGesture);
      el.removeEventListener('gestureend', preventGesture);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(originalImage)]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') {
      activeTouchPointersRef.current.add(e.pointerId);
      if (activeTouchPointersRef.current.size >= 2 || pinchStateRef.current.active) {
        cancelActiveSingleStroke();
        return;
      }
    }

    if (splitCompareActive) return;

    if (eyedropperActive && onEyedropperSample) {
      const canvas = canvasRef.current;
      if (canvas) {
        const bounds = canvas.getBoundingClientRect();
        const px = Math.max(0, Math.min(canvas.width - 1, Math.floor(((e.clientX - bounds.left) / Math.max(1, bounds.width)) * canvas.width)));
        const py = Math.max(0, Math.min(canvas.height - 1, Math.floor(((e.clientY - bounds.top) / Math.max(1, bounds.height)) * canvas.height)));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const d = ctx.getImageData(px, py, 1, 1).data;
          const hex = `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
          onEyedropperSample(hex);
          return;
        }
      }
    }

    if (isProcessing) return;

    if (showOriginal) return;

    // When zoomed in during frame mode, drag pans the view cleanly instead of shifting crop
    if (effectivePanMode || e.button === 1 || (toolMode === 'frame' && viewZoomRef.current > 1.01)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      panViewRef.current = { active: true, startX: e.clientX, startY: e.clientY, startPanX: viewPanRef.current.x, startPanY: viewPanRef.current.y };
      setIsGesturing(true);
      return;
    }

    if (toolMode === 'pen' && originalImage && !isBeforeMode) {
      const coords = clientToSourceCoords(e.clientX, e.clientY);
      if (!coords) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      penStrokeRef.current = {
        id: createPenStrokeId(),
        style: penSettings.style,
        color: penSettings.color,
        sizePx: penSettings.sizePx,
        opacityPct: penSettings.opacityPct,
        straightLine: penSettings.straightLine,
        points: [{ x: coords.imgX, y: coords.imgY }]
      };
      drawCanvas(null);
      updateLoupeFromClient(e.clientX, e.clientY);
      return;
    }

    if (toolMode === 'hair-brush' && !isBeforeMode && cutoutData && manualDeltaRef.current) {
      const coords = clientToImageCoords(e.clientX, e.clientY);
      if (!coords) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      brushRollbackDeltaRef.current = new Int16Array(manualDeltaRef.current);
      paintRef.current = { active: true, lastImgX: coords.imgX, lastImgY: coords.imgY, pointerId: e.pointerId, pointerType: e.pointerType };
      const opacityFactor = Math.max(0.1, Math.min(1, (hairBrushSettings.opacityPct ?? 100) / 100));
      applyManualHairBrushDab(
        manualDeltaRef.current,
        cutoutData.width,
        cutoutData.height,
        coords.imgX,
        coords.imgY,
        coords.brushRadiusImgPx,
        hairBrushSettings.hardnessPct,
        hairBrushSettings.mode,
        0.85 * opacityFactor
      );
      drawCanvas(manualDeltaRef.current);
      updateLoupeFromClient(e.clientX, e.clientY);
      return;
    }

    if (toolMode === 'frame' && !disableCropDrag && (cutoutData || originalImage)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      panCropRef.current = { active: true, startX: e.clientX, startY: e.clientY, startCenterX: crop.centerX, startCenterY: crop.centerY };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pinchStateRef.current.active || (e.pointerType === 'touch' && activeTouchPointersRef.current.size >= 2)) {
      return;
    }
    if (splitCompareActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();

    const showBrushCursor = (toolMode === 'hair-brush' && Boolean(cutoutData)) || (toolMode === 'pen' && Boolean(originalImage));
    if (showBrushCursor && !effectivePanMode && e.pointerType !== 'touch') {
      setCursorPos({ x: (e.clientX - bounds.left) / viewZoom, y: (e.clientY - bounds.top) / viewZoom, visible: true });
    } else if (cursorPos.visible) {
      setCursorPos((p) => ({ ...p, visible: false }));
    }

    if (panViewRef.current.active) {
      const clamped = clampViewPan(
        {
          x: panViewRef.current.startPanX + (e.clientX - panViewRef.current.startX),
          y: panViewRef.current.startPanY + (e.clientY - panViewRef.current.startY)
        },
        viewZoomRef.current,
        stageSize.width,
        stageSize.height,
        previewBoxRef.current.width,
        previewBoxRef.current.height
      );
      viewPanRef.current = clamped;
      setViewPan(clamped);
      return;
    }

    if (penStrokeRef.current) {
      const coords = clientToSourceCoords(e.clientX, e.clientY);
      if (!coords) return;
      if (penStrokeRef.current.straightLine) {
        penStrokeRef.current.points = [penStrokeRef.current.points[0], { x: coords.imgX, y: coords.imgY }];
      } else {
        penStrokeRef.current.points.push({ x: coords.imgX, y: coords.imgY });
      }
      drawCanvas(null);
      updateLoupeFromClient(e.clientX, e.clientY);
      return;
    }

    if (paintRef.current.active && cutoutData && manualDeltaRef.current) {
      const coords = clientToImageCoords(e.clientX, e.clientY);
      if (!coords) return;
      const opacityFactor = Math.max(0.1, Math.min(1, (hairBrushSettings.opacityPct ?? 100) / 100));
      const dx = coords.imgX - paintRef.current.lastImgX;
      const dy = coords.imgY - paintRef.current.lastImgY;
      const dist = Math.hypot(dx, dy);
      const step = Math.max(0.5, coords.brushRadiusImgPx * 0.35);
      const steps = Math.max(1, Math.min(40, Math.ceil(dist / step)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        applyManualHairBrushDab(
          manualDeltaRef.current,
          cutoutData.width,
          cutoutData.height,
          paintRef.current.lastImgX + dx * t,
          paintRef.current.lastImgY + dy * t,
          coords.brushRadiusImgPx,
          hairBrushSettings.hardnessPct,
          hairBrushSettings.mode,
          0.55 * opacityFactor
        );
      }
      paintRef.current.lastImgX = coords.imgX;
      paintRef.current.lastImgY = coords.imgY;
      drawCanvas(manualDeltaRef.current);
      updateLoupeFromClient(e.clientX, e.clientY);
      return;
    }

    if (panCropRef.current.active && (cutoutData || originalImage)) {
      const srcW = cutoutData?.width ?? (originalImage?.naturalWidth || 1);
      const srcH = cutoutData?.height ?? (originalImage?.naturalHeight || 1);
      const rect = computeCropSourceRect(srcW, srcH, targetWidth, targetHeight, crop);
      const deltaCenterX = -((e.clientX - panCropRef.current.startX) / Math.max(1, bounds.width)) * (rect.sw / srcW);
      const deltaCenterY = -((e.clientY - panCropRef.current.startY) / Math.max(1, bounds.height)) * (rect.sh / srcH);
      const next = computeCropSourceRect(srcW, srcH, targetWidth, targetHeight, {
        ...crop,
        centerX: panCropRef.current.startCenterX + deltaCenterX,
        centerY: panCropRef.current.startCenterY + deltaCenterY
      });
      onCropChange({ ...crop, centerX: next.clampedCenterX, centerY: next.clampedCenterY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') {
      activeTouchPointersRef.current.delete(e.pointerId);
    }
    if (loupeState.active) {
      setLoupeState((prev) => ({ ...prev, active: false }));
    }
    if (penStrokeRef.current) {
      const finished = penStrokeRef.current;
      penStrokeRef.current = null;
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
      onPenStrokeCommit?.(finished);
    }
    if (paintRef.current.active) {
      paintRef.current.active = false;
      brushRollbackDeltaRef.current = null;
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
      onBrushStrokeCommit();
    }
    if (panViewRef.current.active) {
      panViewRef.current.active = false;
      setIsGesturing(false);
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
    }
    if (panCropRef.current.active) {
      panCropRef.current.active = false;
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
    }
  };

  const handleSplitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSplitIsAnimating(false);
    splitDragRef.current = true;
    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
    if (rect && rect.width > 0) {
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(5, Math.min(95, pct)));
    }
  };

  const handleSplitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!splitDragRef.current) return;
    e.stopPropagation();
    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
    if (rect && rect.width > 0) {
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(5, Math.min(95, pct)));
    }
  };

  const handleSplitPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!splitDragRef.current) return;
    e.stopPropagation();
    splitDragRef.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
  };

  const handleSplitOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    e.preventDefault();
    setSplitIsAnimating(false);
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0) {
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(5, Math.min(95, pct)));
    }
    splitDragRef.current = true;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* noop */ }
  };

  const handleSplitOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!splitDragRef.current) return;
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0) {
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(5, Math.min(95, pct)));
    }
  };

  const handleSplitKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      setSplitIsAnimating(false);
      setSplitPct((p) => Math.max(5, Math.min(95, Math.round(p - step))));
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      setSplitIsAnimating(false);
      setSplitPct((p) => Math.max(5, Math.min(95, Math.round(p + step))));
    } else if (e.key === 'Home') {
      e.preventDefault();
      e.stopPropagation();
      setSplitIsAnimating(false);
      setSplitPct(5);
    } else if (e.key === 'End') {
      e.preventDefault();
      e.stopPropagation();
      setSplitIsAnimating(false);
      setSplitPct(95);
    } else if (e.key === 'Escape' && splitCompareActive && onToggleSplitCompare) {
      e.preventDefault();
      e.stopPropagation();
      onToggleSplitCompare();
    }
  };

  const activeToolSizePx =
    toolMode === 'pen'
      ? penSettings.style === 'highlighter'
        ? penSettings.sizePx * 2.4
        : penSettings.style === 'marker'
        ? penSettings.sizePx * 1.45
        : penSettings.sizePx
      : hairBrushSettings.sizePx;

  const cursorDiameterUnscaled = (() => {
    const srcW = cutoutData?.width ?? (originalImage?.naturalWidth || 0);
    const srcH = cutoutData?.height ?? (originalImage?.naturalHeight || 0);
    if (!canvasRef.current || srcW <= 0 || srcH <= 0) return activeToolSizePx;
    const rect = computeCropSourceRect(srcW, srcH, targetWidth, targetHeight, crop);
    const unscaledW = canvasRef.current.getBoundingClientRect().width / viewZoom;
    return Math.max(3, activeToolSizePx * (unscaledW / Math.max(1, rect.sw)));
  })();

  const busyProcessing = isProcessing || isRunningMaxQuality;
  const isMobileProcessingViewport =
    (typeof window !== 'undefined' ? window.innerWidth : stageSize.width) < 768;
  const origWForRatio = originalImage?.naturalWidth || originalImage?.width || 0;
  const origHForRatio = originalImage?.naturalHeight || originalImage?.height || 0;
  const photoAspectRatio =
    origWForRatio > 0 && origHForRatio > 0
      ? origWForRatio / origHForRatio
      : effectivePreviewAspectRatio;
  const processingBox = computeProcessingFrameBox(
    stageSize.width,
    stageSize.height,
    isMobileProcessingViewport,
    photoAspectRatio
  );
  const shortWaitingWord = busyProcessing ? getShortWaitingWord(elapsedProcessingMs) : '';
  const previewBox = computeFittedPreviewBox(
    stageSize.width,
    stageSize.height,
    effectivePreviewAspectRatio,
    busyProcessing ? 0.96 : 0.94
  );
  const previewBoxRef = useRef(previewBox);
  previewBoxRef.current = previewBox;
  const borderPadPx = !showLiveTemplateFrame && border.style !== 'none' && border.widthPx > 0 ? Math.max(1, Math.round(border.widthPx * 0.75)) : 0;

  const activeEngineText = cutoutData
    ? maskView === 'general' && cutoutData.generalEngineLabel
      ? 'HD (third-party cloud server)'
      : maskView === 'combined' && cutoutData.generalEngineLabel
      ? 'Combined (Standard + HD)'
      : cutoutData.usedLocalFallback
      ? 'Standard (on-device)'
      : sanitizeUserDisplayText(cutoutData.mattingEngineLabel) || 'Standard'
    : null;

  const badgeState = formatEngineBadgeState({
    isProcessing,
    isRunningMaxQuality,
    progress,
    cutoutEngineLabel: activeEngineText,
    usedLocalFallback: Boolean(cutoutData?.usedLocalFallback),
    maskView,
    cloudError
  });

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-slate-100 dark:bg-slate-950 transition-colors overflow-hidden">
      {/* Compact top canvas bar: single-row on mobile so preview stays >=60% viewport height */}
      {originalImage && (
        <div className={`shrink-0 px-2 sm:px-4 py-1 md:py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex-nowrap md:flex-wrap overflow-x-auto no-scrollbar items-center justify-between gap-1.5 sm:gap-2 transition-colors ${compactEditingChrome ? 'hidden lg:flex' : 'flex'}`}>
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 p-0.5 text-[10px] sm:text-[11px] font-semibold shrink-0">
            {([
              { id: 'matting', label: 'Standard' },
              { id: 'general', label: 'HD' },
              { id: 'combined', label: 'Combined' }
            ] as const).map((tab) => {
              const active = maskView === tab.id;
              const disabledTab = tab.id !== 'matting' && !hasMaxQuality && (isRunningMaxQuality || hdLimitReached);
              return (
                <button
                  key={tab.id}
                  type="button"
                  disabled={!cutoutData || disabledTab}
                  onClick={() => {
                    if (tab.id !== 'matting' && !hasMaxQuality) {
                      onRunMaxQuality();
                    } else {
                      onMaskViewChange(tab.id);
                    }
                  }}
                  title={
                    tab.id !== 'matting' && !hasMaxQuality
                      ? hdLimitReached
                        ? HD_LIMIT_MESSAGE
                        : 'Run HD (photo goes to a third-party cloud server) and combine by region'
                      : `Show ${tab.label} cutout`
                  }
                  className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md transition-all duration-200 ease-out active:scale-95 whitespace-nowrap disabled:opacity-40 ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs ring-1 ring-slate-200 dark:ring-slate-700'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                  {tab.id !== 'matting' && !hasMaxQuality && !hdLimitReached && <span className="ml-0.5 hidden sm:inline text-[10px] text-slate-400 dark:text-slate-500">• Run</span>}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {cutoutData && !hasMaxQuality && (
              <button
                type="button"
                data-testid="hd-run-btn"
                disabled={isRunningMaxQuality || isProcessing || hdLimitReached}
                onClick={onRunMaxQuality}
                title={hdLimitReached ? HD_LIMIT_MESSAGE : 'Run HD cutout (photo goes to a third-party cloud server)'}
                aria-label={hdLimitReached ? HD_LIMIT_MESSAGE : 'Run HD cutout'}
                className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-[10px] sm:text-[11px] font-semibold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed transition-all duration-200 ease-out active:scale-95"
              >
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span className="sm:hidden">{hdLimitReached ? 'HD limit' : isRunningMaxQuality ? '...' : 'HD'}</span>
                <span className="hidden sm:inline">{hdLimitReached ? 'HD limit reached' : isRunningMaxQuality ? 'Running...' : 'Max Quality (HD)'}</span>
              </button>
            )}

            {cutoutData && showBetterHairBtn && onRunBetterHair && (
              <button
                type="button"
                data-testid="better-hair-1024-btn"
                disabled={isRunningMaxQuality || isProcessing}
                onClick={onRunBetterHair}
                title="Download and run BiRefNet 1024 on-device with WebGPU (~110 MB)"
                className="px-2 py-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed transition-all duration-200 ease-out active:scale-95"
              >
                <Sparkles className="w-3 h-3" />
                <span>Better hair (large download)</span>
              </button>
            )}

            {cutoutData && (
              <button
                type="button"
                data-testid="desktop-before-after-btn"
                aria-pressed={splitCompareActive}
                onClick={() => {
                  if (onToggleSplitCompare) onToggleSplitCompare();
                  else onToggleComparison();
                }}
                title="Compare original uploaded photo (Before) and edited result (After)"
                className={`hidden md:inline-flex px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold items-center gap-1.5 whitespace-nowrap transition-colors ${
                  splitCompareActive
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 ring-1 ring-blue-600/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>{splitCompareActive ? 'Close' : 'Before / After'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Dismissible HD limit notice (shown when HD quota/rate limit is reached for this session) */}
      {originalImage && hdLimitNoticeVisible && (
        <div
          role="status"
          data-testid="hd-limit-banner"
          className="shrink-0 px-2.5 sm:px-4 py-1.5 bg-amber-50 dark:bg-amber-950/70 border-b border-amber-200 dark:border-amber-800/80 flex items-center justify-between gap-2 text-[11px] sm:text-xs text-amber-900 dark:text-amber-100 animate-studio-fade"
        >
          <span className="inline-flex items-center gap-1.5 min-w-0 leading-snug">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{HD_LIMIT_MESSAGE}</span>
          </span>
          {onDismissHdLimitNotice && (
            <button
              type="button"
              data-testid="dismiss-hd-limit-btn"
              onClick={onDismissHdLimitNotice}
              aria-label="Dismiss HD limit message"
              className="shrink-0 p-1 rounded-md text-amber-800 dark:text-amber-200 hover:bg-amber-200/60 dark:hover:bg-amber-900/60 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Photo quality check strip (desktop/tablet so mobile preview keeps >=60% viewport height) */}
      {originalImage && qualityReport && (
        <div
          className={`shrink-0 px-3 sm:px-4 py-1.5 border-b text-[11px] items-center gap-2 transition-colors ${compactEditingChrome ? 'hidden lg:flex' : 'hidden md:flex'} ${
            qualityReport.warnings.length > 0
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900/70 text-amber-900 dark:text-amber-200'
              : 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200/70 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          {qualityReport.warnings.length > 0 ? (
            <>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="truncate sm:whitespace-normal">
                <span className="font-semibold">Photo check:</span> {qualityReport.warnings.join(' • ')}
              </div>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">
                Photo check OK ({qualityReport.width}×{qualityReport.height} px • brightness {qualityReport.meanLuma}/255 • sharpness {qualityReport.laplacianVariance})
              </span>
            </>
          )}
        </div>
      )}

      {/* Rotating waiting messages strip above preview (lazy-loaded with error boundary; hidden when done) */}
      {busyProcessing && (
        <UiErrorBoundary label="waiting-messages">
          <Suspense fallback={null}>
            <WaitingMessageStrip
              progress={progress}
              elapsedMs={elapsedProcessingMs}
              isRunningMaxQuality={isRunningMaxQuality}
              onCancel={onCancelProcessing}
            />
          </Suspense>
        </UiErrorBoundary>
      )}

      {/* Main centre stage: maximizes preview size across every step and viewport */}
      <div
        ref={stageRef}
        data-testid="studio-preview-stage"
        data-view-zoom={viewZoom}
        onWheel={handleWheel}
        className={`relative flex-1 min-h-0 flex items-center justify-center overflow-hidden select-none bg-slate-200/70 dark:bg-slate-950 transition-colors duration-200 ${
          originalImage ? 'touch-none' : ''
        } ${
          busyProcessing
            ? 'p-1 md:p-2'
            : floatingToolBarOpen
            ? 'p-1.5 md:p-3 lg:pb-[64px]'
            : 'p-1.5 md:p-3'
        }`}
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(148,163,184,0.22) 1px, transparent 1px)',
          backgroundSize: '18px 18px'
        }}
      >
        {!originalImage ? (
          <div className="text-center max-w-sm animate-studio-fade">
            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center mx-auto mb-4 text-blue-600 dark:text-blue-400 shadow-xs">
              <Upload className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Your studio preview appears here</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
              Upload a portrait photo to remove the background and refine hair strands at up to 800% zoom.
            </p>
            <button
              type="button"
              onClick={onRequestUpload}
              className="mt-5 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all duration-200 ease-out active:scale-95"
            >
              Choose Photo
            </button>
          </div>
        ) : (
          <div
            data-testid="studio-zoom-wrapper"
            className={`relative flex items-center justify-center ${isGesturing ? 'transition-none' : 'transition-transform duration-150 ease-out'}`}
            style={{
              transform: busyProcessing ? 'translate(0px, 0px) scale(1)' : `translate(${viewPan.x}px, ${viewPan.y}px) scale(${viewZoom})`,
              transformOrigin: 'center center'
            }}
          >
            <div
              data-testid="studio-preview-card"
              className={`relative overflow-hidden ${showLiveTemplateFrame && !busyProcessing ? 'bg-transparent shadow-none ring-0' : 'rounded-xl shadow-2xl ring-1 ring-slate-900/15 dark:ring-white/10'} transition-all duration-200 ease-out`}
              style={{
                width: `${busyProcessing ? processingBox.width : previewBox.width}px`,
                padding: !busyProcessing && borderPadPx > 0 ? `${borderPadPx}px` : undefined,
                backgroundColor: busyProcessing
                  ? 'transparent'
                  : showLiveTemplateFrame
                  ? 'transparent'
                  : border.style === 'black'
                  ? '#000000'
                  : '#FFFFFF'
              }}
            >
              <div
                data-testid="studio-preview-frame"
                className={`relative w-full overflow-hidden ${
                  busyProcessing
                    ? 'bg-transparent'
                    : showLiveTemplateFrame
                    ? 'bg-transparent'
                    : forceCheckerboard
                    ? 'bg-checkered'
                    : 'bg-white'
                }`}
                style={
                  busyProcessing
                    ? { aspectRatio: `${photoAspectRatio}` }
                    : { aspectRatio: `${effectivePreviewAspectRatio}` }
                }
              >
                {busyProcessing && originalImage && (
                  <img
                    src={originalImage.src}
                    alt="Processing preview"
                    data-testid="processing-full-photo"
                    className="pointer-events-none select-none relative z-[1] w-full h-full object-contain block"
                  />
                )}
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onPointerLeave={() => {
                    setCursorPos((p) => ({ ...p, visible: false }));
                    if (panCropRef.current.active) panCropRef.current.active = false;
                    if (panViewRef.current.active) {
                      panViewRef.current.active = false;
                      setIsGesturing(false);
                    }
                  }}
                  style={{ imageRendering: viewZoom >= 3 ? 'pixelated' : 'auto' }}
                  className={`${busyProcessing && originalImage ? 'hidden' : 'w-full h-full block'} touch-none ${showLiveTemplateFrame ? 'opacity-0' : ''} ${
                    eyedropperActive
                      ? 'cursor-crosshair'
                      : effectivePanMode || viewZoom > 1.01
                      ? 'cursor-grab active:cursor-grabbing'
                      : ((toolMode === 'hair-brush' && cutoutData) || toolMode === 'pen') && !isBeforeMode && !splitCompareActive
                      ? 'cursor-none'
                      : disableCropDrag
                      ? 'cursor-default'
                      : 'cursor-grab active:cursor-grabbing'
                  }`}
                />

                {showLiveTemplateFrame && (
                  <canvas
                    ref={framePreviewCanvasRef}
                    data-testid="studio-live-frame-canvas"
                    aria-label="Framed photo preview"
                    className="pointer-events-none absolute inset-0 w-full h-full block object-contain"
                  />
                )}

                {/* Draggable Before / After split comparison (original left, edited right) */}
                {splitCompareActive && originalImage && !isProcessing && !isRunningMaxQuality && (
                  <div
                    data-testid="before-after-split-overlay"
                    onPointerDown={handleSplitOverlayPointerDown}
                    onPointerMove={handleSplitOverlayPointerMove}
                    onPointerUp={handleSplitPointerUp}
                    onPointerCancel={handleSplitPointerUp}
                    className="absolute inset-0 z-10 overflow-hidden select-none cursor-ew-resize touch-none animate-studio-fade"
                    style={{ transform: `scale(${1})`, transformOrigin: 'center center' }}
                  >
                    <div
                      className={`pointer-events-none absolute inset-0 ${
                        splitIsAnimating
                          ? 'transition-[clip-path] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
                          : ''
                      }`}
                      style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                    >
                      <canvas ref={splitBeforeCanvasRef} className="w-full h-full block" />
                    </div>

                    <div
                      data-testid="before-after-split-handle"
                      role="slider"
                      aria-label="Compare before and after"
                      aria-valuemin={5}
                      aria-valuemax={95}
                      aria-valuenow={Math.round(splitPct)}
                      tabIndex={0}
                      onKeyDown={handleSplitKeyDown}
                      onPointerDown={handleSplitPointerDown}
                      onPointerMove={handleSplitPointerMove}
                      onPointerUp={handleSplitPointerUp}
                      onPointerCancel={handleSplitPointerUp}
                      className={`group absolute top-0 bottom-0 -ml-3 w-6 flex items-center justify-center cursor-ew-resize touch-none z-20 focus:outline-none ${
                        splitIsAnimating
                          ? 'transition-[left] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
                          : ''
                      }`}
                      style={{ left: `${splitPct}%` }}
                    >
                      <div className="w-0.5 h-full bg-white shadow-[0_0_8px_rgba(15,23,42,0.85)]" />
                      <div className="absolute w-8 h-8 rounded-full bg-white border-2 border-blue-600 shadow-lg flex items-center justify-center text-blue-700 group-focus-visible:ring-4 group-focus-visible:ring-blue-500/45">
                        <MoveHorizontal className="w-4 h-4" />
                      </div>
                    </div>

                    <span className="pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[10px] font-bold">
                      Before
                    </span>
                    <span className="pointer-events-none absolute top-2 right-2 px-1.5 py-0.5 rounded bg-blue-600/90 text-white text-[10px] font-bold">
                      After
                    </span>
                  </div>
                )}

                {eyedropperActive && (
                  <div
                    className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-md bg-blue-600 text-white text-[11px] font-semibold shadow-md whitespace-nowrap"
                    style={{ transform: `translateX(-50%) scale(${1 / viewZoom})`, transformOrigin: 'top center' }}
                  >
                    Eyedropper active — click canvas to sample colour
                  </div>
                )}

                {showGuides && toolMode === 'frame' && !isOriginalPreset && !disableCropDrag && !isProcessing && !showOriginal && viewZoom <= 1.2 && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <div
                      className="rounded-[999px] border border-dashed border-slate-900/50 shadow-[0_0_0_1px_rgba(255,255,255,0.6)]"
                      style={{
                        width: `${countryGuide?.ovalWidthPct ?? 54}%`,
                        height: `${countryGuide?.ovalHeightPct ?? 62}%`,
                        marginTop: `${countryGuide?.ovalTopOffsetPct ?? -8}%`
                      }}
                    />
                    <div
                      className="absolute inset-x-3 border-t border-dotted border-blue-600/75"
                      style={{ top: `${countryGuide?.headTopPct ?? 12}%` }}
                    >
                      {countryGuide && (
                        <span className="absolute right-0 -top-4 text-[9px] font-bold px-1 rounded bg-white/85 text-blue-700">
                          Head top
                        </span>
                      )}
                    </div>
                    {countryGuide && (
                      <div
                        className="absolute inset-x-3 border-t border-dashed border-emerald-600/80"
                        style={{ top: `${countryGuide.eyeLinePct}%` }}
                      >
                        <span className="absolute left-0 -top-4 text-[9px] font-bold px-1 rounded bg-white/85 text-emerald-700">
                          Eyes
                        </span>
                      </div>
                    )}
                    <div
                      className="absolute inset-x-3 border-t border-dotted border-blue-600/75"
                      style={{ top: `${countryGuide?.chinPct ?? 71}%` }}
                    >
                      {countryGuide && (
                        <span className="absolute right-0 top-0.5 text-[9px] font-bold px-1 rounded bg-white/85 text-blue-700">
                          Chin
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {((toolMode === 'hair-brush' && cutoutData) || (toolMode === 'pen' && originalImage)) && !effectivePanMode && cursorPos.visible && !showOriginal && !isBeforeMode && !splitCompareActive && (
                  <div
                    data-testid="tool-size-preview-circle"
                    className="pointer-events-none absolute rounded-full border shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
                    style={{
                      width: `${cursorDiameterUnscaled}px`,
                      height: `${cursorDiameterUnscaled}px`,
                      left: `${cursorPos.x - cursorDiameterUnscaled / 2}px`,
                      top: `${cursorPos.y - cursorDiameterUnscaled / 2}px`,
                      borderWidth: `${Math.max(0.25, 1.5 / viewZoom)}px`,
                      borderColor:
                        toolMode === 'pen'
                          ? penSettings.color
                          : hairBrushSettings.mode === 'erase-gap'
                          ? '#EF4444'
                          : '#10B981',
                      backgroundColor:
                        toolMode === 'pen'
                          ? 'rgba(37, 99, 235, 0.14)'
                          : hairBrushSettings.mode === 'erase-gap'
                          ? 'rgba(239, 68, 68, 0.16)'
                          : 'rgba(16, 185, 129, 0.16)'
                    }}
                  />
                )}

                {(showOriginal || isBeforeMode) && (
                  <div
                    className="pointer-events-none absolute top-3 left-3 px-2 py-0.5 rounded bg-slate-900/85 text-white text-[11px] font-semibold"
                    style={{ transform: `scale(${1 / viewZoom})`, transformOrigin: 'top left' }}
                  >
                    {showOriginal ? 'Original Photo' : 'Before: Initial Cutout'}
                  </div>
                )}

                {showCheckerboard && !showOriginal && activeCutoutCanvas && (
                  <div
                    className="pointer-events-none absolute top-3 right-3 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-semibold"
                    style={{ transform: `scale(${1 / viewZoom})`, transformOrigin: 'top right' }}
                  >
                    Checkerboard View
                  </div>
                )}

                {/* Smooth GPU wipe reveal when new background completes */}
                {revealWipeActive && !isProcessing && !isRunningMaxQuality && (
                  <div
                    data-testid="studio-reveal-wipe"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden animate-studio-wipe-curtain"
                  >
                    <div className="w-full h-full animate-studio-wipe-counter">
                      <canvas ref={wipeCanvasRef} className="w-full h-full block" />
                    </div>
                  </div>
                )}

                {/* Enlarged processing frame + scan beam + hair outline & lower short-word chip */}
                {busyProcessing && (
                  <div
                    data-testid="studio-processing-overlay"
                    className="pointer-events-none absolute inset-0 z-[2] bg-slate-950/24 flex flex-col justify-between p-2.5 sm:p-4 overflow-hidden animate-studio-fade"
                    style={{ transform: 'scale(1)', transformOrigin: 'center center' }}
                  >
                    {/* Top-to-bottom glowing scan runner */}
                    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
                      <div className="w-full h-full animate-studio-scan">
                        <div className="w-full h-16 bg-gradient-to-t from-transparent via-cyan-400/20 to-blue-400/80 border-t-2 border-cyan-300 shadow-[0_-2px_18px_rgba(56,189,248,0.65)]" />
                      </div>
                    </div>

                    {/* Subtle hair outline + soft particles keeping face fully visible */}
                    <div className="relative flex-1 flex flex-col items-center justify-start pt-1 min-h-0">
                      <div className="relative w-36 sm:w-44 h-24 sm:h-32 flex items-center justify-center">
                        <svg
                          viewBox="0 0 180 140"
                          aria-hidden="true"
                          className="w-full h-full text-cyan-300/85 drop-shadow-[0_0_8px_rgba(56,189,248,0.75)] animate-studio-hair-outline"
                        >
                          <path
                            d="M 30 120 C 26 60, 50 18, 90 18 C 130 18, 154 60, 150 120"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeDasharray="6 5"
                            strokeLinecap="round"
                          />
                          <path
                            d="M 42 108 C 40 62, 58 28, 90 28 C 122 28, 140 62, 138 108"
                            fill="none"
                            stroke="rgba(165, 243, 252, 0.5)"
                            strokeWidth="1.25"
                            strokeDasharray="3 6"
                            strokeLinecap="round"
                          />
                        </svg>

                        {HAIR_PARTICLES.map((pt, i) => (
                          <span
                            key={i}
                            aria-hidden="true"
                            className={`absolute rounded-full bg-cyan-200/90 shadow-[0_0_8px_rgba(125,211,252,0.9)] animate-studio-hair-particle ${pt.size}`}
                            style={{ left: pt.left, top: pt.top, animationDelay: pt.delay }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Lower stage name + short-word chip over photo */}
                    <div className="relative z-[3] flex flex-col items-center gap-1.5 pb-2 sm:pb-4">
                      {progress?.label && (
                        <div
                          data-testid="processing-stage-name"
                          className="px-3 py-1 rounded-full bg-slate-950/80 border border-white/15 text-[11px] font-medium text-cyan-100 max-w-[92%] truncate"
                        >
                          {progress.label}
                        </div>
                      )}
                      <div
                        data-testid="processing-short-word-chip"
                        key={shortWaitingWord}
                        className="px-3.5 py-1.5 rounded-full bg-slate-900/85 sm:backdrop-blur-md border border-cyan-300/40 shadow-[0_4px_20px_rgba(15,23,42,0.45)] text-xs sm:text-sm font-semibold text-white tracking-wide cz-wait-msg-in"
                      >
                        {shortWaitingWord}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {nameDateStrip.enabled && (nameDateStrip.name.trim() || nameDateStrip.date.trim()) && (
                <div className="bg-white border-t border-slate-200 px-2 py-2 text-center leading-tight">
                  {nameDateStrip.name.trim() && (
                    <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {nameDateStrip.name.trim()}
                    </div>
                  )}
                  {nameDateStrip.date.trim() && (
                    <div className="text-[11px] font-semibold text-slate-600 truncate">
                      {nameDateStrip.date.trim()}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {cloudError && !isProcessing && !isRunningMaxQuality && (
          <div className="absolute bottom-2.5 md:bottom-4 inset-x-3 md:inset-x-4 max-w-[540px] mx-auto bg-red-50 dark:bg-red-950/90 border border-red-200 dark:border-red-900 rounded-xl p-3 md:p-4 shadow-lg text-left animate-studio-fade z-30">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-red-900 dark:text-red-100">
                  {isQuotaOrRateLimitError(cloudError) ? 'HD limit reached' : 'Background removal failed'}
                </p>
                <p className="text-xs text-red-700 dark:text-red-300 mt-1 break-words leading-relaxed">
                  {isQuotaOrRateLimitError(cloudError)
                    ? HD_LIMIT_MESSAGE
                    : sanitizeUserDisplayText(cloudError) || 'Could not process this photo. Please try again.'}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onRetryCloud}
                    className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                  {onCancelProcessing && (
                    <button
                      type="button"
                      onClick={onCancelProcessing}
                      className="px-3.5 py-1.5 rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/60 text-red-800 dark:text-red-200 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Magnifier loupe positioned above finger/cursor while drawing or brushing */}
        {loupeState.active && !splitCompareActive && (
          <div
            data-testid="tool-magnifier-loupe"
            aria-hidden="true"
            className="pointer-events-none absolute z-30 w-[88px] h-[88px] rounded-full overflow-hidden border-2 border-white shadow-2xl ring-1 ring-slate-900/35 bg-slate-950"
            style={{
              left: `${Math.max(8, Math.min((stageRef.current?.clientWidth || 320) - 96, loupeState.stageX - 44))}px`,
              top: `${Math.max(8, loupeState.stageY - 112)}px`
            }}
          >
            <canvas ref={loupeCanvasRef} width={88} height={88} className="w-full h-full block" />
            <span
              className="absolute inset-0 m-auto w-2.5 h-2.5 rounded-full border shadow-sm"
              style={{
                borderColor:
                  toolMode === 'pen'
                    ? penSettings.color
                    : hairBrushSettings.mode === 'erase-gap'
                    ? '#EF4444'
                    : '#10B981'
              }}
            />
          </div>
        )}

        {/* Zilly Helper Bot (appears after background removal, lazy-loaded with error boundary) */}
        {cutoutData && !busyProcessing && (
          <UiErrorBoundary label="zilly-helper">
            <Suspense fallback={null}>
              <ZillyHelperBot
                containerRef={stageRef}
                hasCutout={Boolean(cutoutData)}
                usedLocalFallback={Boolean(cutoutData.usedLocalFallback)}
                qualityReport={qualityReport}
                faceMetrics={faceMetrics}
                imageWidth={originalImage?.naturalWidth || 0}
                imageHeight={originalImage?.naturalHeight || 0}
                hairSettings={hairSettings}
                bodySettings={bodySettings}
                photoAdjust={photoAdjust}
                softLightEnabled={Boolean(softLight?.enabled)}
                selectedPreset={selectedPreset}
                activeCountryPath={activeCountryPath}
                onResetToAiResult={onResetToAiResult}
              />
            </Suspense>
          </UiErrorBoundary>
        )}

      </div>

      {/* Desktop Progress Meter (bottom-right strip strictly above zoom buttons, never covering photo) */}
      {busyProcessing && (
        <div
          data-testid="progress-meter-desktop-bar"
          className="hidden md:flex shrink-0 items-center justify-end px-3 sm:px-4 py-1.5 bg-slate-100 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800/80"
        >
          <UiErrorBoundary label="progress-meter-desktop">
            <Suspense fallback={null}>
              <ProgressMeter
                progress={progress}
                elapsedMs={elapsedProcessingMs}
                isRunningMaxQuality={isRunningMaxQuality}
                variant="desktop"
              />
            </Suspense>
          </UiErrorBoundary>
        </div>
      )}

      {/* Mobile Progress Meter (under the photo, never overlapping image or buttons) */}
      {busyProcessing && (
        <UiErrorBoundary label="progress-meter-mobile">
          <Suspense fallback={null}>
            <ProgressMeter
              progress={progress}
              elapsedMs={elapsedProcessingMs}
              isRunningMaxQuality={isRunningMaxQuality}
              variant="mobile"
            />
          </Suspense>
        </UiErrorBoundary>
      )}

      {/* Bottom canvas viewport bar: single compact row on mobile so preview stays generous */}
      <div className={`shrink-0 px-1.5 sm:px-4 py-1 md:py-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex-nowrap md:flex-wrap overflow-x-auto no-scrollbar items-center justify-between gap-1 sm:gap-2 transition-colors duration-200 ${compactEditingChrome ? 'hidden lg:flex' : 'flex'}`}>
        <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-medium min-w-0 shrink-0">
          <span
            data-testid="studio-engine-badge"
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md border whitespace-nowrap truncate max-w-[82px] sm:max-w-none transition-colors duration-200 ${
              badgeState.tone === 'fallback'
                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800'
                : badgeState.tone === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800'
                : badgeState.tone === 'active'
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-800'
                : badgeState.tone === 'error'
                ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
                : 'bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-700'
            }`}
          >
            {(badgeState.tone === 'fallback' || badgeState.tone === 'success' || badgeState.tone === 'active') && (
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  badgeState.tone === 'fallback'
                    ? 'bg-amber-500'
                    : badgeState.tone === 'active'
                    ? 'bg-blue-500'
                    : 'bg-emerald-500'
                }`}
              />
            )}
            {badgeState.text}
          </span>

          {originalImage && onOpenPhotoReport && photoReportScore !== null && (
            <button
              type="button"
              data-testid="canvas-photo-report-btn"
              onClick={onOpenPhotoReport}
              title="Open full Photo Report"
              className={`px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md border font-semibold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors ${
                photoReportHasFail
                  ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-950/70'
                  : photoReportScore >= 88
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950/70'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-950/70'
              }`}
            >
              <span className="hidden sm:inline">Report</span>
              <span className="font-mono tabular-nums">{photoReportScore}/100</span>
            </button>
          )}

          {cutoutData && (
            <button
              type="button"
              onClick={() => setDiagnosticsOpen((v) => !v)}
              title="Toggle cutout details and mask download"
              className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 inline-flex items-center gap-0.5 sm:gap-1 whitespace-nowrap transition-all duration-200 ease-out active:scale-95"
            >
              Details
              {diagnosticsOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            </button>
          )}
        </div>

        {originalImage && (
          <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap shrink-0">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
              <button
                type="button"
                aria-label="Zoom out preview"
                title="Zoom out"
                onClick={() => setViewZoom((z) => Math.max(ZOOM_MIN, Number((z > 2 ? z - 0.5 : z - 0.25).toFixed(2))))}
                className="p-1 sm:p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
              >
                <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
              <span className="px-1 sm:px-2 text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-200 min-w-[36px] sm:min-w-[46px] text-center">
                {Math.round(viewZoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in preview"
                title="Zoom in"
                onClick={() => setViewZoom((z) => Math.min(ZOOM_MAX, Number((z >= 2 ? z + 1 : z + 0.5).toFixed(2))))}
                className="p-1 sm:p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
              >
                <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleFitToScreen}
              title="Fit photo to screen"
              className="p-1 sm:px-2 sm:py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <Scan className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fit</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen studio'}
              className="p-1 sm:p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onPointerDown={() => setShowOriginal(true)}
              onPointerUp={() => setShowOriginal(false)}
              onPointerLeave={() => setShowOriginal(false)}
              onPointerCancel={() => setShowOriginal(false)}
              title="Hold to view original uploaded photo"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap select-none touch-none transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span className="hidden sm:inline">Original</span>
            </button>
          </div>
        )}
      </div>

      {/* Collapsible cutout details drawer (plain terms only — no technical names) */}
      {cutoutData && diagnosticsOpen && (
        <div className="shrink-0 px-4 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 space-y-2 max-h-56 overflow-y-auto studio-scroll animate-studio-fade">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span><strong>Mode:</strong> {maskView === 'general' ? 'HD (third-party cloud server)' : maskView === 'combined' ? 'Combined (Standard + HD)' : cutoutData.usedLocalFallback ? 'Standard (on-device)' : 'Standard'}</span>
              <span><strong>Resolution:</strong> {cutoutData.debugInfo.resolutionEffective}</span>
              <span className={cutoutData.debugInfo.usedFallback ? 'text-amber-700 dark:text-amber-400 font-bold' : 'text-emerald-700 dark:text-emerald-400 font-bold'}>
                On-device fallback: {cutoutData.debugInfo.usedFallback ? 'YES' : 'NO'}
              </span>
            </div>

            <button
              type="button"
              onClick={onDownloadRawMask}
              className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-sans text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download cutout mask
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-slate-400">
            <span>
              <strong>Hair soft edge:</strong>{' '}
              <span className="text-slate-900 dark:text-white font-semibold">{cutoutData.debugInfo.hairSoftAlphaCount.toLocaleString()}</span> px
              {' '}({cutoutData.debugInfo.hairRegionPixels > 0 ? ((cutoutData.debugInfo.hairSoftAlphaCount / cutoutData.debugInfo.hairRegionPixels) * 100).toFixed(2) : '0.00'}% of hair box)
            </span>
            <span>
              <strong>Input:</strong> {cutoutData.debugInfo.uploadedFile.type} • {(cutoutData.debugInfo.uploadedFile.sizeBytes / 1024).toFixed(1)} KB • {cutoutData.debugInfo.uploadedFile.width}×{cutoutData.debugInfo.uploadedFile.height}
            </span>
            <span>
              <strong>Output:</strong> {cutoutData.debugInfo.returnedImage.mimeType} • {(cutoutData.debugInfo.returnedImage.sizeBytes / 1024).toFixed(1)} KB • {cutoutData.debugInfo.returnedImage.width}×{cutoutData.debugInfo.returnedImage.height}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-slate-400">
            <span>
              <strong>Engine:</strong>{' '}
              <span data-testid="details-engine-used" className="text-slate-900 dark:text-white font-semibold">
                {cutoutData.debugInfo.engineUsed || (cutoutData.usedLocalFallback ? cutoutData.mattingEngineLabel : 'Cloud HD')}
              </span>
            </span>
            <span>
              <strong>Total time:</strong>{' '}
              <span data-testid="details-total-time" className="text-slate-900 dark:text-white font-semibold">
                {formatDurationMs(cutoutData.debugInfo.totalTimeMs ?? cutoutData.inferenceTimeMs)}
              </span>
            </span>
          </div>

          {cutoutData.debugInfo.stageTimings && cutoutData.debugInfo.stageTimings.length > 0 && (
            <div
              data-testid="details-stage-timings"
              className="p-2 rounded bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 space-y-1"
            >
              <div className="font-sans font-semibold text-slate-800 dark:text-slate-100">Stage timings:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                {cutoutData.debugInfo.stageTimings.map((item, idx) => (
                  <div key={`${idx}-${item.stage}`} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {item.stage}
                      {item.status && item.status !== 'ok' ? ` (${item.status})` : ''}
                      {item.detail ? ` — ${item.detail}` : ''}:
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white shrink-0">
                      {formatDurationMs(item.durationMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {cutoutData.debugInfo.skippedHigherEngines && cutoutData.debugInfo.skippedHigherEngines.length > 0 && (
            <div
              data-testid="details-skipped-engines"
              className="p-2 rounded bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-sans space-y-1"
            >
              <div className="font-semibold">Why better engines were skipped:</div>
              <ul className="list-disc pl-4 space-y-0.5 break-words">
                {cutoutData.debugInfo.skippedHigherEngines.map((reason, idx) => (
                  <li key={`${idx}-${reason.slice(0, 24)}`}>{reason}</li>
                ))}
              </ul>
            </div>
          )}

          {cutoutData.debugInfo.fallbackReason && (
            <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 break-words font-sans">
              <strong>Note:</strong> {sanitizeUserDisplayText(cutoutData.debugInfo.fallbackReason) || 'Cloud processing was unavailable, so on-device Standard mode was used.'}
            </div>
          )}

          {cutoutData.debugInfo.dimensionMismatchWarning && (
            <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 break-words font-sans">
              <strong>Warning:</strong> {sanitizeUserDisplayText(cutoutData.debugInfo.dimensionMismatchWarning)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
