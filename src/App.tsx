import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Columns2,
  Eraser,
  Grid,
  Hand,
  MousePointer2,
  Paintbrush,
  PenTool,
  Redo2,
  SlidersHorizontal,
  Undo2,
  X
} from 'lucide-react';
import { Navbar, STUDIO_STEPS } from './components/Navbar';
import { StudioStepBar } from './components/StudioStepBar';
import { UploadStep } from './components/UploadStep';
import { StudioCanvas } from './components/StudioCanvas';
import { StudioControls } from './components/StudioControls';
import { StudioToolButton } from './components/StudioToolButton';
import { ManualToolPanel } from './components/ManualToolPanel';
import { ManualToolFloatingBar } from './components/ManualToolFloatingBar';
import {
  INITIAL_MANUAL_TOOL_SESSION,
  chooseToolSettings,
  dismissToolSettingsX,
  finishToolSession,
  hasManualSessionStrokes,
  openToolFromUi,
  recordSessionRedo,
  recordSessionReset,
  recordSessionStrokeCommit,
  recordSessionUndo,
  type ManualToolSessionState,
  type ManualToolTab
} from './utils/manualToolFlow';
import { PrintSheetModal } from './components/PrintSheetModal';
import { HdCompareModal } from './components/HdCompareModal';
import { ContentSection } from './components/ContentSection';
import { FaqSection } from './components/FaqSection';
import { BottomCtaBanner } from './components/BottomCtaBanner';
import { UiErrorBoundary } from './components/UiErrorBoundary';
import { computeDesktopStudioLayout } from './utils/waitingUi';
import { lazyWithRetry } from './utils/lazyWithRetry';

const HelpCentreSection = lazyWithRetry(() => import('./components/HelpCentreSection'), 'HelpCentreSection');
const HomeExploreSection = React.lazy(() => import('./components/HomeExploreSection'));
const StudioGuidesSection = React.lazy(() => import('./components/StudioGuidesSection'));

function LazyBelowFold({ children, rootMargin = '320px' }: { children: React.ReactNode; rootMargin?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (visible) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible, rootMargin]);
  return (
    <div ref={hostRef} style={!visible ? { minHeight: '120px' } : undefined}>
      {visible ? children : null}
    </div>
  );
}
import { CountryGuideSection } from './components/CountryGuideSection';
import { Footer } from './components/Footer';
import { InfoPage, type InfoPageType } from './components/Modals';
import { ErrorModal } from './components/ErrorModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  DEFAULT_PEN_SETTINGS,
  buildPenLayerCanvas,
  clonePenStrokes,
  isPenLayerEmpty,
  type PenSettings,
  type PenStroke
} from './utils/penLayer';
import { detectFacesInImage } from './services/faceLandmarker';
import {
  analyzeFaceLightingAndBackground,
  computeAutoCenterTransform,
  computeFaceMetrics,
  DEFAULT_SOFT_LIGHT,
  earsRequiredForPreset,
  evaluateFullPhotoReport,
  isSensitivePhotoPreset,
  type DetectedFaceData,
  type FaceMetrics,
  type FaceModelStatus,
  type SoftLightSettings
} from './utils/faceAnalysis';
import {
  getCountryPageByPath,
  getRedirectPath,
  type CountryPageConfig
} from './utils/countryPages';
import {
  DEFAULT_US_PRESET_ID,
  buildFaqSchemaJson,
  getUsPhotoPresetById,
  resolveActiveUsExportFormat,
  type ExportFormatType,
  type UsPhotoPresetId
} from './utils/usPhotoPresets';
import {
  DEFAULT_UK_PRESET_ID,
  getUkPhotoPresetById,
  resolveActiveUkExportFormat,
  type UkPhotoPresetId
} from './utils/ukPhotoPresets';
import {
  DEFAULT_SAUDI_PRESET_ID,
  getSaudiPhotoPresetById,
  resolveActiveSaudiExportFormat,
  resolveSaudiPresetWithVariants,
  type EmbassySizeChoice,
  type NusukVariant,
  type SaudiPhotoPresetId,
  type SaudiUiLang
} from './utils/saudiPhotoPresets';
import { SaudiTravellerTools } from './components/SaudiTravellerTools';
import { PakistanTravellerTools } from './components/PakistanTravellerTools';
import {
  DEFAULT_PAKISTAN_PRESET_ID,
  getPakistanPhotoPresetById,
  resolveActivePakistanExportFormat,
  type PakistanPhotoPresetId
} from './utils/pakistanPhotoPresets';
import { IndiaSignatureTools } from './components/IndiaSignatureTools';
import {
  DEFAULT_INDIA_PRESET_ID,
  getIndiaPhotoPresetById,
  resolveActiveIndiaExportFormat,
  type IndiaPhotoPresetId
} from './utils/indiaPhotoPresets';
import {
  STUDENT_HUB_COUNTRIES,
  STUDENT_HUB_SEO,
  buildStudentHubFaqSchemaJson
} from './utils/studentHubData';
import {
  buildHubCountryFaqSchemaJson,
  getStudentCountryConfig
} from './utils/studentHubConfigs';

const StudentHubPage = lazyWithRetry(() => import('./components/StudentHubPage'), 'StudentHubPage');
const SharedStudentDashboard = React.lazy(
  () => import('./components/student-hub/SharedStudentDashboard')
);
const LiveCameraCoach = React.lazy(() =>
  import('./components/LiveCameraCoach').then((m) => ({ default: m.LiveCameraCoach }))
);
const PhotoReportPanel = React.lazy(() =>
  import('./components/PhotoReportPanel').then((m) => ({ default: m.PhotoReportPanel }))
);
const BackgroundCompareModal = React.lazy(() =>
  import('./components/BackgroundCompareModal').then((m) => ({ default: m.BackgroundCompareModal }))
);
const TemplatesModal = lazyWithRetry(
  () => import('./components/TemplatesModal').then((m) => ({ default: m.TemplatesModal })),
  'TemplatesModal'
);
const StudioExtrasSection = lazyWithRetry(
  () => import('./components/StudioExtrasSection').then((m) => ({ default: m.StudioExtrasSection })),
  'StudioExtrasSection'
);
import type { FormRulesApplyPatch } from './utils/formRulesParser';
import {
  applySharedPresetSafetyNote,
  describeSharedPreset,
  readSharedPresetFromSearch
} from './utils/sharePreset';
import type { SmartTipItem } from './utils/smartTips';
import type { BackgroundStudioSectionProps } from './components/BackgroundStudioSection';
import {
  DEFAULT_STUDIO_GRADIENT,
  buildBackgroundPreviewOptions,
  isHexAllowedByPolicy,
  loadStoredBackgroundColors,
  pushRecentColorList,
  resolvePresetBackgroundPolicy,
  resolveSolidHexFromState,
  saveStoredBackgroundColors,
  toggleSavedColorList,
  type BackgroundFillMode,
  type BackgroundPreviewOption,
  type PreviewCountOption,
  type StudioGradientConfig
} from './utils/backgroundStudio';
import {
  prewarmBgRemoval,
  probeWebGpuForBiRefNet1024,
  runBiRefNet1024Upgrade,
  runGeneralHD,
  runMattingHR
} from './services/cloudBgRemoval';
import {
  WORKING_COPY_MAX_SIDE,
  computeConstrainedDimensions,
  releaseCanvas,
  resolveSourceDimensionsForOutput,
  shouldUseMobileBudget,
  yieldNextFrame
} from './utils/mobilePerf';
import { extractWorkingCopyPixels } from './utils/pixelWorkerClient';
import {
  runHdUpscale,
  type HdUpscaleProgress,
  type HdUpscaleResult
} from './services/hdUpscaler';
import {
  applyAutoEnhanceAndHdrRgba,
  type HdModelTier,
  type HdResolutionTarget
} from './utils/hdEnhance';
import {
  DEFAULT_BODY_SETTINGS,
  DEFAULT_HAIR_SETTINGS,
  buildStudioCutoutRgba,
  combineMasksByRegion,
  computeSmartCropTransform
} from './utils/maskProcessing';
import { resolveOutputDimensions } from './utils/photoSizes';
import {
  buildFullResCutoutCanvas,
  exportPhotoWithPreset,
  exportSinglePhotoPDF,
  loadImageWithExifFix,
  renderComposedPhoto
} from './utils/imageUtils';
import {
  DEFAULT_BORDER_SETTINGS,
  DEFAULT_NAME_DATE_STRIP,
  DEFAULT_PHOTO_ADJUST,
  DEFAULT_PHOTO_TRANSFORM,
  analyzePhotoQuality,
  hasActiveAdjustments,
  type BorderSettings,
  type NameDateStripSettings,
  type PhotoAdjustSettings,
  type PhotoQualityReport,
  type PhotoTransformSettings
} from './utils/photoEffects';
import { loadStudioPreferences, saveStudioPreferences } from './utils/preferences';
import {
  HD_LIMIT_MESSAGE,
  hasStudioUnsavedEdits,
  isQuotaOrRateLimitError
} from './utils/processingUi';
import {
  DEFAULT_TEMPLATE_LOOK_SLIDERS,
  DEFAULT_TEMPLATE_LOOK_STATE,
  hasActiveTemplateLook,
  type TemplateLookState
} from './utils/templateLooks';
import {
  DEFAULT_BACKGROUND_SLIDERS,
  DEFAULT_TEMPLATE_BACKGROUND_STATE,
  hasActiveTemplateBackground,
  type TemplateBackgroundState
} from './utils/templateBackgrounds';
import {
  DEFAULT_TEMPLATE_FRAME_STATE,
  hasActiveTemplateFrame,
  type TemplateFrameState
} from './utils/templateFrames';
import type {
  BgColorType,
  BodyEdgeSettings,
  ComparisonOverlayMode,
  CropTransform,
  CutoutData,
  DownloadPreset,
  HairBrushSettings,
  HairSettings,
  MaskViewMode,
  PresetSizeId,
  StudioProgress,
  StudioStepId,
  StudioToolMode
} from './types';

const MAX_UNDO_HISTORY = 12;
const THEME_STORAGE_KEY = 'stampsizephoto_theme_v1';

function parseHashPage(): InfoPageType | null {
  if (typeof window === 'undefined') return null;
  const h = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (h === 'about' || h === 'privacy' || h === 'contact' || h === 'terms' || h === 'licences') return h;
  return null;
}

function loadInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* ignore storage errors */
  }
  return 'light';
}

function CheckerIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
      <rect x="1" y="1" width="4.6" height="4.6" rx="0.5" opacity="0.9" />
      <rect x="10.2" y="1" width="4.6" height="4.6" rx="0.5" opacity="0.9" />
      <rect x="5.6" y="5.6" width="4.6" height="4.6" rx="0.5" opacity="0.9" />
      <rect x="1" y="10.2" width="4.6" height="4.6" rx="0.5" opacity="0.9" />
      <rect x="10.2" y="10.2" width="4.6" height="4.6" rx="0.5" opacity="0.9" />
      <rect x="5.6" y="1" width="4.6" height="4.6" rx="0.5" opacity="0.28" />
      <rect x="1" y="5.6" width="4.6" height="4.6" rx="0.5" opacity="0.28" />
      <rect x="10.2" y="5.6" width="4.6" height="4.6" rx="0.5" opacity="0.28" />
      <rect x="5.6" y="10.2" width="4.6" height="4.6" rx="0.5" opacity="0.28" />
    </svg>
  );
}

export function App() {
  const savedPrefs = useMemo(() => loadStudioPreferences(), []);
  const hiddenFileInputRef = useRef<HTMLInputElement | null>(null);
  const studioShellRef = useRef<HTMLDivElement | null>(null);

  const [routePath, setRoutePath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return getRedirectPath(window.location.pathname) ?? window.location.pathname;
  });
  const activeCountryPage: CountryPageConfig | null = useMemo(
    () => getCountryPageByPath(routePath),
    [routePath]
  );
  const isUsPhotoPage = activeCountryPage?.id === 'us-visa';
  const isUkPhotoPage = activeCountryPage?.id === 'uk-visa';
  const isSaudiPhotoPage = activeCountryPage?.id === 'saudi-photo';
  const isPakistanPhotoPage = activeCountryPage?.id === 'pakistan-photo';
  const isIndiaPhotoPage = activeCountryPage?.id === 'india-photo';
  const normalizedHubPath = routePath.replace(/\/+$/, '') || '/';
  const activeHubCountryConfig = useMemo(() => {
    if (!normalizedHubPath.startsWith('/student-hub/')) return null;
    const subSlug = normalizedHubPath.slice('/student-hub/'.length).split('/')[0];
    return getStudentCountryConfig(subSlug);
  }, [normalizedHubPath]);
  const isHubCountryDashboardRoute = activeHubCountryConfig !== null;
  const isStudentHubRoute =
    !isHubCountryDashboardRoute &&
    (normalizedHubPath === '/student-hub' || normalizedHubPath.startsWith('/student-hub/'));
  const plannedHubCountryNotice = useMemo(() => {
    if (!normalizedHubPath.startsWith('/student-hub/') || activeHubCountryConfig) return null;
    const subSlug = normalizedHubPath.slice('/student-hub/'.length).split('/')[0];
    const matched = STUDENT_HUB_COUNTRIES.find((c) => c.slug === subSlug);
    if (matched) {
      return `${matched.name} is scheduled for ${matched.phaseLabel} on the shared 7-tool Student Hub dashboard. Showing Student Hub overview instead.`;
    }
    return 'Country dashboards roll out one by one (USA live now, then UK, Saudi Arabia, India, Pakistan, UAE). Showing Student Hub overview.';
  }, [normalizedHubPath, activeHubCountryConfig]);
  const [dismissedHubNoticePath, setDismissedHubNoticePath] = useState<string | null>(null);
  const [usPresetId, setUsPresetId] = useState<UsPhotoPresetId>(DEFAULT_US_PRESET_ID);
  const [ukPresetId, setUkPresetId] = useState<UkPhotoPresetId>(DEFAULT_UK_PRESET_ID);
  const [saudiPresetId, setSaudiPresetId] = useState<SaudiPhotoPresetId>(DEFAULT_SAUDI_PRESET_ID);
  const [pakistanPresetId, setPakistanPresetId] = useState<PakistanPhotoPresetId>(DEFAULT_PAKISTAN_PRESET_ID);
  const [indiaPresetId, setIndiaPresetId] = useState<IndiaPhotoPresetId>(DEFAULT_INDIA_PRESET_ID);
  const [nusukVariant, setNusukVariant] = useState<NusukVariant>('standard');
  const [embassySize, setEmbassySize] = useState<EmbassySizeChoice>('2x2_in');
  const [saudiLang, setSaudiLang] = useState<SaudiUiLang>('en');
  const activeUsPreset = useMemo(
    () => (isUsPhotoPage ? getUsPhotoPresetById(usPresetId) : null),
    [isUsPhotoPage, usPresetId]
  );
  const activeUkPreset = useMemo(
    () => (isUkPhotoPage ? getUkPhotoPresetById(ukPresetId) : null),
    [isUkPhotoPage, ukPresetId]
  );
  const activeSaudiPreset = useMemo(() => {
    if (!isSaudiPhotoPage) return null;
    const base = getSaudiPhotoPresetById(saudiPresetId);
    return resolveSaudiPresetWithVariants(base, nusukVariant, embassySize);
  }, [isSaudiPhotoPage, saudiPresetId, nusukVariant, embassySize]);
  const activePakistanPreset = useMemo(
    () => (isPakistanPhotoPage ? getPakistanPhotoPresetById(pakistanPresetId) : null),
    [isPakistanPhotoPage, pakistanPresetId]
  );
  const activeIndiaPreset = useMemo(
    () => (isIndiaPhotoPage ? getIndiaPhotoPresetById(indiaPresetId) : null),
    [isIndiaPhotoPage, indiaPresetId]
  );
  const [exportFormat, setExportFormat] = useState<ExportFormatType>('jpg');

  const initialCountryPage = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const p = getRedirectPath(window.location.pathname) ?? window.location.pathname;
    return getCountryPageByPath(p);
  }, []);

  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [activeStep, setActiveStep] = useState<StudioStepId>('upload');
  const [sharedPresetNotice, setSharedPresetNotice] = useState<string[] | null>(null);
  const sharedPresetAppliedRef = useRef(false);
  const tipHighlightTimerRef = useRef<number | null>(null);
  const [showGuides, setShowGuides] = useState(() => Boolean(initialCountryPage));
  const [showCheckerboard, setShowCheckerboard] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [isMobileInline, setIsMobileInline] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const mobileInlineScrollRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileInline(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);
  const [editingEnabled, setEditingEnabled] = useState(() => {
    if (!initialCountryPage) return true;
    if (initialCountryPage.id === 'us-visa') return !getUsPhotoPresetById(DEFAULT_US_PRESET_ID).editingOffByDefault;
    if (initialCountryPage.id === 'uk-visa') return !getUkPhotoPresetById(DEFAULT_UK_PRESET_ID).editingOffByDefault;
    if (initialCountryPage.id === 'saudi-photo') return !getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID).editingOffByDefault;
    if (initialCountryPage.id === 'pakistan-photo') return !getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID).editingOffByDefault;
    if (initialCountryPage.id === 'india-photo') return !getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID).editingOffByDefault;
    return !initialCountryPage.editingOffByDefault;
  });

  const [originalFile, setOriginalFile] = useState<File | Blob | null>(null);
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [originalPixels, setOriginalPixels] = useState<{ data: Uint8ClampedArray; width: number; height: number } | null>(null);
  const [cutoutData, setCutoutData] = useState<CutoutData | null>(null);
  const [maskView, setMaskView] = useState<MaskViewMode>('matting');
  const [comparisonMode, setComparisonMode] = useState<ComparisonOverlayMode>('after');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRunningMaxQuality, setIsRunningMaxQuality] = useState(false);
  const [progress, setProgress] = useState<StudioProgress | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [hdLimitReached, setHdLimitReached] = useState(false);
  const [hdLimitBannerDismissed, setHdLimitBannerDismissed] = useState(false);

  const manualDeltaRef = useRef<Int16Array | null>(null);
  const [deltaVersion, setDeltaVersion] = useState(0);
  const [undoStack, setUndoStack] = useState<Int16Array[]>([]);
  const [redoStack, setRedoStack] = useState<Int16Array[]>([]);

  const [selectedPreset, setSelectedPreset] = useState<PresetSizeId>(() => {
    if (initialCountryPage?.id === 'india-photo') return getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID).presetSizeId;
    if (initialCountryPage?.id === 'pakistan-photo') return getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID).presetSizeId;
    if (initialCountryPage?.id === 'saudi-photo') return getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID).presetSizeId;
    if (initialCountryPage?.id === 'uk-visa') return getUkPhotoPresetById(DEFAULT_UK_PRESET_ID).presetSizeId;
    if (initialCountryPage?.id === 'us-visa') return getUsPhotoPresetById(DEFAULT_US_PRESET_ID).presetSizeId;
    return initialCountryPage?.defaultPreset ?? 'original';
  });
  const [customWidth, setCustomWidth] = useState(
    () =>
      (initialCountryPage?.id === 'india-photo'
        ? getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID).defaultCustomWidth
        : initialCountryPage?.id === 'pakistan-photo'
        ? getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID).defaultCustomWidth
        : initialCountryPage?.id === 'saudi-photo'
        ? getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID).defaultCustomWidth
        : initialCountryPage?.defaultCustomWidth) ??
      savedPrefs.customWidth ??
      35
  );
  const [customHeight, setCustomHeight] = useState(
    () =>
      (initialCountryPage?.id === 'india-photo'
        ? getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID).defaultCustomHeight
        : initialCountryPage?.id === 'pakistan-photo'
        ? getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID).defaultCustomHeight
        : initialCountryPage?.id === 'saudi-photo'
        ? getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID).defaultCustomHeight
        : initialCountryPage?.defaultCustomHeight) ??
      savedPrefs.customHeight ??
      45
  );
  const [customUnit, setCustomUnit] = useState<'mm' | 'cm' | 'inch' | 'px'>(
    () =>
      (initialCountryPage?.id === 'india-photo'
        ? getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID).defaultCustomUnit
        : initialCountryPage?.id === 'pakistan-photo'
        ? getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID).defaultCustomUnit
        : initialCountryPage?.id === 'saudi-photo'
        ? getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID).defaultCustomUnit
        : initialCountryPage?.defaultCustomUnit) ??
      savedPrefs.customUnit ??
      'mm'
  );
  const [bgColor, setBgColor] = useState<BgColorType>(() => {
    if (initialCountryPage?.id === 'india-photo') return getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID).defaultBgColor;
    if (initialCountryPage?.id === 'pakistan-photo') return getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID).defaultBgColor;
    if (initialCountryPage?.id === 'saudi-photo') return getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID).defaultBgColor;
    if (initialCountryPage?.id === 'uk-visa') return getUkPhotoPresetById(DEFAULT_UK_PRESET_ID).defaultBgColor;
    return initialCountryPage?.defaultBgColor ?? 'white';
  });
  const [customColor, setCustomColor] = useState(() => {
    if (initialCountryPage?.id === 'uk-visa') {
      return getUkPhotoPresetById(DEFAULT_UK_PRESET_ID).defaultCustomColor ?? '#EDEDED';
    }
    return '#FFFFFF';
  });
  const [backgroundFillMode, setBackgroundFillMode] = useState<BackgroundFillMode>('solid');
  const [studioGradient, setStudioGradient] = useState<StudioGradientConfig>(() => ({ ...DEFAULT_STUDIO_GRADIENT }));
  const [customBgImage, setCustomBgImage] = useState<HTMLImageElement | null>(null);
  const [customBgImageName, setCustomBgImageName] = useState<string | null>(null);
  const [previewCount, setPreviewCount] = useState<PreviewCountOption>(4);
  const [bgCompareOpen, setBgCompareOpen] = useState(false);
  const [eyedropperActive, setEyedropperActive] = useState(false);
  const [recentBgColors, setRecentBgColors] = useState<string[]>(() => loadStoredBackgroundColors().recent);
  const [savedBgColors, setSavedBgColors] = useState<string[]>(() => loadStoredBackgroundColors().saved);
  const [hairSettings, setHairSettings] = useState<HairSettings>({ ...DEFAULT_HAIR_SETTINGS });
  const [bodySettings, setBodySettings] = useState<BodyEdgeSettings>({ ...DEFAULT_BODY_SETTINGS });
  const [crop, setCrop] = useState<CropTransform>({ centerX: 0.5, centerY: 0.45, zoom: 1.0, rotation: 0 });
  const [toolMode, setToolMode] = useState<StudioToolMode>('frame');
  const [hairBrushSettings, setHairBrushSettings] = useState<HairBrushSettings>({ mode: 'erase-gap', sizePx: 6, hardnessPct: 25, opacityPct: 100 });
  const [penSettings, setPenSettings] = useState<PenSettings>({ ...DEFAULT_PEN_SETTINGS });
  const [penStrokes, setPenStrokes] = useState<PenStroke[]>([]);
  const [penUndoStack, setPenUndoStack] = useState<PenStroke[][]>([[]]);
  const [penRedoStack, setPenRedoStack] = useState<PenStroke[][]>([]);
  const [manualToolSession, setManualToolSession] = useState<ManualToolSessionState>(INITIAL_MANUAL_TOOL_SESSION);
  const activeManualTool = manualToolSession.activeTool;
  const manualToolPanelOpen = Boolean(manualToolSession.activeTool && manualToolSession.panelOpen);
  const floatingToolBarVisible = Boolean(manualToolSession.activeTool && !manualToolSession.panelOpen);
  const hasSessionStrokes = hasManualSessionStrokes(manualToolSession);
  const [splitCompareActive, setSplitCompareActive] = useState(false);
  const [studioViewZoom, setStudioViewZoom] = useState(1);
  const desktopPairRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [desktopPairSize, setDesktopPairSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? Math.max(840, window.innerWidth - 56) : 1224,
    height: typeof window !== 'undefined' ? Math.max(400, window.innerHeight - 64) : 704
  }));

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleToggleSplitCompare = useCallback(() => {
    setSplitCompareActive((prev) => {
      const next = !prev;
      if (next) setComparisonMode('after');
      return next;
    });
  }, []);
  const toolSessionSnapshotRef = useRef<{
    delta: Int16Array | null;
    undoStack: Int16Array[];
    redoStack: Int16Array[];
    penStrokes: PenStroke[];
    penUndoStack: PenStroke[][];
    penRedoStack: PenStroke[][];
    hairBrushSettings: HairBrushSettings;
    penSettings: PenSettings;
  } | null>(null);
  const panelSettingsSnapshotRef = useRef<{
    hairBrushSettings: HairBrushSettings;
    penSettings: PenSettings;
  } | null>(null);
  const [downloadPreset, setDownloadPreset] = useState<DownloadPreset>(() => {
    if (initialCountryPage?.id === 'india-photo') return getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID).defaultDownloadPreset;
    if (initialCountryPage?.id === 'pakistan-photo') return getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID).defaultDownloadPreset;
    if (initialCountryPage?.id === 'saudi-photo') return getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID).defaultDownloadPreset;
    if (initialCountryPage?.id === 'uk-visa') return getUkPhotoPresetById(DEFAULT_UK_PRESET_ID).defaultDownloadPreset;
    if (initialCountryPage?.id === 'us-visa') return getUsPhotoPresetById(DEFAULT_US_PRESET_ID).defaultDownloadPreset;
    return initialCountryPage?.defaultDownloadPreset ?? savedPrefs.downloadPreset ?? 'under_50kb';
  });
  const [customTargetKb, setCustomTargetKb] = useState(() => {
    if (initialCountryPage?.id === 'india-photo') return getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID).defaultTargetKb;
    if (initialCountryPage?.id === 'pakistan-photo') return getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID).defaultTargetKb;
    if (initialCountryPage?.id === 'saudi-photo') return getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID).defaultTargetKb;
    if (initialCountryPage?.id === 'uk-visa') return getUkPhotoPresetById(DEFAULT_UK_PRESET_ID).defaultTargetKb;
    if (initialCountryPage?.id === 'us-visa') return getUsPhotoPresetById(DEFAULT_US_PRESET_ID).defaultTargetKb;
    return initialCountryPage?.defaultTargetKb ?? savedPrefs.customTargetKb ?? 50;
  });

  const [photoAdjust, setPhotoAdjust] = useState<PhotoAdjustSettings>({ ...DEFAULT_PHOTO_ADJUST });
  const [photoTransform, setPhotoTransform] = useState<PhotoTransformSettings>({ ...DEFAULT_PHOTO_TRANSFORM });
  const [softLight, setSoftLight] = useState<SoftLightSettings>({ ...DEFAULT_SOFT_LIGHT });
  const [softLightBeforeAfter, setSoftLightBeforeAfter] = useState(false);
  const [detectedFaces, setDetectedFaces] = useState<DetectedFaceData[]>([]);
  const [faceModelStatus, setFaceModelStatus] = useState<FaceModelStatus>('idle');
  const [faceModelNote, setFaceModelNote] = useState<string | undefined>(undefined);
  const [autoCenterUndo, setAutoCenterUndo] = useState<{ crop: CropTransform; straightenDeg: number } | null>(null);
  const [autoCenterNote, setAutoCenterNote] = useState<string | null>(null);
  const [earsConfirmed, setEarsConfirmed] = useState(false);
  const [photoReportOpen, setPhotoReportOpen] = useState(false);
  const [cameraCoachOpen, setCameraCoachOpen] = useState(false);
  const [border, setBorder] = useState<BorderSettings>({ ...DEFAULT_BORDER_SETTINGS });
  const [nameDateStrip, setNameDateStrip] = useState<NameDateStripSettings>({ ...DEFAULT_NAME_DATE_STRIP });
  const [templateLook, setTemplateLook] = useState<TemplateLookState>(() => ({
    templateId: DEFAULT_TEMPLATE_LOOK_STATE.templateId,
    strength: DEFAULT_TEMPLATE_LOOK_STATE.strength,
    sliders: { ...DEFAULT_TEMPLATE_LOOK_SLIDERS }
  }));
  const [templateBackgroundState, setTemplateBackgroundState] = useState<TemplateBackgroundState>(() => ({
    backgroundId: DEFAULT_TEMPLATE_BACKGROUND_STATE.backgroundId,
    sliders: { ...DEFAULT_BACKGROUND_SLIDERS }
  }));
  const [templateFrameState, setTemplateFrameState] = useState<TemplateFrameState>(() => ({
    ...DEFAULT_TEMPLATE_FRAME_STATE
  }));
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [templateBeforeAfter, setTemplateBeforeAfter] = useState(false);

  const [printSheetOpen, setPrintSheetOpen] = useState(false);
  const [printPhotoCanvas, setPrintPhotoCanvas] = useState<HTMLCanvasElement | null>(null);
  const [activeInfoPage, setActiveInfoPage] = useState<InfoPageType | null>(() => parseHashPage());
  const [appError, setAppError] = useState<{ title: string; message: string; canRetry?: boolean } | null>(null);
  const [estimatedFileInfo, setEstimatedFileInfo] = useState<{ sizeBytes: number; width: number; height: number; downscaled: boolean } | null>(null);
  const [refinedCutoutCanvas, setRefinedCutoutCanvas] = useState<HTMLCanvasElement | null>(null);
  const refinedAlphaRef = useRef<Uint8Array | null>(null);
  const uploadSeqRef = useRef(0);
  const [rawAiCutoutCanvas, setRawAiCutoutCanvas] = useState<HTMLCanvasElement | null>(null);

  // High Resolution Converter (UpscalerJS — lazy loaded only when user clicks Convert)
  const hdAbortRef = useRef<AbortController | null>(null);
  const [hdTier, setHdTier] = useState<HdModelTier>('slim');
  const [hdTarget, setHdTarget] = useState<HdResolutionTarget>('2k');
  const [hdAutoEnhance, setHdAutoEnhance] = useState(false);
  const [hdHdrLook, setHdHdrLook] = useState(0);
  const [hdRunning, setHdRunning] = useState(false);
  const [hdProgress, setHdProgress] = useState<HdUpscaleProgress | null>(null);
  const [hdResult, setHdResult] = useState<HdUpscaleResult | null>(null);
  const [hdBeforeCanvas, setHdBeforeCanvas] = useState<HTMLCanvasElement | null>(null);
  const [hdError, setHdError] = useState<string | null>(null);
  const [hdCompareOpen, setHdCompareOpen] = useState(false);

  const initialCropRef = useRef<CropTransform | null>(null);
  const [savedAfterLastEdit, setSavedAfterLastEdit] = useState(false);
  const [pendingLeavePath, setPendingLeavePath] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* ignore storage errors */
    }
  }, [theme]);

  const [webGpu1024Supported, setWebGpu1024Supported] = useState(false);

  // Quietly pre-warm the background removal session and probe WebGPU 1024 capability
  useEffect(() => {
    let active = true;
    probeWebGpuForBiRefNet1024().then((res) => {
      if (active) setWebGpu1024Supported(res.supported);
    });
    const cleanup = prewarmBgRemoval();
    return () => {
      active = false;
      cleanup?.();
    };
  }, []);

  // Save ONLY last colour, size, and KB choice in localStorage (never photos)
  useEffect(() => {
    saveStudioPreferences({
      bgColor,
      customColor,
      selectedPreset,
      customWidth,
      customHeight,
      customUnit,
      downloadPreset,
      customTargetKb
    });
  }, [bgColor, customColor, selectedPreset, customWidth, customHeight, customUnit, downloadPreset, customTargetKb]);

  useEffect(() => {
    saveStoredBackgroundColors({ recent: recentBgColors, saved: savedBgColors });
  }, [recentBgColors, savedBgColors]);

  useEffect(() => {
    const redirectTo = getRedirectPath(window.location.pathname);
    if (redirectTo) {
      window.history.replaceState(null, '', redirectTo);
      setRoutePath(redirectTo);
    }
    const onHashChange = () => setActiveInfoPage(parseHashPage());
    const onPopState = () => {
      const rawPath = window.location.pathname;
      const redirected = getRedirectPath(rawPath);
      const p = redirected ?? rawPath;
      if (redirected) {
        window.history.replaceState(null, '', redirected);
      }
      setRoutePath(p);
      const cp = getCountryPageByPath(p);
      if (cp) {
        if (cp.id === 'us-visa') {
          const defaultUs = getUsPhotoPresetById(DEFAULT_US_PRESET_ID);
          setUsPresetId(defaultUs.id);
          setSelectedPreset(defaultUs.presetSizeId);
          if (defaultUs.defaultCustomWidth !== undefined) setCustomWidth(defaultUs.defaultCustomWidth);
          if (defaultUs.defaultCustomHeight !== undefined) setCustomHeight(defaultUs.defaultCustomHeight);
          if (defaultUs.defaultCustomUnit !== undefined) setCustomUnit(defaultUs.defaultCustomUnit);
          setBgColor(defaultUs.defaultBgColor);
          setDownloadPreset(defaultUs.defaultDownloadPreset);
          setCustomTargetKb(defaultUs.defaultTargetKb);
          setExportFormat(resolveActiveUsExportFormat(defaultUs, defaultUs.defaultDownloadPreset));
          setEditingEnabled(!defaultUs.editingOffByDefault);
        } else if (cp.id === 'uk-visa') {
          const defaultUk = getUkPhotoPresetById(DEFAULT_UK_PRESET_ID);
          setUkPresetId(defaultUk.id);
          setSelectedPreset(defaultUk.presetSizeId);
          if (defaultUk.defaultCustomWidth !== undefined) setCustomWidth(defaultUk.defaultCustomWidth);
          if (defaultUk.defaultCustomHeight !== undefined) setCustomHeight(defaultUk.defaultCustomHeight);
          if (defaultUk.defaultCustomUnit !== undefined) setCustomUnit(defaultUk.defaultCustomUnit);
          setBgColor(defaultUk.defaultBgColor);
          if (defaultUk.defaultCustomColor) setCustomColor(defaultUk.defaultCustomColor);
          setDownloadPreset(defaultUk.defaultDownloadPreset);
          setCustomTargetKb(defaultUk.defaultTargetKb);
          setExportFormat(resolveActiveUkExportFormat(defaultUk, defaultUk.defaultDownloadPreset));
          setEditingEnabled(!defaultUk.editingOffByDefault);
        } else if (cp.id === 'saudi-photo') {
          const defaultSaudi = getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID);
          setSaudiPresetId(defaultSaudi.id);
          setNusukVariant('standard');
          setEmbassySize('2x2_in');
          setSelectedPreset(defaultSaudi.presetSizeId);
          if (defaultSaudi.defaultCustomWidth !== undefined) setCustomWidth(defaultSaudi.defaultCustomWidth);
          if (defaultSaudi.defaultCustomHeight !== undefined) setCustomHeight(defaultSaudi.defaultCustomHeight);
          if (defaultSaudi.defaultCustomUnit !== undefined) setCustomUnit(defaultSaudi.defaultCustomUnit);
          setBgColor(defaultSaudi.defaultBgColor);
          setDownloadPreset(defaultSaudi.defaultDownloadPreset);
          setCustomTargetKb(defaultSaudi.defaultTargetKb);
          setExportFormat(resolveActiveSaudiExportFormat(defaultSaudi, defaultSaudi.defaultDownloadPreset));
          setEditingEnabled(!defaultSaudi.editingOffByDefault);
        } else if (cp.id === 'pakistan-photo') {
          const defaultPak = getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID);
          setPakistanPresetId(defaultPak.id);
          setSelectedPreset(defaultPak.presetSizeId);
          if (defaultPak.defaultCustomWidth !== undefined) setCustomWidth(defaultPak.defaultCustomWidth);
          if (defaultPak.defaultCustomHeight !== undefined) setCustomHeight(defaultPak.defaultCustomHeight);
          if (defaultPak.defaultCustomUnit !== undefined) setCustomUnit(defaultPak.defaultCustomUnit);
          setBgColor(defaultPak.defaultBgColor);
          setDownloadPreset(defaultPak.defaultDownloadPreset);
          setCustomTargetKb(defaultPak.defaultTargetKb);
          setExportFormat(resolveActivePakistanExportFormat(defaultPak, defaultPak.defaultDownloadPreset));
          setEditingEnabled(!defaultPak.editingOffByDefault);
        } else if (cp.id === 'india-photo') {
          const defaultIndia = getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID);
          setIndiaPresetId(defaultIndia.id);
          setSelectedPreset(defaultIndia.presetSizeId);
          if (defaultIndia.defaultCustomWidth !== undefined) setCustomWidth(defaultIndia.defaultCustomWidth);
          if (defaultIndia.defaultCustomHeight !== undefined) setCustomHeight(defaultIndia.defaultCustomHeight);
          if (defaultIndia.defaultCustomUnit !== undefined) setCustomUnit(defaultIndia.defaultCustomUnit);
          setBgColor(defaultIndia.defaultBgColor);
          setDownloadPreset(defaultIndia.defaultDownloadPreset);
          setCustomTargetKb(defaultIndia.defaultTargetKb);
          setExportFormat(resolveActiveIndiaExportFormat(defaultIndia, defaultIndia.defaultDownloadPreset));
          setEditingEnabled(!defaultIndia.editingOffByDefault);
        } else {
          setSelectedPreset(cp.defaultPreset);
          if (cp.defaultCustomWidth !== undefined) setCustomWidth(cp.defaultCustomWidth);
          if (cp.defaultCustomHeight !== undefined) setCustomHeight(cp.defaultCustomHeight);
          if (cp.defaultCustomUnit !== undefined) setCustomUnit(cp.defaultCustomUnit);
          setBgColor(cp.defaultBgColor);
          setDownloadPreset(cp.defaultDownloadPreset);
          setCustomTargetKb(cp.defaultTargetKb);
          setEditingEnabled(!cp.editingOffByDefault);
        }
        setShowGuides(true);
      } else {
        setSelectedPreset('original');
        setTemplateFrameState({ ...DEFAULT_TEMPLATE_FRAME_STATE });
        setBgColor('white');
        setCustomColor('#FFFFFF');
        setBackgroundFillMode('solid');
        setEditingEnabled(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Sync document title, meta tags, canonical URL, and FAQPage JSON-LD schema per page
  useEffect(() => {
    const defaultTitle = 'Cropzilly — Instant Stamp & ID Photo Studio';
    const defaultDesc =
      'Cropzilly lets you change photo backgrounds, crop exact 300 DPI stamp and passport sizes, and generate print-ready sheets in seconds.';
    const nextTitle = activeHubCountryConfig
      ? activeHubCountryConfig.seo.title
      : isStudentHubRoute
      ? STUDENT_HUB_SEO.title
      : activeCountryPage
      ? activeCountryPage.pageTitle
      : defaultTitle;
    const nextDesc = activeHubCountryConfig
      ? activeHubCountryConfig.seo.description
      : isStudentHubRoute
      ? STUDENT_HUB_SEO.description
      : activeCountryPage
      ? activeCountryPage.metaDescription
      : defaultDesc;
    const nextPath = activeHubCountryConfig
      ? activeHubCountryConfig.seo.path
      : isStudentHubRoute
      ? STUDENT_HUB_SEO.path
      : activeCountryPage
      ? activeCountryPage.path
      : '/';
    const canonicalUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${nextPath}` : nextPath;

    document.title = nextTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', nextDesc);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', nextTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', nextDesc);

    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.rel = 'canonical';
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.href = canonicalUrl;

    let ogUrlEl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (!ogUrlEl) {
      ogUrlEl = document.createElement('meta');
      ogUrlEl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlEl);
    }
    ogUrlEl.content = canonicalUrl;

    const schemaId = 'country-faq-schema';
    let scriptEl = document.getElementById(schemaId) as HTMLScriptElement | null;
    if (activeHubCountryConfig) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = schemaId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = buildHubCountryFaqSchemaJson(activeHubCountryConfig);
    } else if (isStudentHubRoute) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = schemaId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = buildStudentHubFaqSchemaJson();
    } else if (activeCountryPage && activeCountryPage.faqs.length > 0) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = schemaId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = buildFaqSchemaJson(activeCountryPage.faqs);
    } else if (scriptEl) {
      scriptEl.remove();
    }
  }, [activeCountryPage, isStudentHubRoute, activeHubCountryConfig]);

  const resetStudioSession = useCallback(() => {
    hdAbortRef.current?.abort();
    hdAbortRef.current = null;
    setOriginalFile(null);
    setOriginalImage(null);
    setOriginalPixels(null);
    setCutoutData(null);
    setRefinedCutoutCanvas(null);
    setRawAiCutoutCanvas(null);
    manualDeltaRef.current = null;
    setUndoStack([]);
    setRedoStack([]);
    setPenStrokes([]);
    setPenUndoStack([[]]);
    setPenRedoStack([]);
    setManualToolSession(INITIAL_MANUAL_TOOL_SESSION);
    setSplitCompareActive(false);
    setStudioViewZoom(1);
    toolSessionSnapshotRef.current = null;
    panelSettingsSnapshotRef.current = null;
    setCloudError(null);
    setIsProcessing(false);
    setIsRunningMaxQuality(false);
    setProgress(null);
    setHdRunning(false);
    setHdProgress(null);
    setHdResult(null);
    setHdBeforeCanvas(null);
    setHdError(null);
    setHdCompareOpen(false);
    setMobileSheetOpen(false);
    setActiveStep('upload');
    setSoftLight({ ...DEFAULT_SOFT_LIGHT });
    setSoftLightBeforeAfter(false);
    setDetectedFaces([]);
    setFaceModelStatus('idle');
    setFaceModelNote(undefined);
    setAutoCenterUndo(null);
    setAutoCenterNote(null);
    setEarsConfirmed(false);
    setPhotoReportOpen(false);
    setCameraCoachOpen(false);
    setBgCompareOpen(false);
    setEyedropperActive(false);
    setBackgroundFillMode('solid');
    setTemplateLook({
      templateId: null,
      strength: DEFAULT_TEMPLATE_LOOK_STATE.strength,
      sliders: { ...DEFAULT_TEMPLATE_LOOK_SLIDERS }
    });
    setTemplateBackgroundState({
      backgroundId: null,
      sliders: { ...DEFAULT_BACKGROUND_SLIDERS }
    });
    setTemplateFrameState({ ...DEFAULT_TEMPLATE_FRAME_STATE });
    setTemplatesModalOpen(false);
    setTemplateBeforeAfter(false);
    setSavedAfterLastEdit(false);
    initialCropRef.current = null;
  }, []);

  const performNavigate = useCallback((path: string) => {
    const targetPath = getRedirectPath(path) ?? path;
    setPendingLeavePath(null);
    setActiveInfoPage(null);
    resetStudioSession();
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    setRoutePath(targetPath);
    const cp = getCountryPageByPath(targetPath);
    if (cp) {
      if (cp.id === 'us-visa') {
        const defaultUs = getUsPhotoPresetById(DEFAULT_US_PRESET_ID);
        setUsPresetId(defaultUs.id);
        setSelectedPreset(defaultUs.presetSizeId);
        if (defaultUs.defaultCustomWidth !== undefined) setCustomWidth(defaultUs.defaultCustomWidth);
        if (defaultUs.defaultCustomHeight !== undefined) setCustomHeight(defaultUs.defaultCustomHeight);
        if (defaultUs.defaultCustomUnit !== undefined) setCustomUnit(defaultUs.defaultCustomUnit);
        setBgColor(defaultUs.defaultBgColor);
        setDownloadPreset(defaultUs.defaultDownloadPreset);
        setCustomTargetKb(defaultUs.defaultTargetKb);
        setExportFormat(resolveActiveUsExportFormat(defaultUs, defaultUs.defaultDownloadPreset));
        setEditingEnabled(!defaultUs.editingOffByDefault);
      } else if (cp.id === 'uk-visa') {
        const defaultUk = getUkPhotoPresetById(DEFAULT_UK_PRESET_ID);
        setUkPresetId(defaultUk.id);
        setSelectedPreset(defaultUk.presetSizeId);
        if (defaultUk.defaultCustomWidth !== undefined) setCustomWidth(defaultUk.defaultCustomWidth);
        if (defaultUk.defaultCustomHeight !== undefined) setCustomHeight(defaultUk.defaultCustomHeight);
        if (defaultUk.defaultCustomUnit !== undefined) setCustomUnit(defaultUk.defaultCustomUnit);
        setBgColor(defaultUk.defaultBgColor);
        if (defaultUk.defaultCustomColor) setCustomColor(defaultUk.defaultCustomColor);
        setDownloadPreset(defaultUk.defaultDownloadPreset);
        setCustomTargetKb(defaultUk.defaultTargetKb);
        setExportFormat(resolveActiveUkExportFormat(defaultUk, defaultUk.defaultDownloadPreset));
        setEditingEnabled(!defaultUk.editingOffByDefault);
      } else if (cp.id === 'saudi-photo') {
        const defaultSaudi = getSaudiPhotoPresetById(DEFAULT_SAUDI_PRESET_ID);
        setSaudiPresetId(defaultSaudi.id);
        setNusukVariant('standard');
        setEmbassySize('2x2_in');
        setSelectedPreset(defaultSaudi.presetSizeId);
        if (defaultSaudi.defaultCustomWidth !== undefined) setCustomWidth(defaultSaudi.defaultCustomWidth);
        if (defaultSaudi.defaultCustomHeight !== undefined) setCustomHeight(defaultSaudi.defaultCustomHeight);
        if (defaultSaudi.defaultCustomUnit !== undefined) setCustomUnit(defaultSaudi.defaultCustomUnit);
        setBgColor(defaultSaudi.defaultBgColor);
        setDownloadPreset(defaultSaudi.defaultDownloadPreset);
        setCustomTargetKb(defaultSaudi.defaultTargetKb);
        setExportFormat(resolveActiveSaudiExportFormat(defaultSaudi, defaultSaudi.defaultDownloadPreset));
        setEditingEnabled(!defaultSaudi.editingOffByDefault);
      } else if (cp.id === 'pakistan-photo') {
        const defaultPak = getPakistanPhotoPresetById(DEFAULT_PAKISTAN_PRESET_ID);
        setPakistanPresetId(defaultPak.id);
        setSelectedPreset(defaultPak.presetSizeId);
        if (defaultPak.defaultCustomWidth !== undefined) setCustomWidth(defaultPak.defaultCustomWidth);
        if (defaultPak.defaultCustomHeight !== undefined) setCustomHeight(defaultPak.defaultCustomHeight);
        if (defaultPak.defaultCustomUnit !== undefined) setCustomUnit(defaultPak.defaultCustomUnit);
        setBgColor(defaultPak.defaultBgColor);
        setDownloadPreset(defaultPak.defaultDownloadPreset);
        setCustomTargetKb(defaultPak.defaultTargetKb);
        setExportFormat(resolveActivePakistanExportFormat(defaultPak, defaultPak.defaultDownloadPreset));
        setEditingEnabled(!defaultPak.editingOffByDefault);
      } else if (cp.id === 'india-photo') {
        const defaultIndia = getIndiaPhotoPresetById(DEFAULT_INDIA_PRESET_ID);
        setIndiaPresetId(defaultIndia.id);
        setSelectedPreset(defaultIndia.presetSizeId);
        if (defaultIndia.defaultCustomWidth !== undefined) setCustomWidth(defaultIndia.defaultCustomWidth);
        if (defaultIndia.defaultCustomHeight !== undefined) setCustomHeight(defaultIndia.defaultCustomHeight);
        if (defaultIndia.defaultCustomUnit !== undefined) setCustomUnit(defaultIndia.defaultCustomUnit);
        setBgColor(defaultIndia.defaultBgColor);
        setDownloadPreset(defaultIndia.defaultDownloadPreset);
        setCustomTargetKb(defaultIndia.defaultTargetKb);
        setExportFormat(resolveActiveIndiaExportFormat(defaultIndia, defaultIndia.defaultDownloadPreset));
        setEditingEnabled(!defaultIndia.editingOffByDefault);
      } else {
        setSelectedPreset(cp.defaultPreset);
        if (cp.defaultCustomWidth !== undefined) setCustomWidth(cp.defaultCustomWidth);
        if (cp.defaultCustomHeight !== undefined) setCustomHeight(cp.defaultCustomHeight);
        if (cp.defaultCustomUnit !== undefined) setCustomUnit(cp.defaultCustomUnit);
        setBgColor(cp.defaultBgColor);
        setDownloadPreset(cp.defaultDownloadPreset);
        setCustomTargetKb(cp.defaultTargetKb);
        setEditingEnabled(!cp.editingOffByDefault);
      }
      setShowGuides(true);
    } else {
      setSelectedPreset('original');
      setTemplateFrameState({ ...DEFAULT_TEMPLATE_FRAME_STATE });
      setBgColor('white');
      setCustomColor('#FFFFFF');
      setBackgroundFillMode('solid');
      setEditingEnabled(true);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [resetStudioSession]);

  const navigateInfoPage = (page: InfoPageType | null) => {
    setActiveInfoPage(page);
    if (page) {
      window.location.hash = `#/${page}`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (window.location.hash.startsWith('#/')) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
  };

  const handleStepChange = (step: StudioStepId) => {
    setActiveStep(step);
    if (activeInfoPage) navigateInfoPage(null);
    if (window.innerWidth < 768) {
      setMobileSheetOpen(false);
      // Tapping a step on mobile swaps inline settings directly (exits Erase/Restore/Pen session).
      if (activeManualTool) {
        toolSessionSnapshotRef.current = null;
        panelSettingsSnapshotRef.current = null;
        setManualToolSession(finishToolSession());
        setToolMode('frame');
      }
      if (mobileInlineScrollRef.current) mobileInlineScrollRef.current.scrollTop = 0;
      return;
    }
    if (originalImage && window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  };

  const activeBaseAlpha = useMemo<Uint8Array | null>(() => {
    if (!cutoutData) return null;
    if (maskView === 'general' && cutoutData.generalAlpha) return cutoutData.generalAlpha;
    if (maskView === 'combined' && cutoutData.combinedAlpha) return cutoutData.combinedAlpha;
    return cutoutData.mattingAlpha;
  }, [cutoutData, maskView]);

  const outputDims = useMemo(() => {
    const src = resolveSourceDimensionsForOutput(originalImage, cutoutData);
    return resolveOutputDimensions(selectedPreset, src.width, src.height, customWidth, customHeight, customUnit);
  }, [selectedPreset, cutoutData, originalImage, customWidth, customHeight, customUnit]);

  const qualityReport = useMemo<PhotoQualityReport | null>(() => {
    if (!originalPixels) return null;
    return analyzePhotoQuality(
      originalPixels.data,
      originalPixels.width,
      originalPixels.height,
      outputDims.widthPx,
      outputDims.heightPx
    );
  }, [originalPixels, outputDims.widthPx, outputDims.heightPx]);

  const uploadedFileMeta = useMemo(() => {
    if (!originalFile || !originalImage) return null;
    return {
      width: originalImage.naturalWidth || originalImage.width,
      height: originalImage.naturalHeight || originalImage.height,
      sizeBytes: originalFile.size,
      type: originalFile.type || 'image'
    };
  }, [originalFile, originalImage]);

  const faceMetrics = useMemo<FaceMetrics | null>(() => {
    try {
      if (!originalImage || detectedFaces.length !== 1) return null;
      const w = originalImage.naturalWidth || originalImage.width;
      const h = originalImage.naturalHeight || originalImage.height;
      return computeFaceMetrics(detectedFaces[0], w, h);
    } catch {
      return null;
    }
  }, [originalImage, detectedFaces]);

  const lightingAnalysis = useMemo(() => {
    try {
      if (!originalPixels) return null;
      return analyzeFaceLightingAndBackground(
        originalPixels.data,
        originalPixels.width,
        originalPixels.height,
        faceMetrics
      );
    } catch {
      return null;
    }
  }, [originalPixels, faceMetrics]);

  const penLayerDims = useMemo(() => {
    if (cutoutData) return { width: cutoutData.width, height: cutoutData.height };
    if (originalImage) {
      return {
        width: originalImage.naturalWidth || originalImage.width || 1,
        height: originalImage.naturalHeight || originalImage.height || 1
      };
    }
    return null;
  }, [cutoutData, originalImage]);

  const penLayerCanvas = useMemo(() => {
    if (!penLayerDims || isPenLayerEmpty(penStrokes)) return null;
    return buildPenLayerCanvas(penStrokes, penLayerDims.width, penLayerDims.height);
  }, [penLayerDims, penStrokes]);

  const composeExtras = useMemo(
    () => ({
      photoAdjust,
      photoTransform,
      softLight,
      faceMetrics,
      border,
      nameDateStrip,
      backgroundFillMode,
      studioGradient,
      customBgImage,
      templateLook,
      templateBackgroundState,
      templateFrameState,
      penLayerCanvas
    }),
    [
      photoAdjust,
      photoTransform,
      softLight,
      faceMetrics,
      border,
      nameDateStrip,
      backgroundFillMode,
      studioGradient,
      customBgImage,
      templateLook,
      templateBackgroundState,
      templateFrameState,
      penLayerCanvas
    ]
  );

  const processingTokenRef = useRef(0);
  const processingAbortRef = useRef<AbortController | null>(null);

  const handleCancelProcessing = useCallback(() => {
    processingTokenRef.current += 1;
    processingAbortRef.current?.abort();
    processingAbortRef.current = null;
    setIsProcessing(false);
    setIsRunningMaxQuality(false);
    setProgress(null);
  }, []);

  const executeMattingHR = useCallback(async (file: File | Blob, imgEl: HTMLImageElement, presetOverride?: PresetSizeId) => {
    const token = ++processingTokenRef.current;
    processingAbortRef.current?.abort();
    const controller = new AbortController();
    processingAbortRef.current = controller;
    const effectivePreset = presetOverride ?? selectedPreset;
    setIsProcessing(true);
    setCloudError(null);
    setProgress({ stage: 'uploading', label: 'Working...' });
    await yieldNextFrame();
    try {
      const result = await runMattingHR(
        file,
        imgEl,
        (stage) => {
          if (processingTokenRef.current === token) setProgress(stage);
        },
        { signal: controller.signal }
      );
      if (processingTokenRef.current !== token) return;
      const emptyDelta = new Int16Array(result.width * result.height);
      manualDeltaRef.current = emptyDelta;
      setUndoStack([new Int16Array(emptyDelta)]);
      setRedoStack([]);
      setCutoutData(result);
      setMaskView('matting');
      setComparisonMode('after');
      setDeltaVersion((v) => v + 1);
      const src = resolveSourceDimensionsForOutput(imgEl, result);
      const dims = resolveOutputDimensions(effectivePreset, src.width, src.height, customWidth, customHeight, customUnit);
      const nextCrop = activeUkPreset?.noManualCrop
        ? { centerX: 0.5, centerY: 0.5, zoom: 1.0, rotation: 0 }
        : computeSmartCropTransform(result.mattingAlpha, result.width, result.height, dims.widthPx, dims.heightPx, effectivePreset === 'original');
      initialCropRef.current = { ...nextCrop };
      setCrop(nextCrop);
      setSavedAfterLastEdit(false);
    } catch (err) {
      if (processingTokenRef.current !== token) return;
      if (err instanceof Error && err.name === 'AbortError') return;
      if (isQuotaOrRateLimitError(err)) {
        setHdLimitReached(true);
        setHdLimitBannerDismissed(false);
        setCloudError(HD_LIMIT_MESSAGE);
      } else {
        setCloudError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      if (processingAbortRef.current === controller) {
        processingAbortRef.current = null;
      }
      if (processingTokenRef.current === token) {
        setIsProcessing(false);
        setProgress(null);
      }
    }
  }, [selectedPreset, customWidth, customHeight, customUnit, activeUkPreset?.noManualCrop]);

  const handleRunBetterHair1024 = useCallback(async () => {
    if (!originalFile || !originalImage || isProcessing || isRunningMaxQuality || !webGpu1024Supported) return;
    const token = ++processingTokenRef.current;
    processingAbortRef.current?.abort();
    const controller = new AbortController();
    processingAbortRef.current = controller;
    setIsProcessing(true);
    setCloudError(null);
    setProgress({
      stage: 'extracting',
      label: 'Loading BiRefNet 1024 (on-device WebGPU)...',
      detail: 'Preparing high-detail hair cutout (1024×1024)',
      percent: 2
    });
    await yieldNextFrame();
    try {
      const result = await runBiRefNet1024Upgrade(
        originalFile,
        originalImage,
        (stage) => {
          if (processingTokenRef.current === token) setProgress(stage);
        },
        controller.signal
      );
      if (processingTokenRef.current !== token) return;
      const emptyDelta = new Int16Array(result.width * result.height);
      manualDeltaRef.current = emptyDelta;
      setUndoStack([new Int16Array(emptyDelta)]);
      setRedoStack([]);
      setCutoutData(result);
      setMaskView('matting');
      setComparisonMode('after');
      setDeltaVersion((v) => v + 1);
      setSavedAfterLastEdit(false);
    } catch (err) {
      if (processingTokenRef.current !== token) return;
      // Keep the existing cutout silently without showing an error banner on cancel/timeout/failure.
      if (!(err instanceof Error && err.name === 'AbortError')) {
        console.warn('[Cropzilly AI Debug] BiRefNet 1024 opt-in upgrade skipped; keeping existing cutout:', err);
      }
    } finally {
      if (processingAbortRef.current === controller) {
        processingAbortRef.current = null;
      }
      if (processingTokenRef.current === token) {
        setIsProcessing(false);
        setProgress(null);
      }
    }
  }, [originalFile, originalImage, isProcessing, isRunningMaxQuality, webGpu1024Supported]);

  const handleRunMaxQuality = useCallback(async () => {
    if (!originalFile || !cutoutData || isRunningMaxQuality || hdLimitReached) return;
    const token = ++processingTokenRef.current;
    setIsRunningMaxQuality(true);
    setCloudError(null);
    setProgress({ stage: 'uploading', label: 'Preparing HD (third-party cloud server)...' });
    await yieldNextFrame();
    try {
      const { generalAlpha, engineLabel } = await runGeneralHD(originalFile, cutoutData.width, cutoutData.height, (stage) => {
        if (processingTokenRef.current === token) setProgress(stage);
      }, originalImage);
      if (processingTokenRef.current !== token) return;
      const combinedAlpha = combineMasksByRegion(cutoutData.mattingAlpha, generalAlpha, cutoutData.hairRegionMask, cutoutData.width, cutoutData.height);
      setCutoutData((prev) => prev ? { ...prev, generalAlpha, combinedAlpha, generalEngineLabel: engineLabel } : prev);
      setMaskView('combined');
    } catch (err) {
      if (processingTokenRef.current !== token) return;
      if (isQuotaOrRateLimitError(err)) {
        setHdLimitReached(true);
        setHdLimitBannerDismissed(false);
        setMaskView('matting');
      } else {
        setCloudError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      if (processingTokenRef.current === token) {
        setIsRunningMaxQuality(false);
        setProgress(null);
      }
    }
  }, [originalFile, originalImage, cutoutData, isRunningMaxQuality, hdLimitReached]);

  useEffect(() => {
    if (!cutoutData || !activeBaseAlpha) { setRawAiCutoutCanvas(null); return; }
    const canvas = document.createElement('canvas');
    canvas.width = cutoutData.width;
    canvas.height = cutoutData.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const baseRgb = maskView === 'matting' && cutoutData.modelCutoutRgba ? cutoutData.modelCutoutRgba : cutoutData.origRgba;
      const imgData = new ImageData(new Uint8ClampedArray(baseRgb), cutoutData.width, cutoutData.height);
      for (let i = 0; i < cutoutData.width * cutoutData.height; i++) imgData.data[i * 4 + 3] = activeBaseAlpha[i];
      ctx.putImageData(imgData, 0, 0);
      setRawAiCutoutCanvas(canvas);
    }
  }, [cutoutData, activeBaseAlpha, maskView]);

  useEffect(() => {
    if (!cutoutData || !activeBaseAlpha) {
      refinedAlphaRef.current = null;
      setRefinedCutoutCanvas(null);
      return;
    }
    const timer = window.setTimeout(() => {
      const baseRgb = maskView === 'matting' && cutoutData.modelCutoutRgba ? cutoutData.modelCutoutRgba : cutoutData.origRgba;
      const { rgba, refinedAlpha } = buildStudioCutoutRgba(baseRgb, activeBaseAlpha, cutoutData.hairRegionMask, manualDeltaRef.current, cutoutData.width, cutoutData.height, hairSettings, bodySettings);
      refinedAlphaRef.current = refinedAlpha;
      const canvas = document.createElement('canvas');
      canvas.width = cutoutData.width;
      canvas.height = cutoutData.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), cutoutData.width, cutoutData.height), 0, 0);
        setRefinedCutoutCanvas(canvas);
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [cutoutData, activeBaseAlpha, maskView, hairSettings, bodySettings, deltaVersion]);

  // Capped working-copy canvas (<= 1600px) for fast on-screen previews without freezing upload;
  // full-resolution exports always draw directly from the untouched originalImage.
  const originalExportCanvas = useMemo<HTMLCanvasElement | null>(() => {
    if (!originalImage) return null;
    const natW = originalImage.naturalWidth || originalImage.width;
    const natH = originalImage.naturalHeight || originalImage.height;
    const dims = computeConstrainedDimensions(natW, natH, WORKING_COPY_MAX_SIDE);
    const c = document.createElement('canvas');
    c.width = dims.width;
    c.height = dims.height;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(originalImage, 0, 0, dims.width, dims.height);
    }
    return c;
  }, [originalImage]);

  const effectiveEditingOffDefault = activeUsPreset
    ? activeUsPreset.editingOffByDefault
    : activeUkPreset
    ? activeUkPreset.editingOffByDefault
    : activeSaudiPreset
    ? activeSaudiPreset.editingOffByDefault
    : activePakistanPreset
    ? activePakistanPreset.editingOffByDefault
    : activeIndiaPreset
    ? activeIndiaPreset.editingOffByDefault
    : Boolean(activeCountryPage?.editingOffByDefault);
  const activeExportSourceCanvas = editingEnabled
    ? refinedCutoutCanvas ?? (effectiveEditingOffDefault ? originalExportCanvas : null)
    : originalExportCanvas;

  const activePresetIdForRules =
    activeUsPreset?.id ??
    activeUkPreset?.id ??
    activeSaudiPreset?.id ??
    activePakistanPreset?.id ??
    activeIndiaPreset?.id ??
    selectedPreset;

  const isSensitivePreset = useMemo(
    () =>
      isSensitivePhotoPreset({
        effectiveEditingOffDefault,
        countryPageId: activeCountryPage?.id ?? null,
        presetId: activePresetIdForRules
      }),
    [effectiveEditingOffDefault, activeCountryPage?.id, activePresetIdForRules]
  );

  const earsRequired = useMemo(
    () =>
      earsRequiredForPreset({
        effectiveEditingOffDefault,
        countryPageId: activeCountryPage?.id ?? null,
        presetId: activePresetIdForRules
      }),
    [effectiveEditingOffDefault, activeCountryPage?.id, activePresetIdForRules]
  );

  const fullPhotoReport = useMemo(() => {
    try {
      if (!originalImage) return null;
      const w = originalImage.naturalWidth || originalImage.width;
      const h = originalImage.naturalHeight || originalImage.height;
      return evaluateFullPhotoReport({
        sourceWidth: w,
        sourceHeight: h,
        targetWidth: outputDims.widthPx,
        targetHeight: outputDims.heightPx,
        faces: detectedFaces,
        faceMetrics,
        qualityReport,
        lighting: lightingAnalysis,
        crop,
        straightenDeg: photoTransform.straightenDeg,
        guide: activeCountryPage?.guide ?? null,
        earsRequired,
        earsConfirmed,
        modelStatus: faceModelStatus,
        modelNote: faceModelNote
      });
    } catch {
      return null;
    }
  }, [
    originalImage,
    outputDims.widthPx,
    outputDims.heightPx,
    detectedFaces,
    faceMetrics,
    qualityReport,
    lightingAnalysis,
    crop,
    photoTransform.straightenDeg,
    activeCountryPage?.guide,
    earsRequired,
    earsConfirmed,
    faceModelStatus,
    faceModelNote
  ]);

  const hasEditsApplied = useMemo(() => {
    if (editingEnabled && cutoutData) return true;
    if (softLight.enabled && softLight.strength > 0) return true;
    if (hasActiveAdjustments(photoAdjust)) return true;
    if (border.style !== 'none') return true;
    if (nameDateStrip.enabled) return true;
    const expectedBg =
      activeUsPreset?.defaultBgColor ??
      activeUkPreset?.defaultBgColor ??
      activeSaudiPreset?.defaultBgColor ??
      activePakistanPreset?.defaultBgColor ??
      activeIndiaPreset?.defaultBgColor ??
      activeCountryPage?.defaultBgColor;
    if (activeCountryPage && expectedBg && bgColor !== expectedBg) return true;
    if (backgroundFillMode !== 'solid') return true;
    if (hasActiveTemplateLook(templateLook)) return true;
    if (hasActiveTemplateBackground(templateBackgroundState)) return true;
    if (hasActiveTemplateFrame(templateFrameState)) return true;
    if (!isPenLayerEmpty(penStrokes)) return true;
    return false;
  }, [editingEnabled, cutoutData, softLight, photoAdjust, border.style, nameDateStrip.enabled, activeCountryPage, activeUsPreset, activeUkPreset, activeSaudiPreset, activePakistanPreset, activeIndiaPreset, bgColor, backgroundFillMode, templateLook, templateBackgroundState, templateFrameState, penStrokes]);

  const bgPolicy = useMemo(
    () =>
      resolvePresetBackgroundPolicy({
        countryPageId: activeCountryPage?.id ?? null,
        usPresetId: isUsPhotoPage ? usPresetId : null,
        ukPresetId: isUkPhotoPage ? ukPresetId : null,
        saudiPresetId: isSaudiPhotoPage ? saudiPresetId : null,
        pakistanPresetId: isPakistanPhotoPage ? pakistanPresetId : null,
        indiaPresetId: isIndiaPhotoPage ? indiaPresetId : null,
        effectiveEditingOffDefault
      }),
    [
      activeCountryPage?.id,
      isUsPhotoPage,
      usPresetId,
      isUkPhotoPage,
      ukPresetId,
      isSaudiPhotoPage,
      saudiPresetId,
      isPakistanPhotoPage,
      pakistanPresetId,
      isIndiaPhotoPage,
      indiaPresetId,
      effectiveEditingOffDefault
    ]
  );

  useEffect(() => {
    if (sharedPresetAppliedRef.current || typeof window === 'undefined') return;
    const shared = readSharedPresetFromSearch(window.location.search);
    if (!shared) return;
    sharedPresetAppliedRef.current = true;
    setSelectedPreset(shared.p);
    if (shared.p === 'custom' && typeof shared.w === 'number' && typeof shared.h === 'number' && shared.u) {
      setCustomWidth(shared.w);
      setCustomHeight(shared.h);
      setCustomUnit(shared.u);
    }
    if (shared.f) {
      setExportFormat(shared.f);
    }
    if (typeof shared.kb === 'number') {
      setDownloadPreset('custom_kb');
      setCustomTargetKb(shared.kb);
    }
    if (shared.bg && !bgPolicy.isStrictOfficial) {
      setBackgroundFillMode('solid');
      if (shared.bg === 'custom' && shared.hex) {
        setCustomColor(shared.hex);
        setBgColor('custom');
      } else {
        setBgColor(shared.bg);
      }
    }
    const desc = describeSharedPreset(shared);
    const notes = [`Size: ${desc.size}`, `KB: ${desc.kb}`, `Format: ${desc.format}`, `BG: ${desc.background}`];
    const safety = applySharedPresetSafetyNote(bgPolicy, shared);
    if (safety) notes.push(safety);
    setSharedPresetNotice(notes);
  }, [bgPolicy]);

  useEffect(() => {
    return () => {
      if (tipHighlightTimerRef.current) {
        window.clearTimeout(tipHighlightTimerRef.current);
      }
    };
  }, []);

  const bgPreviewOptions = useMemo(
    () =>
      buildBackgroundPreviewOptions({
        policy: bgPolicy,
        previewCount,
        savedColors: savedBgColors,
        recentColors: recentBgColors,
        gradientConfig: studioGradient,
        hasCustomImage: Boolean(customBgImage)
      }),
    [bgPolicy, previewCount, savedBgColors, recentBgColors, studioGradient, customBgImage]
  );

  useEffect(() => {
    if (!bgPolicy.isStrictOfficial) return;
    if (backgroundFillMode !== 'solid') setBackgroundFillMode('solid');
    if (eyedropperActive) setEyedropperActive(false);
    const curHex = resolveSolidHexFromState(bgColor, customColor);
    if (!isHexAllowedByPolicy(curHex, bgPolicy)) {
      const firstHex = bgPolicy.allowedSolidHexes?.[0] ?? '#FFFFFF';
      if (firstHex === '#FFFFFF') {
        setBgColor('white');
      } else {
        setCustomColor(firstHex);
        setBgColor('custom');
      }
    }
  }, [bgPolicy, backgroundFillMode, eyedropperActive, bgColor, customColor]);

  useEffect(() => {
    if (activeStep !== 'background' && eyedropperActive) {
      setEyedropperActive(false);
    }
  }, [activeStep, eyedropperActive]);

  const handleApplySolidHex = useCallback(
    (hex: string) => {
      if (!isHexAllowedByPolicy(hex, bgPolicy)) return;
      setEyedropperActive(false);
      setBackgroundFillMode('solid');
      if (hex === '#FFFFFF') setBgColor('white');
      else if (hex === '#D6EAF8') setBgColor('lightblue');
      else if (hex === '#2563EB') setBgColor('blue');
      else if (hex === '#DC2626') setBgColor('red');
      else if (hex === '#F8B4B4') setBgColor('pink');
      else {
        setCustomColor(hex);
        setBgColor('custom');
      }
      if (!bgPolicy.isStrictOfficial) {
        setRecentBgColors((prev) => pushRecentColorList(prev, hex));
      }
    },
    [bgPolicy]
  );

  const handleSelectBgPreviewOption = useCallback(
    (opt: BackgroundPreviewOption) => {
      setEyedropperActive(false);
      if (opt.mode === 'gradient') {
        if (!bgPolicy.allowGradient) return;
        if (opt.gradient) setStudioGradient(opt.gradient);
        setBackgroundFillMode('gradient');
        return;
      }
      if (opt.mode === 'image') {
        if (!bgPolicy.allowCustomImage) return;
        setBackgroundFillMode('image');
        return;
      }
      if (opt.bgColorType === 'transparent') {
        if (bgPolicy.isStrictOfficial) return;
        setBackgroundFillMode('solid');
        setBgColor('transparent');
        return;
      }
      if (!opt.hex || !isHexAllowedByPolicy(opt.hex, bgPolicy)) return;
      setBackgroundFillMode('solid');
      if (opt.bgColorType === 'custom') {
        setCustomColor(opt.hex);
        setBgColor('custom');
      } else {
        setBgColor(opt.bgColorType);
      }
      if (!bgPolicy.isStrictOfficial) {
        setRecentBgColors((prev) => pushRecentColorList(prev, opt.hex!));
      }
    },
    [bgPolicy]
  );

  const hasUnsavedEdits = useMemo(() => {
    const baseCrop = initialCropRef.current;
    const cropMoved = Boolean(
      baseCrop &&
        (Math.abs(crop.centerX - baseCrop.centerX) > 0.002 ||
          Math.abs(crop.centerY - baseCrop.centerY) > 0.002 ||
          Math.abs(crop.zoom - baseCrop.zoom) > 0.005 ||
          Math.abs(crop.rotation - baseCrop.rotation) > 0.1)
    );
    const hasRotateOrStraighten =
      photoTransform.rotateDeg !== 0 ||
      photoTransform.flipX ||
      Math.abs(photoTransform.straightenDeg) > 0.05;

    return hasStudioUnsavedEdits({
      hasPhoto: Boolean(originalImage),
      savedAfterLastEdit,
      hasCutout: Boolean(cutoutData),
      hasManualBrushStrokes: undoStack.length > 1,
      hasEditsApplied,
      cropMoved,
      hasRotateOrStraighten
    });
  }, [originalImage, savedAfterLastEdit, cutoutData, undoStack.length, hasEditsApplied, crop, photoTransform]);

  useEffect(() => {
    if (isSensitivePreset) {
      setSoftLight({ ...DEFAULT_SOFT_LIGHT });
      setSoftLightBeforeAfter(false);
      setTemplateLook({
        templateId: null,
        strength: DEFAULT_TEMPLATE_LOOK_STATE.strength,
        sliders: { ...DEFAULT_TEMPLATE_LOOK_SLIDERS }
      });
      setTemplateBackgroundState({
        backgroundId: null,
        sliders: { ...DEFAULT_BACKGROUND_SLIDERS }
      });
      setTemplateFrameState({ ...DEFAULT_TEMPLATE_FRAME_STATE });
      setTemplatesModalOpen(false);
      setTemplateBeforeAfter(false);
    }
  }, [isSensitivePreset, activePresetIdForRules]);

  useEffect(() => {
    setSavedAfterLastEdit(false);
  }, [cutoutData, bgColor, customColor, backgroundFillMode, studioGradient, customBgImage, selectedPreset, customWidth, customHeight, customUnit, hairSettings, bodySettings, crop, photoAdjust, photoTransform, softLight, border, nameDateStrip, templateLook, templateBackgroundState, templateFrameState, penStrokes, deltaVersion]);

  useEffect(() => {
    if (!hasUnsavedEdits) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedEdits]);

  const navigateRoute = useCallback((path: string) => {
    if (hasUnsavedEdits) {
      setPendingLeavePath(path);
      return;
    }
    performNavigate(path);
  }, [hasUnsavedEdits, performNavigate]);

  useEffect(() => {
    if (!activeExportSourceCanvas) { setEstimatedFileInfo(null); return; }
    const timer = window.setTimeout(async () => {
      const transparentAllowed =
        downloadPreset === 'high_png' || downloadPreset === 'std_webp';
      const composed = renderComposedPhoto(
        activeExportSourceCanvas,
        bgColor,
        customColor,
        crop,
        outputDims.widthPx,
        outputDims.heightPx,
        !transparentAllowed,
        composeExtras
      );
      try {
        const preview = await exportPhotoWithPreset(composed, downloadPreset, customTargetKb, {
          blobOnly: true
        });
        setEstimatedFileInfo({
          sizeBytes: preview.sizeBytes,
          width: preview.width,
          height: preview.height,
          downscaled: preview.downscaled
        });
      } finally {
        releaseCanvas(composed);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [activeExportSourceCanvas, bgColor, customColor, crop, outputDims, downloadPreset, customTargetKb, composeExtras]);

  const handleImageLoaded = (imgEl: HTMLImageElement, file: File | Blob) => {
    const seq = ++uploadSeqRef.current;
    navigateInfoPage(null);
    setOriginalFile(file);
    setOriginalImage(imgEl);
    setOriginalPixels(null);
    setActiveStep('background');
    setMobileSheetOpen(false);
    // Extract <= 1600px working copy off the main thread (Web Worker + OffscreenCanvas)
    // so the photo shows immediately without blocking on a full-resolution getImageData.
    void extractWorkingCopyPixels(imgEl, file, WORKING_COPY_MAX_SIDE)
      .then((pixels) => {
        if (uploadSeqRef.current === seq) {
          setOriginalPixels(pixels);
        }
      })
      .catch(() => {
        if (uploadSeqRef.current === seq) {
          setOriginalPixels(null);
        }
      });

    setCutoutData(null);
    setRefinedCutoutCanvas(null);
    setRawAiCutoutCanvas(null);
    manualDeltaRef.current = null;
    refinedAlphaRef.current = null;
    setUndoStack([]);
    setRedoStack([]);
    setPenStrokes([]);
    setPenUndoStack([[]]);
    setPenRedoStack([]);
    setManualToolSession(INITIAL_MANUAL_TOOL_SESSION);
    setSplitCompareActive(false);
    setStudioViewZoom(1);
    toolSessionSnapshotRef.current = null;
    panelSettingsSnapshotRef.current = null;
    setCloudError(null);
    setMaskView('matting');
    setComparisonMode('after');
    setToolMode('frame');
    setHairSettings({ ...DEFAULT_HAIR_SETTINGS });
    setBodySettings({ ...DEFAULT_BODY_SETTINGS });
    setPhotoAdjust({ ...DEFAULT_PHOTO_ADJUST });
    setPhotoTransform({ ...DEFAULT_PHOTO_TRANSFORM });
    setSoftLight({ ...DEFAULT_SOFT_LIGHT });
    setSoftLightBeforeAfter(false);
    setDetectedFaces([]);
    setAutoCenterUndo(null);
    setAutoCenterNote(null);
    setEarsConfirmed(false);
    setPhotoReportOpen(false);
    setCameraCoachOpen(false);
    setBgCompareOpen(false);
    setEyedropperActive(false);
    setBorder({ ...DEFAULT_BORDER_SETTINGS });
    setNameDateStrip({ ...DEFAULT_NAME_DATE_STRIP });
    setTemplateLook({
      templateId: null,
      strength: DEFAULT_TEMPLATE_LOOK_STATE.strength,
      sliders: { ...DEFAULT_TEMPLATE_LOOK_SLIDERS }
    });
    setTemplateBackgroundState({
      backgroundId: null,
      sliders: { ...DEFAULT_BACKGROUND_SLIDERS }
    });
    setTemplateFrameState({ ...DEFAULT_TEMPLATE_FRAME_STATE });
    setTemplatesModalOpen(false);
    setTemplateBeforeAfter(false);
    if (!activeCountryPage && !sharedPresetAppliedRef.current) {
      setSelectedPreset('original');
      setBgColor('white');
      setCustomColor('#FFFFFF');
      setBackgroundFillMode('solid');
    }

    // Lazy-load MediaPipe Face Landmarker on device (never blocks upload or background removal)
    setFaceModelStatus('loading');
    setFaceModelNote(undefined);
    void detectFacesInImage(imgEl)
      .then((res) => {
        if (res.status === 'ok') {
          setDetectedFaces(res.faces);
          setFaceModelStatus('ready');
        } else {
          setDetectedFaces([]);
          setFaceModelStatus('unavailable');
          setFaceModelNote(res.reason);
        }
      })
      .catch(() => {
        setDetectedFaces([]);
        setFaceModelStatus('unavailable');
        setFaceModelNote('Face detection unavailable. Manual framing and lighting tools still work.');
      });
    hdAbortRef.current?.abort();
    hdAbortRef.current = null;
    setHdRunning(false);
    setHdProgress(null);
    setHdResult(null);
    setHdBeforeCanvas(null);
    setHdError(null);
    setHdCompareOpen(false);
    if (effectiveEditingOffDefault) {
      setEditingEnabled(false);
      setActiveStep('crop');
      setShowGuides(true);
      const baseCrop = activeUkPreset?.noManualCrop
        ? { centerX: 0.5, centerY: 0.5, zoom: 1.0, rotation: 0 }
        : { centerX: 0.5, centerY: 0.44, zoom: 1.0, rotation: 0 };
      initialCropRef.current = { ...baseCrop };
      setCrop(baseCrop);
      setSavedAfterLastEdit(false);
    } else {
      setEditingEnabled(true);
      const baseCrop = { centerX: 0.5, centerY: 0.5, zoom: 1.0, rotation: 0 };
      initialCropRef.current = { ...baseCrop };
      if (!activeCountryPage) setCrop(baseCrop);
      setSavedAfterLastEdit(false);
      executeMattingHR(file, imgEl, !activeCountryPage ? 'original' : undefined);
    }
  };

  const handleTopUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) { setAppError({ title: 'File Too Large', message: 'The uploaded file exceeds 30 MB. Please choose a smaller photo.' }); return; }
    try {
      const imgEl = await loadImageWithExifFix(file);
      handleImageLoaded(imgEl, file);
    } catch {
      setAppError({ title: 'Failed to Load Image', message: 'Could not read the selected image. Please try a JPG, PNG, or WebP file.' });
    }
  };

  const handleSelectPreset = (id: PresetSizeId) => {
    if (activeUkPreset?.noManualCrop) return;
    setSelectedPreset(id);
    if (id === 'original') {
      const origCrop = { centerX: 0.5, centerY: 0.5, zoom: 1.0, rotation: 0 };
      initialCropRef.current = { ...origCrop };
      setCrop(origCrop);
      return;
    }
    if (cutoutData && activeBaseAlpha) {
      const src = resolveSourceDimensionsForOutput(originalImage, cutoutData);
      const dims = resolveOutputDimensions(id, src.width, src.height, customWidth, customHeight, customUnit);
      setCrop(computeSmartCropTransform(activeBaseAlpha, cutoutData.width, cutoutData.height, dims.widthPx, dims.heightPx, false));
    }
  };

  const handleSelectUsPreset = useCallback((nextId: UsPhotoPresetId) => {
    const preset = getUsPhotoPresetById(nextId);
    setUsPresetId(nextId);
    setSelectedPreset(preset.presetSizeId);
    if (preset.defaultCustomWidth !== undefined) setCustomWidth(preset.defaultCustomWidth);
    if (preset.defaultCustomHeight !== undefined) setCustomHeight(preset.defaultCustomHeight);
    if (preset.defaultCustomUnit !== undefined) setCustomUnit(preset.defaultCustomUnit);
    setBgColor(preset.defaultBgColor);
    setDownloadPreset(preset.defaultDownloadPreset);
    setCustomTargetKb(preset.defaultTargetKb);
    setExportFormat(resolveActiveUsExportFormat(preset, preset.defaultDownloadPreset));
    setShowGuides(true);

    if (!preset.editingOffByDefault) {
      setEditingEnabled(true);
      if (originalImage && originalFile && !cutoutData && !isProcessing) {
        executeMattingHR(originalFile, originalImage);
      }
    } else {
      setEditingEnabled(false);
    }
  }, [originalImage, originalFile, cutoutData, isProcessing, executeMattingHR]);

  const handleSelectUkPreset = useCallback((nextId: UkPhotoPresetId) => {
    const preset = getUkPhotoPresetById(nextId);
    setUkPresetId(nextId);
    setSelectedPreset(preset.presetSizeId);
    if (preset.defaultCustomWidth !== undefined) setCustomWidth(preset.defaultCustomWidth);
    if (preset.defaultCustomHeight !== undefined) setCustomHeight(preset.defaultCustomHeight);
    if (preset.defaultCustomUnit !== undefined) setCustomUnit(preset.defaultCustomUnit);
    setBgColor(preset.defaultBgColor);
    if (preset.defaultCustomColor) setCustomColor(preset.defaultCustomColor);
    setDownloadPreset(preset.defaultDownloadPreset);
    setCustomTargetKb(preset.defaultTargetKb);
    setExportFormat(resolveActiveUkExportFormat(preset, preset.defaultDownloadPreset));
    setShowGuides(true);

    if (preset.noManualCrop) {
      const uncropped = { centerX: 0.5, centerY: 0.5, zoom: 1.0, rotation: 0 };
      initialCropRef.current = { ...uncropped };
      setCrop(uncropped);
    } else if (cutoutData && activeBaseAlpha) {
      const dims = resolveOutputDimensions(
        preset.presetSizeId,
        cutoutData.width,
        cutoutData.height,
        preset.defaultCustomWidth ?? customWidth,
        preset.defaultCustomHeight ?? customHeight,
        preset.defaultCustomUnit ?? customUnit
      );
      setCrop(
        computeSmartCropTransform(
          activeBaseAlpha,
          cutoutData.width,
          cutoutData.height,
          dims.widthPx,
          dims.heightPx,
          preset.presetSizeId === 'original'
        )
      );
    }

    if (!preset.editingOffByDefault) {
      setEditingEnabled(true);
      if (originalImage && originalFile && !cutoutData && !isProcessing) {
        executeMattingHR(originalFile, originalImage);
      }
    } else {
      setEditingEnabled(false);
    }
  }, [originalImage, originalFile, cutoutData, activeBaseAlpha, isProcessing, executeMattingHR, customWidth, customHeight, customUnit]);

  const applySaudiPresetConfig = useCallback((
    nextId: SaudiPhotoPresetId,
    nextNusuk: NusukVariant,
    nextEmbassy: EmbassySizeChoice
  ) => {
    const resolved = resolveSaudiPresetWithVariants(
      getSaudiPhotoPresetById(nextId),
      nextNusuk,
      nextEmbassy
    );
    setSelectedPreset(resolved.presetSizeId);
    if (resolved.defaultCustomWidth !== undefined) setCustomWidth(resolved.defaultCustomWidth);
    if (resolved.defaultCustomHeight !== undefined) setCustomHeight(resolved.defaultCustomHeight);
    if (resolved.defaultCustomUnit !== undefined) setCustomUnit(resolved.defaultCustomUnit);
    setBgColor(resolved.defaultBgColor);
    setDownloadPreset(resolved.defaultDownloadPreset);
    setCustomTargetKb(resolved.defaultTargetKb);
    setExportFormat(resolveActiveSaudiExportFormat(resolved, resolved.defaultDownloadPreset));
    setShowGuides(true);
    // Reset hair & body edge cleanup controls to defaults
    setHairSettings({ ...DEFAULT_HAIR_SETTINGS });
    setBodySettings({ ...DEFAULT_BODY_SETTINGS });

    if (cutoutData && activeBaseAlpha) {
      const dims = resolveOutputDimensions(
        resolved.presetSizeId,
        cutoutData.width,
        cutoutData.height,
        resolved.defaultCustomWidth ?? customWidth,
        resolved.defaultCustomHeight ?? customHeight,
        resolved.defaultCustomUnit ?? customUnit
      );
      setCrop(
        computeSmartCropTransform(
          activeBaseAlpha,
          cutoutData.width,
          cutoutData.height,
          dims.widthPx,
          dims.heightPx,
          resolved.presetSizeId === 'original'
        )
      );
    }

    if (!resolved.editingOffByDefault) {
      setEditingEnabled(true);
      if (originalImage && originalFile && !cutoutData && !isProcessing) {
        executeMattingHR(originalFile, originalImage);
      }
    } else {
      setEditingEnabled(false);
    }
  }, [originalImage, originalFile, cutoutData, activeBaseAlpha, isProcessing, executeMattingHR, customWidth, customHeight, customUnit]);

  const handleSelectSaudiPreset = useCallback((nextId: SaudiPhotoPresetId) => {
    setSaudiPresetId(nextId);
    applySaudiPresetConfig(nextId, nusukVariant, embassySize);
  }, [applySaudiPresetConfig, nusukVariant, embassySize]);

  const handleNusukVariantChange = useCallback((nextVar: NusukVariant) => {
    setNusukVariant(nextVar);
    if (saudiPresetId === 'nusuk_hajj_umrah') {
      applySaudiPresetConfig('nusuk_hajj_umrah', nextVar, embassySize);
    }
  }, [applySaudiPresetConfig, saudiPresetId, embassySize]);

  const handleEmbassySizeChange = useCallback((nextSize: EmbassySizeChoice) => {
    setEmbassySize(nextSize);
    if (saudiPresetId === 'embassy_visa_print') {
      applySaudiPresetConfig('embassy_visa_print', nusukVariant, nextSize);
    }
  }, [applySaudiPresetConfig, saudiPresetId, nusukVariant]);

  const handleSelectPakistanPreset = useCallback((nextId: PakistanPhotoPresetId) => {
    const preset = getPakistanPhotoPresetById(nextId);
    setPakistanPresetId(nextId);
    setSelectedPreset(preset.presetSizeId);
    if (preset.defaultCustomWidth !== undefined) setCustomWidth(preset.defaultCustomWidth);
    if (preset.defaultCustomHeight !== undefined) setCustomHeight(preset.defaultCustomHeight);
    if (preset.defaultCustomUnit !== undefined) setCustomUnit(preset.defaultCustomUnit);
    setBgColor(preset.defaultBgColor);
    setDownloadPreset(preset.defaultDownloadPreset);
    setCustomTargetKb(preset.defaultTargetKb);
    setExportFormat(resolveActivePakistanExportFormat(preset, preset.defaultDownloadPreset));
    setShowGuides(true);

    if (cutoutData && activeBaseAlpha) {
      const dims = resolveOutputDimensions(
        preset.presetSizeId,
        cutoutData.width,
        cutoutData.height,
        preset.defaultCustomWidth ?? customWidth,
        preset.defaultCustomHeight ?? customHeight,
        preset.defaultCustomUnit ?? customUnit
      );
      setCrop(
        computeSmartCropTransform(
          activeBaseAlpha,
          cutoutData.width,
          cutoutData.height,
          dims.widthPx,
          dims.heightPx,
          preset.presetSizeId === 'original'
        )
      );
    }

    if (!preset.editingOffByDefault) {
      setEditingEnabled(true);
      if (originalImage && originalFile && !cutoutData && !isProcessing) {
        executeMattingHR(originalFile, originalImage);
      }
    } else {
      setEditingEnabled(false);
    }
  }, [originalImage, originalFile, cutoutData, activeBaseAlpha, isProcessing, executeMattingHR, customWidth, customHeight, customUnit]);

  const handleSelectIndiaPreset = useCallback((nextId: IndiaPhotoPresetId) => {
    const preset = getIndiaPhotoPresetById(nextId);
    setIndiaPresetId(nextId);
    setSelectedPreset(preset.presetSizeId);
    if (preset.defaultCustomWidth !== undefined) setCustomWidth(preset.defaultCustomWidth);
    if (preset.defaultCustomHeight !== undefined) setCustomHeight(preset.defaultCustomHeight);
    if (preset.defaultCustomUnit !== undefined) setCustomUnit(preset.defaultCustomUnit);
    setBgColor(preset.defaultBgColor);
    setDownloadPreset(preset.defaultDownloadPreset);
    setCustomTargetKb(preset.defaultTargetKb);
    setExportFormat(resolveActiveIndiaExportFormat(preset, preset.defaultDownloadPreset));
    setShowGuides(true);

    if (cutoutData && activeBaseAlpha) {
      const dims = resolveOutputDimensions(
        preset.presetSizeId,
        cutoutData.width,
        cutoutData.height,
        preset.defaultCustomWidth ?? customWidth,
        preset.defaultCustomHeight ?? customHeight,
        preset.defaultCustomUnit ?? customUnit
      );
      setCrop(
        computeSmartCropTransform(
          activeBaseAlpha,
          cutoutData.width,
          cutoutData.height,
          dims.widthPx,
          dims.heightPx,
          preset.presetSizeId === 'original'
        )
      );
    }

    if (!preset.editingOffByDefault) {
      setEditingEnabled(true);
      if (originalImage && originalFile && !cutoutData && !isProcessing) {
        executeMattingHR(originalFile, originalImage);
      }
    } else {
      setEditingEnabled(false);
    }
  }, [originalImage, originalFile, cutoutData, activeBaseAlpha, isProcessing, executeMattingHR, customWidth, customHeight, customUnit]);

  const handleAutoCenter = useCallback(() => {
    if (activeUkPreset?.noManualCrop) return;
    if (!originalImage) return;
    const prevSnapshot = { crop: { ...crop }, straightenDeg: photoTransform.straightenDeg };

    if (faceMetrics) {
      const w = originalImage.naturalWidth || originalImage.width;
      const h = originalImage.naturalHeight || originalImage.height;
      const next = computeAutoCenterTransform(
        faceMetrics,
        w,
        h,
        outputDims.widthPx,
        outputDims.heightPx,
        activeCountryPage?.guide ?? null
      );
      setAutoCenterUndo(prevSnapshot);
      setCrop(next.crop);
      setPhotoTransform((t) => ({ ...t, straightenDeg: next.straightenDeg }));
      setAutoCenterNote(
        Math.abs(next.straightenDeg) >= 0.5
          ? `Centered face and leveled eyes by ${next.straightenDeg > 0 ? '+' : ''}${next.straightenDeg.toFixed(1)}°.`
          : 'Centered face and matched head size to the guide.'
      );
      return;
    }

    if (cutoutData && activeBaseAlpha) {
      setAutoCenterUndo(prevSnapshot);
      setCrop(
        computeSmartCropTransform(
          activeBaseAlpha,
          cutoutData.width,
          cutoutData.height,
          outputDims.widthPx,
          outputDims.heightPx,
          selectedPreset === 'original'
        )
      );
      setAutoCenterNote('Used outline auto-center (face landmarks not available).');
    } else {
      setAutoCenterNote(
        faceModelStatus === 'unavailable'
          ? 'Face detector unavailable — drag and zoom manually.'
          : 'No single clear face detected — drag and zoom manually.'
      );
    }
  }, [
    activeUkPreset?.noManualCrop,
    originalImage,
    crop,
    photoTransform.straightenDeg,
    faceMetrics,
    outputDims.widthPx,
    outputDims.heightPx,
    activeCountryPage?.guide,
    cutoutData,
    activeBaseAlpha,
    selectedPreset,
    faceModelStatus
  ]);

  const handleUndoAutoCenter = useCallback(() => {
    if (!autoCenterUndo) return;
    setCrop(autoCenterUndo.crop);
    setPhotoTransform((t) => ({ ...t, straightenDeg: autoCenterUndo.straightenDeg }));
    setAutoCenterUndo(null);
    setAutoCenterNote(null);
  }, [autoCenterUndo]);

  const handleAutoFix = useCallback(() => {
    if (fullPhotoReport?.canAutoFixCrop) {
      handleAutoCenter();
    }
    // For visa/passport/test presets, keep Soft Light Fix OFF by default (warn user instead)
    if (fullPhotoReport?.canAutoFixLight && !isSensitivePreset) {
      setSoftLight((prev) => ({
        enabled: true,
        strength: prev.strength > 0 ? prev.strength : 30
      }));
      setSoftLightBeforeAfter(false);
    }
  }, [fullPhotoReport?.canAutoFixCrop, fullPhotoReport?.canAutoFixLight, handleAutoCenter, isSensitivePreset]);

  const handleBrushStrokeCommit = () => {
    if (!manualDeltaRef.current) return;
    const snap = new Int16Array(manualDeltaRef.current);
    setUndoStack((prev) => { const next = [...prev, snap]; return next.length > MAX_UNDO_HISTORY ? next.slice(next.length - MAX_UNDO_HISTORY) : next; });
    setRedoStack([]);
    setDeltaVersion((v) => v + 1);
    setManualToolSession((s) => (s.activeTool === 'erase' || s.activeTool === 'restore' ? recordSessionStrokeCommit(s) : s));
  };

  const handleUndo = () => {
    if (undoStack.length <= 1) return;
    const current = undoStack[undoStack.length - 1];
    const previous = undoStack[undoStack.length - 2];
    manualDeltaRef.current = new Int16Array(previous);
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, current]);
    setDeltaVersion((v) => v + 1);
    setManualToolSession((s) => (s.activeTool === 'erase' || s.activeTool === 'restore' ? recordSessionUndo(s) : s));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextSnap = redoStack[redoStack.length - 1];
    manualDeltaRef.current = new Int16Array(nextSnap);
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, nextSnap]);
    setDeltaVersion((v) => v + 1);
    setManualToolSession((s) => (s.activeTool === 'erase' || s.activeTool === 'restore' ? recordSessionRedo(s) : s));
  };

  const handlePenStrokeCommit = (stroke: PenStroke) => {
    if (!stroke.points || stroke.points.length === 0) return;
    setPenStrokes((prev) => [...prev, stroke]);
    setPenUndoStack((u) => {
      const base = u[u.length - 1] ?? [];
      const updated = [...u, [...clonePenStrokes(base), stroke]];
      return updated.length > MAX_UNDO_HISTORY ? updated.slice(updated.length - MAX_UNDO_HISTORY) : updated;
    });
    setPenRedoStack([]);
    setManualToolSession((s) => (s.activeTool === 'pen' ? recordSessionStrokeCommit(s) : s));
  };

  const handleClearPen = () => {
    if (isPenLayerEmpty(penStrokes)) return;
    setPenStrokes([]);
    setPenUndoStack((u) => {
      const updated = [...u, []];
      return updated.length > MAX_UNDO_HISTORY ? updated.slice(updated.length - MAX_UNDO_HISTORY) : updated;
    });
    setPenRedoStack([]);
    setManualToolSession((s) => (s.activeTool === 'pen' ? recordSessionReset(s, true) : s));
  };

  const handlePenUndo = () => {
    if (penUndoStack.length <= 1) return;
    const current = penUndoStack[penUndoStack.length - 1];
    const previous = penUndoStack[penUndoStack.length - 2];
    setPenStrokes(clonePenStrokes(previous));
    setPenUndoStack((prev) => prev.slice(0, -1));
    setPenRedoStack((prev) => [...prev, current]);
    setManualToolSession((s) => (s.activeTool === 'pen' ? recordSessionUndo(s) : s));
  };

  const handlePenRedo = () => {
    if (penRedoStack.length === 0) return;
    const nextSnap = penRedoStack[penRedoStack.length - 1];
    setPenStrokes(clonePenStrokes(nextSnap));
    setPenRedoStack((prev) => prev.slice(0, -1));
    setPenUndoStack((prev) => [...prev, nextSnap]);
    setManualToolSession((s) => (s.activeTool === 'pen' ? recordSessionRedo(s) : s));
  };

  const handleResetToAiResult = () => {
    const hadManualMarks = undoStack.length > 1;
    setHairSettings({ ...DEFAULT_HAIR_SETTINGS });
    setBodySettings({ ...DEFAULT_BODY_SETTINGS });
    setComparisonMode('after');
    if (cutoutData) {
      const empty = new Int16Array(cutoutData.width * cutoutData.height);
      manualDeltaRef.current = empty;
      setUndoStack([new Int16Array(empty)]);
      setRedoStack([]);
      setDeltaVersion((v) => v + 1);
      setManualToolSession((s) =>
        s.activeTool === 'erase' || s.activeTool === 'restore'
          ? recordSessionReset(s, hadManualMarks)
          : s
      );
    }
  };

  const getFullResExportSourceCanvas = (): { canvas: HTMLCanvasElement; isTemporary: boolean } | null => {
    if (!editingEnabled) {
      if (originalImage) {
        const fullW = Math.max(1, originalImage.naturalWidth || originalImage.width);
        const fullH = Math.max(1, originalImage.naturalHeight || originalImage.height);
        const fullCanvas = document.createElement('canvas');
        fullCanvas.width = fullW;
        fullCanvas.height = fullH;
        const fCtx = fullCanvas.getContext('2d');
        if (fCtx) {
          fCtx.imageSmoothingEnabled = true;
          fCtx.imageSmoothingQuality = 'high';
          fCtx.drawImage(originalImage, 0, 0, fullW, fullH);
          return { canvas: fullCanvas, isTemporary: true };
        }
      }
      return originalExportCanvas ? { canvas: originalExportCanvas, isTemporary: false } : null;
    }
    if (originalImage && cutoutData && refinedAlphaRef.current) {
      const fullW = originalImage.naturalWidth || originalImage.width;
      const fullH = originalImage.naturalHeight || originalImage.height;
      if (
        refinedCutoutCanvas &&
        refinedCutoutCanvas.width === fullW &&
        refinedCutoutCanvas.height === fullH
      ) {
        return { canvas: refinedCutoutCanvas, isTemporary: false };
      }
      return {
        canvas: buildFullResCutoutCanvas(
          originalImage,
          refinedAlphaRef.current,
          cutoutData.width,
          cutoutData.height
        ),
        isTemporary: true
      };
    }
    return activeExportSourceCanvas ? { canvas: activeExportSourceCanvas, isTemporary: false } : null;
  };

  const handleDownloadSingle = async (preset: DownloadPreset) => {
    const source = getFullResExportSourceCanvas();
    if (!source) return;
    if (!(activeUkPreset?.isPassportPreset && preset === 'custom_kb')) {
      setDownloadPreset(preset);
    }
    const transparentAllowed = preset === 'high_png' || preset === 'std_webp';
    let composed: HTMLCanvasElement | null = null;
    try {
      composed = renderComposedPhoto(
        source.canvas,
        bgColor,
        customColor,
        crop,
        outputDims.widthPx,
        outputDims.heightPx,
        !transparentAllowed,
        composeExtras
      );
      const result = await exportPhotoWithPreset(composed, preset, customTargetKb, {
        blobOnly: true
      });
      const ext =
        result.mimeType === 'image/png'
          ? 'png'
          : result.mimeType === 'image/webp'
          ? 'webp'
          : 'jpg';
      const prefix = activeCountryPage
        ? isUsPhotoPage
          ? `us-${usPresetId}`
          : isUkPhotoPage
          ? `uk-${ukPresetId}`
          : isSaudiPhotoPage
          ? `saudi-${saudiPresetId}`
          : isPakistanPhotoPage
          ? `pakistan-${pakistanPresetId}`
          : isIndiaPhotoPage
          ? `india-${indiaPresetId}`
          : activeCountryPage.id
        : 'cropzilly';
      const objectUrl = result.blob ? URL.createObjectURL(result.blob) : null;
      const link = document.createElement('a');
      link.href = objectUrl ?? result.dataUrl;
      link.download = `${prefix}-${selectedPreset}-${result.width}x${result.height}.${ext}`;
      link.click();
      if (objectUrl) {
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      }
      setSavedAfterLastEdit(true);
    } finally {
      if (composed) releaseCanvas(composed);
      if (source.isTemporary) releaseCanvas(source.canvas);
    }
  };

  const handleDownloadSinglePdf = () => {
    const source = getFullResExportSourceCanvas();
    if (!source) return;
    let composed: HTMLCanvasElement | null = null;
    try {
      composed = renderComposedPhoto(
        source.canvas,
        bgColor,
        customColor,
        crop,
        outputDims.widthPx,
        outputDims.heightPx,
        true,
        composeExtras
      );
      const prefix = activeCountryPage
        ? isUsPhotoPage
          ? `us-${usPresetId}`
          : isUkPhotoPage
          ? `uk-${ukPresetId}`
          : isSaudiPhotoPage
          ? `saudi-${saudiPresetId}`
          : isPakistanPhotoPage
          ? `pakistan-${pakistanPresetId}`
          : isIndiaPhotoPage
          ? `india-${indiaPresetId}`
          : activeCountryPage.id
        : 'cropzilly';
      exportSinglePhotoPDF(composed, `${prefix}-${selectedPreset}-${composed.width}x${composed.height}.pdf`);
      setSavedAfterLastEdit(true);
    } finally {
      if (composed) releaseCanvas(composed);
      if (source.isTemporary) releaseCanvas(source.canvas);
    }
  };

  const handleDownloadRawMask = () => {
    if (!cutoutData) return;
    const safeWeight = cutoutData.debugInfo.weightsFile.replace(/[^a-zA-Z0-9_-]/g, '_');
    if (cutoutData.rawMaskPngBlob) {
      const url = URL.createObjectURL(cutoutData.rawMaskPngBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cropzilly-mask-${safeWeight}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = cutoutData.width;
    canvas.height = cutoutData.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.createImageData(cutoutData.width, cutoutData.height);
    for (let i = 0; i < cutoutData.width * cutoutData.height; i++) {
      const a = cutoutData.mattingAlpha[i];
      const p = i * 4;
      imgData.data[p] = a;
      imgData.data[p + 1] = a;
      imgData.data[p + 2] = a;
      imgData.data[p + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `cropzilly-mask-${safeWeight}.png`;
    link.click();
    releaseCanvas(canvas);
  };

  const handleOpenPrintSheet = () => {
    const source = getFullResExportSourceCanvas();
    if (source) {
      try {
        setPrintPhotoCanvas(
          renderComposedPhoto(
            source.canvas,
            bgColor,
            customColor,
            crop,
            outputDims.widthPx,
            outputDims.heightPx,
            true,
            composeExtras
          )
        );
      } finally {
        if (source.isTemporary) releaseCanvas(source.canvas);
      }
    } else {
      setPrintPhotoCanvas(null);
    }
    setPrintSheetOpen(true);
  };

  const handleStartHdConvert = async () => {
    if (!refinedCutoutCanvas || hdRunning) return;
    const composedSource = renderComposedPhoto(
      refinedCutoutCanvas,
      bgColor,
      customColor,
      crop,
      outputDims.widthPx,
      outputDims.heightPx,
      false,
      composeExtras
    );

    const controller = new AbortController();
    hdAbortRef.current = controller;
    setHdRunning(true);
    setHdError(null);
    setHdResult(null);
    setHdBeforeCanvas(composedSource);
    setHdProgress({
      percent: 2,
      label: 'Preparing cropped image...',
      detail: `${composedSource.width}×${composedSource.height} px`,
      activeModel: hdTier,
      activeModelId: hdTier === 'thick' ? 'esrgan-thick' : hdTier === 'medium' ? 'esrgan-medium' : 'esrgan-slim'
    });

    try {
      const result = await runHdUpscale({
        sourceCanvas: composedSource,
        tier: hdTier,
        target: hdTarget,
        signal: controller.signal,
        onProgress: (p) => setHdProgress(p)
      });
      if (!controller.signal.aborted) {
        setHdResult(result);
      }
    } catch (err) {
      if (controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        setHdError(null);
      } else {
        setHdError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      if (hdAbortRef.current === controller) {
        hdAbortRef.current = null;
      }
      setHdRunning(false);
      setHdProgress(null);
    }
  };

  const handleCancelHdConvert = () => {
    hdAbortRef.current?.abort();
    hdAbortRef.current = null;
    setHdRunning(false);
    setHdProgress(null);
  };

  const handleDownloadHd = (format: 'png' | 'jpg') => {
    if (!hdResult) return;
    const out = document.createElement('canvas');
    out.width = hdResult.width;
    out.height = hdResult.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    if (format === 'jpg' && bgColor === 'transparent') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, out.width, out.height);
    }
    ctx.drawImage(hdResult.canvas, 0, 0);

    if (hdAutoEnhance || hdHdrLook > 0) {
      const imgData = ctx.getImageData(0, 0, out.width, out.height);
      const enhanced = applyAutoEnhanceAndHdrRgba(
        imgData.data,
        out.width,
        out.height,
        hdAutoEnhance,
        hdHdrLook
      );
      imgData.data.set(enhanced);
      ctx.putImageData(imgData, 0, 0);
    }

    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const dataUrl = format === 'png' ? out.toDataURL(mime) : out.toDataURL(mime, 0.96);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `cropzilly-${hdTarget}-${hdResult.modelId}-${hdResult.width}x${hdResult.height}.${format}`;
    link.click();
    setSavedAfterLastEdit(true);
  };

  const captureToolSessionSnapshot = () => {
    if (toolSessionSnapshotRef.current) return;
    toolSessionSnapshotRef.current = {
      delta: manualDeltaRef.current ? new Int16Array(manualDeltaRef.current) : null,
      undoStack: undoStack.map((arr) => new Int16Array(arr)),
      redoStack: redoStack.map((arr) => new Int16Array(arr)),
      penStrokes: clonePenStrokes(penStrokes),
      penUndoStack: penUndoStack.map((s) => clonePenStrokes(s)),
      penRedoStack: penRedoStack.map((s) => clonePenStrokes(s)),
      hairBrushSettings: { ...hairBrushSettings },
      penSettings: { ...penSettings }
    };
  };

  const openManualToolPanel = (tab: ManualToolTab) => {
    setSplitCompareActive(false);
    setMobileSheetOpen(false);
    if (mobileInlineScrollRef.current) mobileInlineScrollRef.current.scrollTop = 0;
    captureToolSessionSnapshot();
    if (!panelSettingsSnapshotRef.current) {
      panelSettingsSnapshotRef.current = {
        hairBrushSettings: { ...hairBrushSettings },
        penSettings: { ...penSettings }
      };
    }
    setManualToolSession((prev) => openToolFromUi(prev, tab));
    if (tab === 'pen') {
      setToolMode('pen');
    } else {
      const mode = tab === 'erase' ? 'erase-gap' : 'restore-strand';
      setHairBrushSettings((prev) => ({ ...prev, mode }));
      setToolMode('hair-brush');
    }
  };

  const handleManualToolChoose = () => {
    panelSettingsSnapshotRef.current = null;
    setManualToolSession((prev) => chooseToolSettings(prev));
    if (activeManualTool === 'pen') {
      setToolMode('pen');
    } else if (activeManualTool === 'erase' || activeManualTool === 'restore') {
      setToolMode('hair-brush');
    }
  };

  const handleManualToolDismissX = () => {
    const pSnap = panelSettingsSnapshotRef.current;
    if (pSnap) {
      setHairBrushSettings({ ...pSnap.hairBrushSettings });
      setPenSettings({ ...pSnap.penSettings });
    }
    panelSettingsSnapshotRef.current = null;

    if (!hasSessionStrokes) {
      toolSessionSnapshotRef.current = null;
    }
    setManualToolSession((prev) => dismissToolSettingsX(prev));
    setToolMode('frame');
  };

  const handleManualToolDone = () => {
    toolSessionSnapshotRef.current = null;
    panelSettingsSnapshotRef.current = null;
    setManualToolSession(finishToolSession());
    setToolMode('frame');
  };

  const handleManualToolCancel = () => {
    const snap = toolSessionSnapshotRef.current;
    if (snap) {
      if (snap.delta) {
        manualDeltaRef.current = new Int16Array(snap.delta);
      }
      setUndoStack(snap.undoStack.map((arr) => new Int16Array(arr)));
      setRedoStack(snap.redoStack.map((arr) => new Int16Array(arr)));
      setPenStrokes(clonePenStrokes(snap.penStrokes));
      setPenUndoStack(snap.penUndoStack.map((s) => clonePenStrokes(s)));
      setPenRedoStack(snap.penRedoStack.map((s) => clonePenStrokes(s)));
      setHairBrushSettings({ ...snap.hairBrushSettings });
      setPenSettings({ ...snap.penSettings });
      setDeltaVersion((v) => v + 1);
    }
    toolSessionSnapshotRef.current = null;
    panelSettingsSnapshotRef.current = null;
    setManualToolSession(finishToolSession());
    setToolMode('frame');
  };

  const activateBrush = (mode: 'erase-gap' | 'restore-strand') => {
    const tab: ManualToolTab = mode === 'erase-gap' ? 'erase' : 'restore';
    openManualToolPanel(tab);
  };

  const activatePenTool = () => {
    openManualToolPanel('pen');
  };

  const isStudioMode = Boolean(originalImage) && !activeInfoPage;

  useEffect(() => {
    const el = desktopPairRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setDesktopPairSize((prev) =>
          prev.width === w && prev.height === h ? prev : { width: w, height: h }
        );
      }
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isStudioMode]);

  const brushDisabled = !cutoutData || isProcessing || isRunningMaxQuality;
  const penDisabled = !originalImage || isProcessing || isRunningMaxQuality;

  const previewSourceCanvas = useMemo(
    () => (editingEnabled ? refinedCutoutCanvas ?? originalImage : originalImage),
    [editingEnabled, refinedCutoutCanvas, originalImage]
  );

  const previewRenderExtras = useMemo(
    () => ({
      photoTransform,
      softLight: softLightBeforeAfter ? { enabled: false, strength: 0 } : softLight,
      faceMetrics,
      photoAdjust
    }),
    [photoTransform, softLight, softLightBeforeAfter, faceMetrics, photoAdjust]
  );

  const backgroundStudioProps: BackgroundStudioSectionProps = {
    sourceCanvas: previewSourceCanvas,
    originalPhoto: originalImage,
    targetWidth: outputDims.widthPx,
    targetHeight: outputDims.heightPx,
    crop,
    extras: previewRenderExtras,
    bgColor,
    customColor,
    backgroundFillMode,
    studioGradient,
    customBgImage,
    customBgImageName,
    previewCount,
    previewOptions: bgPreviewOptions,
    policy: bgPolicy,
    recentColors: recentBgColors,
    savedColors: savedBgColors,
    eyedropperActive,
    onSelectPreviewOption: handleSelectBgPreviewOption,
    onApplySolidHex: handleApplySolidHex,
    onFillModeChange: (mode) => {
      if (mode === 'gradient' && !bgPolicy.allowGradient) return;
      if (mode === 'image' && !bgPolicy.allowCustomImage) return;
      setEyedropperActive(false);
      setBackgroundFillMode(mode);
    },
    onStudioGradientChange: setStudioGradient,
    onCustomBgImageChange: (img, name) => {
      setCustomBgImage(img);
      setCustomBgImageName(name);
    },
    onPreviewCountChange: setPreviewCount,
    onToggleSaveColor: (hex) => setSavedBgColors((prev) => toggleSavedColorList(prev, hex)),
    onToggleCanvasEyedropper: (active) => {
      setEyedropperActive(active);
      if (active) setToolMode('frame');
    },
    onOpenCompareModal: () => setBgCompareOpen(true)
  };

  const controlsProps = {
    activeStep,
    onStepChange: setActiveStep,
    hasCutout: Boolean(cutoutData),
    isProcessing: isProcessing || isRunningMaxQuality,
    onRequestUpload: () => hiddenFileInputRef.current?.click(),
    uploadedFileMeta,
    qualityReport,
    selectedPreset,
    onSelectPreset: handleSelectPreset,
    customWidth,
    customHeight,
    customUnit,
    onCustomChange: (w: number, h: number, u: 'mm' | 'cm' | 'inch' | 'px') => { setCustomWidth(w); setCustomHeight(h); setCustomUnit(u); },
    targetWidth: outputDims.widthPx,
    targetHeight: outputDims.heightPx,
    backgroundStudio: backgroundStudioProps,
    hairSettings,
    onHairSettingsChange: setHairSettings,
    bodySettings,
    onBodySettingsChange: setBodySettings,
    crop,
    onCropChange: setCrop,
    onAutoCenter: handleAutoCenter,
    toolMode,
    onToolModeChange: setToolMode,
    hairBrushSettings,
    onHairBrushSettingsChange: setHairBrushSettings,
    canUndo: undoStack.length > 1,
    canRedo: redoStack.length > 0,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onResetToAiResult: handleResetToAiResult,
    downloadPreset,
    onDownloadPresetChange: setDownloadPreset,
    customTargetKb,
    onCustomTargetKbChange: setCustomTargetKb,
    estimatedFileInfo,
    onDownloadSingle: handleDownloadSingle,
    onDownloadSinglePdf: handleDownloadSinglePdf,
    onOpenPrintSheet: handleOpenPrintSheet,
    photoAdjust,
    onPhotoAdjustChange: setPhotoAdjust,
    onResetPhotoAdjust: () => setPhotoAdjust({ ...DEFAULT_PHOTO_ADJUST }),
    photoTransform,
    onPhotoTransformChange: setPhotoTransform,
    border,
    onBorderChange: setBorder,
    nameDateStrip,
    onNameDateStripChange: setNameDateStrip,
    hdTier,
    onHdTierChange: setHdTier,
    hdTarget,
    onHdTargetChange: setHdTarget,
    hdAutoEnhance,
    onHdAutoEnhanceChange: setHdAutoEnhance,
    hdHdrLook,
    onHdHdrLookChange: setHdHdrLook,
    hdRunning,
    hdProgress,
    hdResult,
    hdError,
    onStartHdConvert: handleStartHdConvert,
    onCancelHdConvert: handleCancelHdConvert,
    onOpenHdCompare: () => setHdCompareOpen(true),
    onDownloadHd: handleDownloadHd,
    hasOriginalImage: Boolean(originalImage),
    countryPage: activeCountryPage,
    usPresetId: isUsPhotoPage ? usPresetId : undefined,
    activeUsPreset,
    onSelectUsPreset: isUsPhotoPage ? handleSelectUsPreset : undefined,
    ukPresetId: isUkPhotoPage ? ukPresetId : undefined,
    activeUkPreset,
    onSelectUkPreset: isUkPhotoPage ? handleSelectUkPreset : undefined,
    saudiPresetId: isSaudiPhotoPage ? saudiPresetId : undefined,
    activeSaudiPreset,
    onSelectSaudiPreset: isSaudiPhotoPage ? handleSelectSaudiPreset : undefined,
    pakistanPresetId: isPakistanPhotoPage ? pakistanPresetId : undefined,
    activePakistanPreset,
    onSelectPakistanPreset: isPakistanPhotoPage ? handleSelectPakistanPreset : undefined,
    indiaPresetId: isIndiaPhotoPage ? indiaPresetId : undefined,
    activeIndiaPreset,
    onSelectIndiaPreset: isIndiaPhotoPage ? handleSelectIndiaPreset : undefined,
    nusukVariant,
    onNusukVariantChange: isSaudiPhotoPage ? handleNusukVariantChange : undefined,
    embassySize,
    onEmbassySizeChange: isSaudiPhotoPage ? handleEmbassySizeChange : undefined,
    saudiLang,
    exportFormat,
    onExportFormatChange: setExportFormat,
    editingEnabled,
    hasEditsApplied,
    onEnableEditing: () => setEditingEnabled(true),
    onRunBackgroundRemoval: () => {
      if (originalFile && originalImage && !isProcessing) {
        executeMattingHR(originalFile, originalImage);
      }
    },
    autoCenterNote,
    canUndoAutoCenter: Boolean(autoCenterUndo),
    onUndoAutoCenter: handleUndoAutoCenter,
    softLight,
    onSoftLightChange: (next: SoftLightSettings) => {
      setSoftLight(next);
      if (!next.enabled) setSoftLightBeforeAfter(false);
    },
    onResetSoftLight: () => {
      setSoftLight({ ...DEFAULT_SOFT_LIGHT });
      setSoftLightBeforeAfter(false);
    },
    softLightBeforeAfter,
    onToggleSoftLightBeforeAfter: () => setSoftLightBeforeAfter((v) => !v),
    isSensitivePreset,
    photoReportScore: fullPhotoReport?.score ?? null,
    photoReportHasFail: Boolean(fullPhotoReport && fullPhotoReport.failCount > 0),
    onOpenPhotoReport: () => setPhotoReportOpen(true),
    onOpenCameraCoach: () => setCameraCoachOpen(true),
    templateLook,
    templateBackgroundState,
    templateFrameState,
    templateBeforeAfter,
    onOpenTemplates: () => {
      if (!isSensitivePreset) setTemplatesModalOpen(true);
    },
    onResetTemplateLook: () => {
      setTemplateLook({
        templateId: null,
        strength: DEFAULT_TEMPLATE_LOOK_STATE.strength,
        sliders: { ...DEFAULT_TEMPLATE_LOOK_SLIDERS }
      });
      setTemplateBackgroundState({
        backgroundId: null,
        sliders: { ...DEFAULT_BACKGROUND_SLIDERS }
      });
      setTemplateFrameState({ ...DEFAULT_TEMPLATE_FRAME_STATE });
      setTemplateBeforeAfter(false);
    },
    onToggleTemplateBeforeAfter: () => setTemplateBeforeAfter((v) => !v),
    onOpenManualTool: (tool: ManualToolTab) => openManualToolPanel(tool)
  };

  return (
    <div
      id="top"
      ref={studioShellRef}
      data-processing={isProcessing || isRunningMaxQuality ? 'true' : 'false'}
      className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors"
    >
      <input ref={hiddenFileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/jpg" onChange={handleTopUploadFile} className="hidden" />

      <div
        className={
          isStudioMode
            ? 'h-[100dvh] min-h-[100dvh] max-h-[100dvh] shrink-0 flex flex-col overflow-hidden'
            : 'contents'
        }
      >
      <Navbar
        hasPhoto={Boolean(originalImage)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onUploadClick={() => hiddenFileInputRef.current?.click()}
        onOpenPrintStudio={handleOpenPrintSheet}
        onGoHome={() => navigateRoute('/')}
        isHomeActive={
          routePath === '/' &&
          !activeInfoPage &&
          !originalImage &&
          !isStudentHubRoute &&
          !isHubCountryDashboardRoute
        }
        onOpenStudentHub={() => navigateRoute('/student-hub')}
        isStudentHubActive={
          (isStudentHubRoute || isHubCountryDashboardRoute) && !activeInfoPage && !originalImage
        }
      />

      {isStudioMode && !activeInfoPage && (
        <StudioStepBar
          variant="sticky"
          hasPhoto={Boolean(originalImage)}
          activeStep={activeStep}
          onStepChange={handleStepChange}
          onUploadClick={() => hiddenFileInputRef.current?.click()}
          isProcessing={isProcessing || isRunningMaxQuality}
        />
      )}

      {activeInfoPage ? (
        <>
          <main className="flex-1">
            <InfoPage
              pageType={activeInfoPage}
              onBack={() => navigateInfoPage(null)}
              onNavigate={(page) => navigateInfoPage(page)}
            />
          </main>
          <Footer onOpenModal={(type) => navigateInfoPage(type)} onNavigatePath={navigateRoute} />
        </>
      ) : activeHubCountryConfig && !isStudioMode ? (
        <main className="flex-1">
          <ErrorBoundary
            variant="feature"
            featureName={`${activeHubCountryConfig.name} Student Dashboard`}
            onClose={() => navigateRoute('/student-hub')}
          >
            <React.Suspense
              fallback={
                <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
                  Loading {activeHubCountryConfig.name} Student Dashboard...
                </div>
              }
            >
              <SharedStudentDashboard
                config={activeHubCountryConfig}
                onNavigatePath={navigateRoute}
                onOpenStudio={() => navigateRoute('/')}
              />
            </React.Suspense>
          </ErrorBoundary>
        </main>
      ) : isStudentHubRoute && !isStudioMode ? (
        <>
          <main className="flex-1">
            <ErrorBoundary
              variant="feature"
              featureName="Student Hub"
              onClose={() => navigateRoute('/')}
            >
              <React.Suspense
                fallback={
                  <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
                    Loading Student Hub...
                  </div>
                }
              >
                <StudentHubPage
                  onNavigatePath={navigateRoute}
                  plannedCountryNotice={
                    dismissedHubNoticePath === normalizedHubPath ? null : plannedHubCountryNotice
                  }
                  onDismissPlannedNotice={() => setDismissedHubNoticePath(normalizedHubPath)}
                />
              </React.Suspense>
            </ErrorBoundary>
          </main>
          <Footer onOpenModal={(type) => navigateInfoPage(type)} onNavigatePath={navigateRoute} />
        </>
      ) : isStudioMode ? (
        /* Full-screen Studio Layout: Left Tool Rail + Centre Canvas + Right Settings Panel */
        <div className={`flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden pb-0 ${manualToolPanelOpen ? 'md:pb-0' : 'md:pb-14'} lg:pb-0`}>
          {/* Desktop Left Vertical Tool Rail */}
          <aside
            aria-label="Studio tools"
            className="hidden lg:flex w-14 shrink-0 flex-col items-center gap-1.5 py-3 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-20 transition-colors"
          >
            <StudioToolButton
              label="Move & Frame"
              active={toolMode === 'frame'}
              onClick={() => {
                if (activeManualTool) handleManualToolDone();
                else setToolMode('frame');
              }}
            >
              <MousePointer2 className="w-4 h-4" />
            </StudioToolButton>

            <StudioToolButton
              label="Pan Canvas (Space)"
              active={toolMode === 'pan'}
              onClick={() => setToolMode(toolMode === 'pan' ? (activeManualTool ? (activeManualTool === 'pen' ? 'pen' : 'hair-brush') : 'frame') : 'pan')}
            >
              <Hand className="w-4 h-4" />
            </StudioToolButton>

            <div className="w-7 h-px bg-slate-200 dark:bg-slate-700 my-1" />

            <StudioToolButton
              label="Erase Gap Brush"
              tone="danger"
              disabled={brushDisabled}
              active={activeManualTool === 'erase' || (toolMode === 'hair-brush' && hairBrushSettings.mode === 'erase-gap')}
              onClick={() => activateBrush('erase-gap')}
            >
              <Eraser className="w-4 h-4" />
            </StudioToolButton>

            <StudioToolButton
              label="Restore Strand Brush"
              tone="success"
              disabled={brushDisabled}
              active={activeManualTool === 'restore' || (toolMode === 'hair-brush' && hairBrushSettings.mode === 'restore-strand')}
              onClick={() => activateBrush('restore-strand')}
            >
              <Paintbrush className="w-4 h-4" />
            </StudioToolButton>

            <StudioToolButton
              label="Pen Drawing Layer"
              disabled={penDisabled}
              active={activeManualTool === 'pen' || toolMode === 'pen'}
              onClick={activatePenTool}
            >
              <PenTool className="w-4 h-4" />
            </StudioToolButton>

            <div className="w-7 h-px bg-slate-200 dark:bg-slate-700 my-1" />

            <StudioToolButton
              label="Face & Chin Guides"
              active={showGuides}
              onClick={() => setShowGuides((g) => !g)}
            >
              <Grid className="w-4 h-4" />
            </StudioToolButton>

            <StudioToolButton
              label="Checkerboard View"
              active={showCheckerboard}
              onClick={() => setShowCheckerboard((c) => !c)}
            >
              <CheckerIcon className="w-4 h-4" />
            </StudioToolButton>

            <div className="w-7 h-px bg-slate-200 dark:bg-slate-700 my-1" />

            <StudioToolButton
              label="Undo"
              disabled={activeManualTool === 'pen' ? penUndoStack.length <= 1 : undoStack.length <= 1}
              onClick={activeManualTool === 'pen' ? handlePenUndo : handleUndo}
            >
              <Undo2 className="w-4 h-4" />
            </StudioToolButton>

            <StudioToolButton
              label="Redo"
              disabled={activeManualTool === 'pen' ? penRedoStack.length === 0 : redoStack.length === 0}
              onClick={activeManualTool === 'pen' ? handlePenRedo : handleRedo}
            >
              <Redo2 className="w-4 h-4" />
            </StudioToolButton>
          </aside>

          {/* Desktop (>=1024px) centred pair: canvas column sized to photo + editing panel 420–640px */}
          {(() => {
            const isDesktopViewport = viewportWidth >= 1024;
            const origW = originalImage?.naturalWidth || originalImage?.width || 0;
            const origH = originalImage?.naturalHeight || originalImage?.height || 0;
            const activeBusy = isProcessing || isRunningMaxQuality;
            const activeRatio =
              activeBusy && origW > 0 && origH > 0
                ? origW / origH
                : outputDims.widthPx > 0 && outputDims.heightPx > 0
                ? outputDims.widthPx / outputDims.heightPx
                : origW > 0 && origH > 0
                ? origW / origH
                : 4 / 5;
            const estChromeH = activeBusy ? 240 : 148;
            const estStageH = Math.max(240, desktopPairSize.height - estChromeH);
            const desktopLayout = computeDesktopStudioLayout(
              desktopPairSize.width,
              estStageH,
              activeRatio
            );
            return (
          <div
            ref={desktopPairRef}
            data-testid="desktop-studio-pair"
            className="flex-1 min-w-0 min-h-0 flex flex-col lg:flex-row lg:items-stretch lg:justify-center overflow-hidden bg-slate-100 dark:bg-slate-950"
          >
          {/* Centre Canvas (~45dvh on mobile < 768px in 100dvh flex column so settings fill all remaining height) */}
          <main
            data-testid="studio-canvas-column"
            className="h-[45dvh] shrink-0 md:h-auto md:flex-1 lg:flex-none min-w-0 min-h-0 flex flex-col overflow-hidden lg:border-l lg:border-slate-200 dark:lg:border-slate-800"
            style={isDesktopViewport ? { width: `${desktopLayout.canvasWidth}px` } : undefined}
          >
            <StudioCanvas
              originalImage={originalImage}
              cutoutData={editingEnabled ? cutoutData : null}
              refinedCutoutCanvas={editingEnabled ? refinedCutoutCanvas : null}
              rawAiCutoutCanvas={editingEnabled ? rawAiCutoutCanvas : null}
              activeBaseAlpha={activeBaseAlpha}
              manualDeltaRef={manualDeltaRef}
              bgColor={bgColor}
              customColor={customColor}
              backgroundFillMode={backgroundFillMode}
              studioGradient={studioGradient}
              customBgImage={customBgImage}
              eyedropperActive={eyedropperActive}
              onEyedropperSample={handleApplySolidHex}
              targetWidth={outputDims.widthPx}
              targetHeight={outputDims.heightPx}
              isOriginalPreset={selectedPreset === 'original'}
              crop={crop}
              onCropChange={setCrop}
              toolMode={toolMode}
              hairBrushSettings={hairBrushSettings}
              onBrushStrokeCommit={handleBrushStrokeCommit}
              showGuides={showGuides}
              showCheckerboard={showCheckerboard}
              maskView={maskView}
              onMaskViewChange={setMaskView}
              hasMaxQuality={Boolean(cutoutData?.generalAlpha && cutoutData?.combinedAlpha)}
              isRunningMaxQuality={isRunningMaxQuality}
              onRunMaxQuality={handleRunMaxQuality}
              comparisonMode={comparisonMode}
              onToggleComparison={() => setComparisonMode((m) => (m === 'after' ? 'before' : 'after'))}
              isProcessing={isProcessing}
              progress={progress}
              cloudError={cloudError}
              onRetryCloud={() => { if (originalFile && originalImage) executeMattingHR(originalFile, originalImage); }}
              onCancelProcessing={handleCancelProcessing}
              showBetterHairBtn={Boolean(
                shouldUseMobileBudget() &&
                  webGpu1024Supported &&
                  cutoutData &&
                  !isProcessing &&
                  !cutoutData.debugInfo.engineUsed?.includes('Cloud HD') &&
                  !cutoutData.debugInfo.engineUsed?.includes('1024')
              )}
              onRunBetterHair={handleRunBetterHair1024}
              onRequestUpload={() => hiddenFileInputRef.current?.click()}
              onDownloadRawMask={handleDownloadRawMask}
              photoAdjust={photoAdjust}
              photoTransform={photoTransform}
              border={border}
              nameDateStrip={nameDateStrip}
              qualityReport={qualityReport}
              fullscreenTargetRef={studioShellRef}
              countryGuide={activeCountryPage?.guide ?? null}
              disableCropDrag={Boolean(activeUkPreset?.noManualCrop)}
              softLight={softLight}
              softLightBeforeAfter={softLightBeforeAfter}
              faceMetrics={faceMetrics}
              photoReportScore={fullPhotoReport?.score ?? null}
              photoReportHasFail={Boolean(fullPhotoReport && fullPhotoReport.failCount > 0)}
              onOpenPhotoReport={() => setPhotoReportOpen(true)}
              templateLook={templateLook}
              templateBackgroundState={templateBackgroundState}
              templateFrameState={templateFrameState}
              templateBeforeAfter={templateBeforeAfter}
              activeStep={activeStep}
              onStepChange={handleStepChange}
              penLayerCanvas={penLayerCanvas}
              penSettings={penSettings}
              onPenStrokeCommit={handlePenStrokeCommit}
              splitCompareActive={splitCompareActive}
              onToggleSplitCompare={handleToggleSplitCompare}
              viewZoomOverride={studioViewZoom}
              onViewZoomChange={setStudioViewZoom}
              hideMobileStepNav={isMobileInline ? true : manualToolPanelOpen}
              compactEditingChrome={isMobileInline ? false : manualToolPanelOpen}
              floatingToolBarOpen={isMobileInline ? false : floatingToolBarVisible}
              hdLimitReached={hdLimitReached}
              hdLimitNoticeVisible={hdLimitReached && !hdLimitBannerDismissed}
              onDismissHdLimitNotice={() => setHdLimitBannerDismissed(true)}
              selectedPreset={selectedPreset}
              activeCountryPath={activeCountryPage?.path ?? null}
              hairSettings={hairSettings}
              bodySettings={bodySettings}
              onResetToAiResult={handleResetToAiResult}
            />
          </main>

          {/* Mobile-only (< 768px) single Back / Before-After / Next row strictly between photo and settings */}
          {(() => {
            const stepIdx = STUDIO_STEPS.findIndex((s) => s.id === activeStep);
            const prevStep = stepIdx > 0 ? STUDIO_STEPS[stepIdx - 1] : null;
            const nextStep = stepIdx >= 0 && stepIdx < STUDIO_STEPS.length - 1 ? STUDIO_STEPS[stepIdx + 1] : null;
            const busy = isProcessing || isRunningMaxQuality;
            const currentStepMeta = STUDIO_STEPS.find((s) => s.id === activeStep);

            return (
              <>
                <div
                  data-testid="mobile-step-nav-row"
                  className="md:hidden shrink-0 px-2.5 py-1 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 z-20"
                >
                  {prevStep ? (
                    <button
                      type="button"
                      data-testid="mobile-step-back-btn"
                      onClick={() => handleStepChange(prevStep.id)}
                      aria-label={`Back to ${prevStep.shortLabel}`}
                      className="h-9 px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition-colors active:scale-95 whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <span className="w-16 shrink-0" aria-hidden="true" />
                  )}

                  {!busy ? (
                    <button
                      type="button"
                      data-testid="mobile-before-after-btn"
                      aria-pressed={splitCompareActive}
                      onClick={handleToggleSplitCompare}
                      className={`h-9 px-3 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-95 whitespace-nowrap shrink-0 ${
                        splitCompareActive ? 'before-after-colour-btn-active' : 'before-after-colour-btn'
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{splitCompareActive ? 'Close' : 'Before / After'}</span>
                    </button>
                  ) : (
                    <span className="flex-1" aria-hidden="true" />
                  )}

                  {nextStep ? (
                    <button
                      type="button"
                      data-testid="mobile-step-next-btn"
                      disabled={busy}
                      onClick={() => handleStepChange(nextStep.id)}
                      aria-label={`Next: ${nextStep.shortLabel}`}
                      className={`min-h-[38px] h-9 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors active:scale-95 whitespace-nowrap shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none shrink-0 ${
                        busy ? '' : 'mobile-next-glow'
                      }`}
                    >
                      <span>Next</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  ) : (
                    <span className="w-16 shrink-0" aria-hidden="true" />
                  )}
                </div>

                {/* Mobile-only (< 768px) inline scrollable settings directly below photo (no sheet, overlay, blur, or X) */}
                <section
                  data-testid="mobile-inline-settings"
                  aria-label="Photo settings"
                  className="md:hidden flex-1 min-h-0 flex flex-col bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  {/* Compact single-row mode switcher: current step settings or Erase / Restore / Pen */}
                  <div className="shrink-0 px-2.5 py-1 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex items-center gap-1 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      data-testid="mobile-tool-step-btn"
                      onClick={() => {
                        if (activeManualTool) {
                          toolSessionSnapshotRef.current = null;
                          panelSettingsSnapshotRef.current = null;
                          setManualToolSession(finishToolSession());
                          setToolMode('frame');
                        }
                      }}
                      className={`flex-1 min-w-fit h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                        !activeManualTool
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3 shrink-0" />
                      <span>{currentStepMeta?.shortLabel ?? 'Settings'}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="mobile-tool-erase-btn"
                      disabled={brushDisabled}
                      onClick={() => activateBrush('erase-gap')}
                      className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors disabled:opacity-35 ${
                        activeManualTool === 'erase'
                          ? 'bg-red-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Eraser className="w-3 h-3 shrink-0" />
                      <span>Erase</span>
                    </button>

                    <button
                      type="button"
                      data-testid="mobile-tool-restore-btn"
                      disabled={brushDisabled}
                      onClick={() => activateBrush('restore-strand')}
                      className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors disabled:opacity-35 ${
                        activeManualTool === 'restore'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Paintbrush className="w-3 h-3 shrink-0" />
                      <span>Restore</span>
                    </button>

                    <button
                      type="button"
                      data-testid="mobile-tool-pen-btn"
                      disabled={penDisabled}
                      onClick={activatePenTool}
                      className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors disabled:opacity-35 ${
                        activeManualTool === 'pen'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <PenTool className="w-3 h-3 shrink-0" />
                      <span>Pen</span>
                    </button>
                  </div>

                  {/* Single scrolling settings body filling ALL remaining height */}
                  <div
                    ref={mobileInlineScrollRef}
                    data-testid="mobile-inline-settings-scroll"
                    className="flex-1 min-h-0 overflow-y-auto studio-scroll overscroll-contain bg-white dark:bg-slate-900"
                  >
                    {activeManualTool ? (
                      <ManualToolPanel
                        variant="mobile-inline"
                        activeTool={activeManualTool}
                        onSelectTool={(tab) => openManualToolPanel(tab)}
                        hasCutout={Boolean(cutoutData)}
                        hairBrushSettings={hairBrushSettings}
                        onHairBrushSettingsChange={setHairBrushSettings}
                        penSettings={penSettings}
                        onPenSettingsChange={setPenSettings}
                        onClearPen={handleClearPen}
                        hasPenStrokes={!isPenLayerEmpty(penStrokes)}
                        zoom={studioViewZoom}
                        onZoomOut={() => setStudioViewZoom((z) => Math.max(1, Number((z > 2 ? z - 0.5 : z - 0.25).toFixed(2))))}
                        onZoomIn={() => setStudioViewZoom((z) => Math.min(8, Number((z >= 2 ? z + 1 : z + 0.5).toFixed(2))))}
                        onZoomReset={() => setStudioViewZoom(1)}
                        canUndo={activeManualTool === 'pen' ? penUndoStack.length > 1 : undoStack.length > 1}
                        canRedo={activeManualTool === 'pen' ? penRedoStack.length > 0 : redoStack.length > 0}
                        onUndo={activeManualTool === 'pen' ? handlePenUndo : handleUndo}
                        onRedo={activeManualTool === 'pen' ? handlePenRedo : handleRedo}
                        onReset={activeManualTool === 'pen' ? handleClearPen : handleResetToAiResult}
                        showVisaWarning={isSensitivePreset}
                        onChoose={handleManualToolChoose}
                        onDismissX={handleManualToolDismissX}
                      />
                    ) : (
                      <StudioControls {...controlsProps} mobileInline />
                    )}
                  </div>
                </section>
              </>
            );
          })()}

          {/* Tablet Docked Tool Settings Panel (768px - 1023px only; < 768px renders inline above) */}
          {manualToolPanelOpen && activeManualTool && (
            <div className="hidden md:block lg:hidden shrink-0 z-30">
              <ManualToolPanel
                variant="mobile-sheet"
                activeTool={activeManualTool}
                onSelectTool={(tab) => openManualToolPanel(tab)}
                hasCutout={Boolean(cutoutData)}
                hairBrushSettings={hairBrushSettings}
                onHairBrushSettingsChange={setHairBrushSettings}
                penSettings={penSettings}
                onPenSettingsChange={setPenSettings}
                onClearPen={handleClearPen}
                hasPenStrokes={!isPenLayerEmpty(penStrokes)}
                zoom={studioViewZoom}
                onZoomOut={() => setStudioViewZoom((z) => Math.max(1, Number((z > 2 ? z - 0.5 : z - 0.25).toFixed(2))))}
                onZoomIn={() => setStudioViewZoom((z) => Math.min(8, Number((z >= 2 ? z + 1 : z + 0.5).toFixed(2))))}
                onZoomReset={() => setStudioViewZoom(1)}
                canUndo={activeManualTool === 'pen' ? penUndoStack.length > 1 : undoStack.length > 1}
                canRedo={activeManualTool === 'pen' ? penRedoStack.length > 0 : redoStack.length > 0}
                onUndo={activeManualTool === 'pen' ? handlePenUndo : handleUndo}
                onRedo={activeManualTool === 'pen' ? handlePenRedo : handleRedo}
                onReset={activeManualTool === 'pen' ? handleClearPen : handleResetToAiResult}
                showVisaWarning={isSensitivePreset}
                onChoose={handleManualToolChoose}
                onDismissX={handleManualToolDismissX}
              />
            </div>
          )}

          {/* Desktop Right Settings / Manual Tool Settings Panel */}
          <aside
            data-testid="studio-editing-panel"
            className="hidden lg:flex shrink-0 flex-col min-h-0 border-l border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors"
            style={isDesktopViewport ? { width: `${desktopLayout.panelWidth}px` } : undefined}
          >
            {manualToolPanelOpen && activeManualTool ? (
              <ManualToolPanel
                variant="desktop-panel"
                activeTool={activeManualTool}
                onSelectTool={(tab) => openManualToolPanel(tab)}
                hasCutout={Boolean(cutoutData)}
                hairBrushSettings={hairBrushSettings}
                onHairBrushSettingsChange={setHairBrushSettings}
                penSettings={penSettings}
                onPenSettingsChange={setPenSettings}
                onClearPen={handleClearPen}
                hasPenStrokes={!isPenLayerEmpty(penStrokes)}
                zoom={studioViewZoom}
                onZoomOut={() => setStudioViewZoom((z) => Math.max(1, Number((z > 2 ? z - 0.5 : z - 0.25).toFixed(2))))}
                onZoomIn={() => setStudioViewZoom((z) => Math.min(8, Number((z >= 2 ? z + 1 : z + 0.5).toFixed(2))))}
                onZoomReset={() => setStudioViewZoom(1)}
                canUndo={activeManualTool === 'pen' ? penUndoStack.length > 1 : undoStack.length > 1}
                canRedo={activeManualTool === 'pen' ? penRedoStack.length > 0 : redoStack.length > 0}
                onUndo={activeManualTool === 'pen' ? handlePenUndo : handleUndo}
                onRedo={activeManualTool === 'pen' ? handlePenRedo : handleRedo}
                onReset={activeManualTool === 'pen' ? handleClearPen : handleResetToAiResult}
                showVisaWarning={isSensitivePreset}
                onChoose={handleManualToolChoose}
                onDismissX={handleManualToolDismissX}
              />
            ) : (
              <StudioControls {...controlsProps} />
            )}
          </aside>
          </div>
            );
          })()}

          {/* Compact floating toolbar shown after tapping Choose while tool stays active */}
          {floatingToolBarVisible && activeManualTool && (
            <ManualToolFloatingBar
              activeTool={activeManualTool}
              canUndo={activeManualTool === 'pen' ? penUndoStack.length > 1 : undoStack.length > 1}
              canRedo={activeManualTool === 'pen' ? penRedoStack.length > 0 : redoStack.length > 0}
              canDone={hasSessionStrokes}
              onOpenSettings={() => openManualToolPanel(activeManualTool)}
              onUndo={activeManualTool === 'pen' ? handlePenUndo : handleUndo}
              onRedo={activeManualTool === 'pen' ? handlePenRedo : handleRedo}
              onCancel={handleManualToolCancel}
              onDone={handleManualToolDone}
            />
          )}

          {/* Tablet Fixed Bottom Tool Bar (768px - 1023px only) */}
          {!activeManualTool && (
            <nav
              aria-label="Mobile studio tools"
              className="hidden md:flex lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 items-center justify-around px-1"
            >
              <button
                type="button"
                onClick={() => setToolMode('frame')}
                className={`flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors ${
                  toolMode === 'frame' ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <MousePointer2 className="w-4 h-4" />
                <span>Move</span>
              </button>
              <button
                type="button"
                data-testid="mobile-tool-erase-btn"
                disabled={brushDisabled}
                onClick={() => activateBrush('erase-gap')}
                className="flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg text-[10px] font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-35 transition-colors"
              >
                <Eraser className="w-4 h-4" />
                <span>Erase</span>
              </button>
              <button
                type="button"
                data-testid="mobile-tool-restore-btn"
                disabled={brushDisabled}
                onClick={() => activateBrush('restore-strand')}
                className="flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg text-[10px] font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-35 transition-colors"
              >
                <Paintbrush className="w-4 h-4" />
                <span>Restore</span>
              </button>
              <button
                type="button"
                data-testid="mobile-tool-pen-btn"
                disabled={penDisabled}
                onClick={activatePenTool}
                className="flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg text-[10px] font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-35 transition-colors"
              >
                <PenTool className="w-4 h-4" />
                <span>Pen</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCheckerboard((c) => !c)}
                className={`flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors ${
                  showCheckerboard ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <CheckerIcon className="w-4 h-4" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                disabled={undoStack.length <= 1 && penUndoStack.length <= 1}
                onClick={() => {
                  if (penUndoStack.length > 1) handlePenUndo();
                  else handleUndo();
                }}
                className="flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg text-[10px] font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-35"
              >
                <Undo2 className="w-4 h-4" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-lg text-[10px] font-semibold bg-blue-600 text-white"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Settings</span>
              </button>
            </nav>
          )}

          {/* Tablet Slide-Up Settings Sheet (768px - 1023px only) */}
          {mobileSheetOpen && (
            <div className="hidden md:flex lg:hidden fixed inset-0 z-50 flex-col justify-end">
              <div
                className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
                onClick={() => setMobileSheetOpen(false)}
              />
              <div className="relative z-10 max-h-[82vh] h-[72vh] rounded-t-2xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-studio-sheet">
                <div className="shrink-0 pt-2 pb-1 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {STUDIO_STEPS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveStep(s.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors ${
                          activeStep === s.id
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {s.shortLabel}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Close settings sheet"
                    onClick={() => setMobileSheetOpen(false)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <StudioControls {...controlsProps} />
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Landing / Upload View (Home or Country Page) */
        <>
          <main className="flex-1">
            <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
              <UploadStep
                onImageLoaded={handleImageLoaded}
                onError={(err) => setAppError(err)}
                title={activeCountryPage?.h1}
                subtitle={activeCountryPage?.subtitle}
                isUsPhotoPage={isUsPhotoPage}
                usPresetId={usPresetId}
                activeUsPreset={activeUsPreset}
                onSelectUsPreset={handleSelectUsPreset}
                isUkPhotoPage={isUkPhotoPage}
                ukPresetId={ukPresetId}
                activeUkPreset={activeUkPreset}
                onSelectUkPreset={handleSelectUkPreset}
                isSaudiPhotoPage={isSaudiPhotoPage}
                saudiPresetId={saudiPresetId}
                activeSaudiPreset={activeSaudiPreset}
                onSelectSaudiPreset={handleSelectSaudiPreset}
                isPakistanPhotoPage={isPakistanPhotoPage}
                pakistanPresetId={pakistanPresetId}
                activePakistanPreset={activePakistanPreset}
                onSelectPakistanPreset={handleSelectPakistanPreset}
                isIndiaPhotoPage={isIndiaPhotoPage}
                indiaPresetId={indiaPresetId}
                activeIndiaPreset={activeIndiaPreset}
                onSelectIndiaPreset={handleSelectIndiaPreset}
                nusukVariant={nusukVariant}
                onNusukVariantChange={handleNusukVariantChange}
                embassySize={embassySize}
                onEmbassySizeChange={handleEmbassySizeChange}
                saudiLang={saudiLang}
                onSaudiLangChange={setSaudiLang}
                onNavigatePath={navigateRoute}
                onOpenPrintStudio={handleOpenPrintSheet}
                countryGuide={activeCountryPage?.guide ?? null}
              />
            </section>
            {isSaudiPhotoPage && (
              <SaudiTravellerTools
                lang={saudiLang}
                activeStudioCanvas={activeExportSourceCanvas}
                onOpenPrintStudio={handleOpenPrintSheet}
              />
            )}
            {isPakistanPhotoPage && (
              <PakistanTravellerTools
                activeStudioCanvas={activeExportSourceCanvas}
                onOpenPrintStudio={handleOpenPrintSheet}
              />
            )}
            {isIndiaPhotoPage && (
              <IndiaSignatureTools
                activePresetId={indiaPresetId}
                onOpenPrintStudio={handleOpenPrintSheet}
              />
            )}
            {activeCountryPage ? (
              <CountryGuideSection
                config={activeCountryPage}
                activeUsPreset={activeUsPreset}
                activeUkPreset={activeUkPreset}
                activeSaudiPreset={activeSaudiPreset}
                activePakistanPreset={activePakistanPreset}
                activeIndiaPreset={activeIndiaPreset}
                saudiLang={saudiLang}
              />
            ) : (
              <>
                <LazyBelowFold>
                  <UiErrorBoundary label="help-centre">
                    <React.Suspense fallback={null}>
                      <HelpCentreSection
                        onRequestUpload={() => hiddenFileInputRef.current?.click()}
                        onOpenPrintStudio={handleOpenPrintSheet}
                        onNavigatePath={navigateRoute}
                      />
                    </React.Suspense>
                  </UiErrorBoundary>
                </LazyBelowFold>
                <UiErrorBoundary label="home-explore">
                  <React.Suspense fallback={null}>
                    <HomeExploreSection
                      onSelectPresetAndUpload={(presetId, nextBgColor, customMm) => {
                        setSelectedPreset(presetId);
                        if (presetId === 'custom' && customMm) {
                          setCustomWidth(customMm.widthMm);
                          setCustomHeight(customMm.heightMm);
                          setCustomUnit('mm');
                        }
                        if (nextBgColor) setBgColor(nextBgColor);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        window.setTimeout(() => hiddenFileInputRef.current?.click(), 180);
                      }}
                      onOpenPrintStudio={handleOpenPrintSheet}
                      onNavigatePath={navigateRoute}
                    />
                  </React.Suspense>
                </UiErrorBoundary>
                <ContentSection />
                <FaqSection />
                <BottomCtaBanner onUploadClick={() => hiddenFileInputRef.current?.click()} />
                <UiErrorBoundary label="studio-guides">
                  <React.Suspense fallback={null}>
                    <StudioGuidesSection />
                  </React.Suspense>
                </UiErrorBoundary>
              </>
            )}
          </main>
          <Footer onOpenModal={(type) => navigateInfoPage(type)} onNavigatePath={navigateRoute} />
        </>
      )}
      </div>

      {isStudioMode && (
        <UiErrorBoundary
          label="studio-extras"
          fallback={
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-6 text-center text-sm text-slate-600 dark:text-slate-300">
              Studio helper tools could not load right now. Your photo studio is unaffected — refresh the page to try again.
            </div>
          }
        >
          <React.Suspense
            fallback={
              <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Loading studio helper tools...
              </div>
            }
          >
            <StudioExtrasSection
              sourceCanvas={previewSourceCanvas}
              originalPhoto={originalImage}
              backdropSpec={{
                mode: backgroundFillMode,
                solidHex: resolveSolidHexFromState(bgColor, customColor),
                gradient: backgroundFillMode === 'gradient' ? studioGradient : undefined,
                customImage: backgroundFillMode === 'image' ? customBgImage : null
              }}
              crop={crop}
              extras={previewRenderExtras}
              selectedPreset={selectedPreset}
              customWidth={customWidth}
              customHeight={customHeight}
              customUnit={customUnit}
              outputWidthPx={outputDims.widthPx}
              outputHeightPx={outputDims.heightPx}
              bgPolicy={bgPolicy}
              activeStep={activeStep}
              exportFormat={exportFormat}
              downloadPreset={downloadPreset}
              customTargetKb={customTargetKb}
              bgColor={bgColor}
              customColor={customColor}
              sharedPresetNotice={sharedPresetNotice}
              onApplyFormRules={(patch: FormRulesApplyPatch) => {
                if (patch.selectedPreset) {
                  setSelectedPreset(patch.selectedPreset);
                }
                if (typeof patch.customWidth === 'number') setCustomWidth(patch.customWidth);
                if (typeof patch.customHeight === 'number') setCustomHeight(patch.customHeight);
                if (patch.customUnit) setCustomUnit(patch.customUnit);
                if (patch.exportFormat) setExportFormat(patch.exportFormat);
                if (patch.downloadPreset) setDownloadPreset(patch.downloadPreset);
                if (typeof patch.customTargetKb === 'number') {
                  setCustomTargetKb(patch.customTargetKb);
                }
                if (!patch.backgroundBlockedByPolicy && patch.backgroundFillMode === 'solid') {
                  setBackgroundFillMode('solid');
                  if (patch.customColor) setCustomColor(patch.customColor);
                  if (patch.bgColor) setBgColor(patch.bgColor);
                }
              }}
              onShowMeTip={(tip: SmartTipItem) => {
                setActiveStep(tip.step);
                if (tip.id === 'brush-tricks' && cutoutData && !isProcessing && !isRunningMaxQuality) {
                  setToolMode('hair-brush');
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
                if (tipHighlightTimerRef.current) {
                  window.clearTimeout(tipHighlightTimerRef.current);
                }
                window.setTimeout(() => {
                  const target =
                    (document.querySelector(tip.targetSelector) as HTMLElement | null) ||
                    (tip.fallbackSelector
                      ? (document.querySelector(tip.fallbackSelector) as HTMLElement | null)
                      : null);
                  if (!target) return;
                  document
                    .querySelectorAll('.cz-tip-highlight-ring')
                    .forEach((el) => el.classList.remove('cz-tip-highlight-ring'));
                  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  target.classList.add('cz-tip-highlight-ring');
                  tipHighlightTimerRef.current = window.setTimeout(() => {
                    target.classList.remove('cz-tip-highlight-ring');
                  }, 2900);
                }, 220);
              }}
            />
          </React.Suspense>
        </UiErrorBoundary>
      )}

      <PrintSheetModal
        open={printSheetOpen}
        photoCanvas={printPhotoCanvas}
        initialPresetId={selectedPreset}
        initialPrintPresetId={
          activeSaudiPreset?.printPresetId ??
          activePakistanPreset?.printPresetId ??
          activeIndiaPreset?.printPresetId ??
          (activeCountryPage?.id === 'saudi-iqama' ? 'saudi_iqama' : undefined)
        }
        onClose={() => setPrintSheetOpen(false)}
      />
      <HdCompareModal
        open={hdCompareOpen}
        beforeCanvas={hdBeforeCanvas}
        result={hdResult}
        autoEnhance={hdAutoEnhance}
        onAutoEnhanceChange={setHdAutoEnhance}
        hdrLook={hdHdrLook}
        onHdrLookChange={setHdHdrLook}
        onDownload={handleDownloadHd}
        onClose={() => setHdCompareOpen(false)}
      />
      <ErrorModal error={appError} onClose={() => setAppError(null)} />

      {bgCompareOpen && (
        <ErrorBoundary
          variant="feature"
          featureName="Background Compare"
          onClose={() => setBgCompareOpen(false)}
        >
          <React.Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 text-xs text-white">
                Loading Background Compare…
              </div>
            }
          >
            <BackgroundCompareModal
              open={bgCompareOpen}
              onClose={() => setBgCompareOpen(false)}
              sourceCanvas={previewSourceCanvas}
              targetWidth={outputDims.widthPx}
              targetHeight={outputDims.heightPx}
              crop={crop}
              extras={previewRenderExtras}
              policy={bgPolicy}
              previewCount={previewCount}
              onPreviewCountChange={setPreviewCount}
              previewOptions={bgPreviewOptions}
              activeOptionId={
                backgroundFillMode === 'gradient'
                  ? bgPreviewOptions.find(
                      (o) => o.mode === 'gradient' && o.gradient?.id === studioGradient.id
                    )?.id ?? null
                  : backgroundFillMode === 'image'
                  ? 'custom_image'
                  : bgPreviewOptions.find(
                      (o) =>
                        o.mode === 'solid' &&
                        o.hex === resolveSolidHexFromState(bgColor, customColor)
                    )?.id ?? null
              }
              customBgImage={customBgImage}
              studioGradient={studioGradient}
              onApplyOption={handleSelectBgPreviewOption}
            />
          </React.Suspense>
        </ErrorBoundary>
      )}

      {templatesModalOpen && !isSensitivePreset && (
        <ErrorBoundary
          variant="feature"
          featureName="Templates"
          modalOverlay
          onClose={() => setTemplatesModalOpen(false)}
        >
          <React.Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 text-xs text-white">
                Loading Templates…
              </div>
            }
          >
            <TemplatesModal
              sourceCanvas={previewSourceCanvas instanceof HTMLCanvasElement ? previewSourceCanvas : originalExportCanvas}
              bgColor={bgColor}
              customColor={customColor}
              crop={crop}
              photoTransform={photoTransform}
              targetWidth={outputDims.widthPx}
              targetHeight={outputDims.heightPx}
              value={templateLook}
              backgroundValue={templateBackgroundState}
              frameValue={templateFrameState}
              isSensitivePreset={isSensitivePreset}
              requiredPlainHex={bgPolicy.allowedSolidHexes?.[0] ?? null}
              onApply={(next, nextBg, nextFrame) => {
                setTemplateLook(next);
                setTemplateBackgroundState(nextBg);
                setTemplateFrameState(nextFrame);
                setTemplateBeforeAfter(false);
              }}
              onReset={() => {
                setTemplateLook({
                  templateId: null,
                  strength: DEFAULT_TEMPLATE_LOOK_STATE.strength,
                  sliders: { ...DEFAULT_TEMPLATE_LOOK_SLIDERS }
                });
                setTemplateBackgroundState({
                  backgroundId: null,
                  sliders: { ...DEFAULT_BACKGROUND_SLIDERS }
                });
                setTemplateFrameState({ ...DEFAULT_TEMPLATE_FRAME_STATE });
                setTemplateBeforeAfter(false);
              }}
              onClose={() => setTemplatesModalOpen(false)}
            />
          </React.Suspense>
        </ErrorBoundary>
      )}

      {photoReportOpen && fullPhotoReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo Report"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPhotoReportOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 overflow-y-auto"
        >
          <div className="w-full max-w-md">
            <ErrorBoundary
              variant="feature"
              featureName="Photo Report"
              onClose={() => setPhotoReportOpen(false)}
            >
              <React.Suspense
                fallback={
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    Loading Photo Report…
                  </div>
                }
              >
                <PhotoReportPanel
                  report={fullPhotoReport}
                  isSensitivePreset={isSensitivePreset}
                  earsConfirmed={earsConfirmed}
                  onEarsConfirmedChange={setEarsConfirmed}
                  onAutoFix={handleAutoFix}
                  onRetake={() => {
                    setPhotoReportOpen(false);
                    setCameraCoachOpen(true);
                  }}
                  onUploadReplacement={() => {
                    setPhotoReportOpen(false);
                    hiddenFileInputRef.current?.click();
                  }}
                  onClose={() => setPhotoReportOpen(false)}
                />
              </React.Suspense>
            </ErrorBoundary>
          </div>
        </div>
      )}

      {cameraCoachOpen && (
        <ErrorBoundary
          variant="feature"
          featureName="Live Camera Coach"
          onClose={() => setCameraCoachOpen(false)}
        >
          <React.Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 text-xs text-white">
                Loading Camera Coach…
              </div>
            }
          >
            <LiveCameraCoach
              isModal
              guide={activeCountryPage?.guide ?? null}
              onCancel={() => setCameraCoachOpen(false)}
              onUploadFallback={() => {
                setCameraCoachOpen(false);
                hiddenFileInputRef.current?.click();
              }}
              onCapture={async (blob) => {
                setCameraCoachOpen(false);
                try {
                  const imgEl = await loadImageWithExifFix(blob);
                  handleImageLoaded(imgEl, blob);
                } catch {
                  setAppError({
                    title: 'Failed to Load Photo',
                    message: 'Could not read the captured photo. Please try again or upload a file.'
                  });
                }
              }}
            />
          </React.Suspense>
        </ErrorBoundary>
      )}

      {pendingLeavePath !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-edits-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] animate-studio-fade"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="unsaved-edits-title" className="text-base font-bold text-slate-900 dark:text-white">
                  Unsaved photo edits
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  You have unsaved edits on this photo. Leaving now will discard your current studio work unless you download or save first.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingLeavePath(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all duration-200 ease-out active:scale-95"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => performNavigate(pendingLeavePath)}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-xs sm:text-sm font-semibold text-white transition-all duration-200 ease-out active:scale-95"
              >
                Leave & Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
