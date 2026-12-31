import React, { useEffect, useId, useRef, useState } from 'react';
import { GripHorizontal, Minimize2, RotateCcw, X } from 'lucide-react';
import type { BodyEdgeSettings, HairSettings } from '../types';
import type { PhotoAdjustSettings, PhotoQualityReport } from '../utils/photoEffects';
import type { FaceMetrics } from '../utils/faceAnalysis';
import {
  computeSafeZillyPosition,
  matchToolHelp,
  readZillyDismissed,
  saveZillyDismissed,
  selectNextZillyTip,
  type ZillyTip,
  type ZillyTipId,
  type ZillyToolHelp
} from '../utils/zillyHelper';

export interface ZillyHelperBotProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  hasCutout: boolean;
  usedLocalFallback: boolean;
  qualityReport: PhotoQualityReport | null;
  faceMetrics: FaceMetrics | null;
  imageWidth: number;
  imageHeight: number;
  hairSettings: HairSettings | null;
  bodySettings: BodyEdgeSettings | null;
  photoAdjust: PhotoAdjustSettings | null;
  softLightEnabled: boolean;
  selectedPreset: string;
  activeCountryPath?: string | null;
  onResetToAiResult?: () => void;
}

const BOT_SIZE = 54;

const ZillySvg: React.FC<{ idSuffix: string }> = ({ idSuffix }) => (
  <svg
    width={BOT_SIZE}
    height={BOT_SIZE}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className="drop-shadow-[0_6px_12px_rgba(59,59,255,0.28)]"
  >
    <defs>
      <linearGradient id={`zilly-body-${idSuffix}`} x1="8" y1="10" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#00c6ff" />
        <stop offset="48%" stopColor="#3b3bff" />
        <stop offset="82%" stopColor="#8b2cf5" />
        <stop offset="100%" stopColor="#ff3d9a" />
      </linearGradient>
      <linearGradient id={`zilly-visor-${idSuffix}`} x1="16" y1="22" x2="48" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0f172a" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
    </defs>

    {/* Antenna */}
    <line x1="32" y1="14" x2="32" y2="7" stroke="#3b3bff" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="32" cy="5.5" r="3" fill="#00c6ff" stroke="#ffffff" strokeWidth="1" />

    {/* Waving left arm */}
    <g className="cz-zilly-wave" style={{ transformOrigin: '13px 40px' }}>
      <path d="M13 40 C7 37, 6 30, 8 25" stroke="#8b2cf5" strokeWidth="4" strokeLinecap="round" />
      <circle cx="8" cy="24" r="2.8" fill="#ff3d9a" />
    </g>

    {/* Right ear/arm nub */}
    <rect x="50" y="29" width="5" height="10" rx="2.5" fill="#00c6ff" />
    <rect x="9" y="29" width="5" height="10" rx="2.5" fill="#ff3d9a" />

    {/* Head / Body shell */}
    <rect
      x="12"
      y="14"
      width="40"
      height="36"
      rx="15"
      fill={`url(#zilly-body-${idSuffix})`}
      stroke="#ffffff"
      strokeWidth="2"
    />

    {/* Face visor */}
    <rect x="17" y="22" width="30" height="18" rx="8" fill={`url(#zilly-visor-${idSuffix})`} />

    {/* Blinking eyes */}
    <g className="cz-zilly-blink" style={{ transformOrigin: '32px 31px' }}>
      <circle cx="25.5" cy="31" r="3.1" fill="#00c6ff" />
      <circle cx="38.5" cy="31" r="3.1" fill="#00c6ff" />
      <circle cx="26.5" cy="29.9" r="1" fill="#ffffff" />
      <circle cx="39.5" cy="29.9" r="1" fill="#ffffff" />
    </g>

    {/* Subtle smile */}
    <path d="M27.5 36.2 Q32 39 36.5 36.2" stroke="#ff6fb5" strokeWidth="1.8" strokeLinecap="round" fill="none" />

    {/* Small base hover feet */}
    <rect x="21" y="51" width="7" height="4.5" rx="2.2" fill="#3b3bff" />
    <rect x="36" y="51" width="7" height="4.5" rx="2.2" fill="#8b2cf5" />
    <ellipse cx="32" cy="59" rx="11" ry="2.2" fill="rgba(15,23,42,0.18)" />
  </svg>
);

const ZillyHelperBot: React.FC<ZillyHelperBotProps> = ({
  containerRef,
  hasCutout,
  usedLocalFallback,
  qualityReport,
  faceMetrics,
  imageWidth,
  imageHeight,
  hairSettings,
  bodySettings,
  photoAdjust,
  softLightEnabled,
  selectedPreset,
  activeCountryPath,
  onResetToAiResult
}) => {
  const idSuffix = useId().replace(/:/g, '');
  const [permanentlyDismissed, setPermanentlyDismissed] = useState<boolean>(() => readZillyDismissed());
  const [closedForSession, setClosedForSession] = useState(false);
  const [minimised, setMinimised] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [stageDims, setStageDims] = useState<{ w: number; h: number }>({ w: 800, h: 600 });

  const [seenTipIds, setSeenTipIds] = useState<Set<ZillyTipId>>(() => new Set());
  const [activeTip, setActiveTip] = useState<ZillyTip | null>(null);
  const [toolHelp, setToolHelp] = useState<ZillyToolHelp | null>(null);

  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({ x: 10, y: 12 }));
  const [userDragged, setUserDragged] = useState(false);
  const dragRef = useRef<{ active: boolean; pointerId: number; offsetX: number; offsetY: number; moved: boolean }>({
    active: false,
    pointerId: -1,
    offsetX: 0,
    offsetY: 0,
    moved: false
  });
  const rootRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef(pos);
  posRef.current = pos;

  // Initial safe corner position on outer rail once mounted / resized
  useEffect(() => {
    const syncBounds = () => {
      const el = containerRef.current;
      if (!el) return;
      const w = el.clientWidth || 320;
      const h = el.clientHeight || 320;
      setStageDims({ w, h });
      setPos((prev) => {
        if (!userDragged) {
          const anchorY = w < 640 ? h - BOT_SIZE : 48;
          return computeSafeZillyPosition(w - 16, anchorY, w, h, BOT_SIZE, BOT_SIZE);
        }
        return {
          x: Math.max(8, Math.min(Math.max(8, w - BOT_SIZE - 8), prev.x)),
          y: Math.max(8, Math.min(Math.max(8, h - BOT_SIZE - 8), prev.y))
        };
      });
    };
    syncBounds();
    window.addEventListener('resize', syncBounds);
    return () => window.removeEventListener('resize', syncBounds);
  }, [containerRef, userDragged]);

  // Evaluate rule-based tips when context changes; show ONE unseen tip at a time, never repeat
  const lastTipTriggerSigRef = useRef<string>('');
  useEffect(() => {
    if (!hasCutout || permanentlyDismissed || closedForSession) return;
    if (activeTip || toolHelp) return;

    const triggerSig = [
      usedLocalFallback ? '1' : '0',
      qualityReport?.isBlurry ? 'b' : '',
      qualityReport?.isLowResolution ? 'r' : '',
      qualityReport?.isTooDark ? 'd' : '',
      imageWidth < 400 || imageHeight < 400 ? 's' : '',
      softLightEnabled ? 'sl' : '',
      selectedPreset,
      activeCountryPath || '',
      hairSettings ? `${hairSettings.edgeCleanupPx},${hairSettings.edgeSoftnessPx},${hairSettings.gapCleaner},${hairSettings.fineStrands},${hairSettings.colorSpillRemoval}` : '',
      bodySettings ? `${bodySettings.cleanupPx},${bodySettings.softnessPx}` : '',
      photoAdjust ? `${photoAdjust.brightness},${photoAdjust.contrast},${photoAdjust.warmth},${photoAdjust.sharpness}` : ''
    ].join('|');

    if (lastTipTriggerSigRef.current === triggerSig) return;

    const next = selectNextZillyTip(
      {
        hasCutout,
        usedLocalFallback,
        qualityReport,
        faceMetrics,
        imageWidth,
        imageHeight,
        hairSettings,
        bodySettings,
        photoAdjust,
        softLightEnabled,
        selectedPreset,
        activeCountryPath
      },
      seenTipIds
    );
    lastTipTriggerSigRef.current = triggerSig;
    if (next) {
      setActiveTip(next);
      setSeenTipIds((prev) => {
        const copy = new Set(prev);
        copy.add(next.id);
        return copy;
      });
    }
  }, [
    hasCutout,
    permanentlyDismissed,
    closedForSession,
    usedLocalFallback,
    qualityReport,
    faceMetrics,
    imageWidth,
    imageHeight,
    hairSettings,
    bodySettings,
    photoAdjust,
    softLightEnabled,
    selectedPreset,
    activeCountryPath,
    activeTip,
    toolHelp,
    seenTipIds
  ]);

  // Track hovered tool (desktop) or tapped tool (mobile) and glide along safe outer rail
  useEffect(() => {
    if (!hasCutout || permanentlyDismissed || closedForSession) return;

    const extractHelp = (target: EventTarget | null): { help: ZillyToolHelp; rect: DOMRect } | null => {
      if (!(target instanceof Element)) return null;
      if (rootRef.current?.contains(target)) return null;
      const interactive = target.closest('button, [role="button"], [role="tab"], input[type="range"], label, a');
      if (!interactive) return null;

      const candidates = [
        interactive.getAttribute('data-zilly-tip'),
        interactive.getAttribute('aria-label'),
        interactive.getAttribute('title'),
        interactive.textContent
      ];
      for (const c of candidates) {
        const help = matchToolHelp(c);
        if (help) {
          return { help, rect: interactive.getBoundingClientRect() };
        }
      }
      return null;
    };

    const moveTowardRect = (rect: DOMRect) => {
      if (userDragged) return;
      const stage = containerRef.current;
      if (!stage) return;
      const stageRect = stage.getBoundingClientRect();
      if (stageRect.width < 120 || stageRect.height < 120) return;
      const anchorX = rect.left + rect.width / 2 - stageRect.left;
      const anchorY = rect.top + rect.height / 2 - stageRect.top;
      setPos(computeSafeZillyPosition(anchorX, anchorY, stageRect.width, stageRect.height, BOT_SIZE, BOT_SIZE));
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const found = extractHelp(e.target);
      if (!found) return;
      setToolHelp(found.help);
      setActiveTip(null);
      moveTowardRect(found.rect);
    };

    const onPointerDown = (e: PointerEvent) => {
      const found = extractHelp(e.target);
      if (!found) return;
      setToolHelp(found.help);
      setActiveTip(null);
      moveTowardRect(found.rect);
    };

    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [hasCutout, permanentlyDismissed, closedForSession, containerRef, userDragged]);

  if (!hasCutout || permanentlyDismissed || closedForSession) return null;

  const containerW = containerRef.current?.clientWidth || stageDims.w || 320;
  const isCompactMobile = containerW < 640;
  const onLeftRail = pos.x < containerW * 0.5;

  const handleDragStart = (e: React.PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    const stage = containerRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left - posRef.current.x,
      offsetY: e.clientY - rect.top - posRef.current.y,
      moved: false
    };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* noop */ }
  };

  const handleDragMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const stage = containerRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const nextX = Math.max(8, Math.min(Math.max(8, rect.width - BOT_SIZE - 8), e.clientX - rect.left - dragRef.current.offsetX));
    const nextY = Math.max(8, Math.min(Math.max(8, rect.height - BOT_SIZE - 8), e.clientY - rect.top - dragRef.current.offsetY));
    if (Math.abs(nextX - posRef.current.x) > 3 || Math.abs(nextY - posRef.current.y) > 3) {
      dragRef.current.moved = true;
      setUserDragged(true);
    }
    setPos({ x: Math.round(nextX), y: Math.round(nextY) });
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const wasTap = !dragRef.current.moved;
    dragRef.current.active = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
    if (wasTap && minimised) {
      setMinimised(false);
    }
  };

  const handleDontShowAgain = () => {
    saveZillyDismissed(true);
    setPermanentlyDismissed(true);
  };

  const bubbleContent = toolHelp
    ? {
        heading: toolHelp.title,
        text: toolHelp.body,
        next: toolHelp.nextStep,
        action: null as { label: string; onClick: () => void } | null
      }
    : activeTip
    ? {
        heading: activeTip.title,
        text: activeTip.body,
        next: null as string | null,
        action:
          activeTip.actionType === 'reset-ai' && onResetToAiResult
            ? { label: activeTip.actionLabel || 'Reset to AI result', onClick: () => { onResetToAiResult(); setActiveTip(null); } }
            : null
      }
    : null;

  const bubbleCard = !minimised && bubbleContent ? (
    <div
      data-testid="zilly-bubble"
      className={
        isCompactMobile
          ? 'pointer-events-auto fixed inset-x-2.5 bottom-2.5 z-50 rounded-2xl bg-white/98 dark:bg-slate-900/98 border border-slate-200 dark:border-slate-700 backdrop-blur-md shadow-2xl p-3 text-left'
          : `pointer-events-auto absolute top-0 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 backdrop-blur-md shadow-xl p-2.5 text-left ${
              onLeftRail ? 'left-[62px]' : 'right-[62px]'
            }`
      }
      style={isCompactMobile ? undefined : { width: '202px' }}
    >
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          {!isCompactMobile && (
            <span
              aria-hidden="true"
              onPointerDown={handleDragStart}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              onPointerCancel={handleDragEnd}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing touch-none shrink-0"
              title="Drag Zilly"
            >
              <GripHorizontal className="w-3.5 h-3.5" />
            </span>
          )}
          <p className="text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight truncate">
            {bubbleContent.heading}
          </p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            data-testid="zilly-minimise-btn"
            onClick={() => setMinimised(true)}
            aria-label="Minimise Zilly"
            title="Minimise"
            className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Minimize2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            data-testid="zilly-close-btn"
            onClick={() => setClosedForSession(true)}
            aria-label="Close Zilly"
            title="Close"
            className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      <p className="mt-1.5 text-[11px] leading-snug text-slate-700 dark:text-slate-200">
        {bubbleContent.text}
      </p>
      {bubbleContent.next && (
        <p className="mt-1 text-[10px] leading-snug font-medium text-blue-700 dark:text-cyan-300">
          Next: {bubbleContent.next}
        </p>
      )}

      {bubbleContent.action && (
        <button
          type="button"
          data-testid="zilly-action-btn"
          onClick={bubbleContent.action.onClick}
          className="mt-2 w-full px-2 py-1.5 rounded-lg bg-gradient-to-r from-[#3b3bff] to-[#8b2cf5] hover:opacity-95 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 active:scale-95 transition-opacity"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{bubbleContent.action.label}</span>
        </button>
      )}

      <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="zilly-dont-show-btn"
          onClick={handleDontShowAgain}
          className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2"
        >
          Don&apos;t show again
        </button>
        <button
          type="button"
          data-testid="zilly-dismiss-tip-btn"
          onClick={() => { setActiveTip(null); setToolHelp(null); }}
          className="text-[10px] font-bold text-[#3b3bff] dark:text-[#00c6ff] hover:underline"
        >
          Got it
        </button>
      </div>
    </div>
  ) : null;

  return (
    <>
      <div
        ref={rootRef}
        data-testid="zilly-helper-root"
        className="pointer-events-none absolute z-30 left-0 top-0"
        style={{
          width: `${BOT_SIZE}px`,
          height: `${BOT_SIZE}px`,
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
          transition: dragRef.current.active ? 'none' : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        {/* Draggable Robot Avatar */}
        <button
          type="button"
          data-testid="zilly-avatar-btn"
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          aria-label={minimised ? 'Expand Zilly helper bot' : 'Drag Zilly helper bot'}
          title="Drag Zilly anywhere"
          className="pointer-events-auto relative shrink-0 w-[54px] h-[54px] rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff] cursor-grab active:cursor-grabbing touch-none cz-zilly-float"
        >
          <ZillySvg idSuffix={idSuffix} />
          {minimised && bubbleContent && (
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-[#ff3d9a] ring-2 ring-white dark:ring-slate-900"
            />
          )}
        </button>

        {/* Desktop speech bubble anchored cleanly inward from avatar rail */}
        {!isCompactMobile && bubbleCard}
      </div>

      {/* Mobile speech bubble docked cleanly at viewport bottom so it never covers the face */}
      {isCompactMobile && bubbleCard}
    </>
  );
};

export default ZillyHelperBot;
