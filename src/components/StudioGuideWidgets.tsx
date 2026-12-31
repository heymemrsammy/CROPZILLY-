import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Scissors, Sparkles } from 'lucide-react';
import {
  GUIDE_BG_SWATCHES,
  GUIDE_SIZE_PRESETS,
  GUIDE_UPSCALE_TIERS,
  interpolateCompressionKb,
  type StudioGuideId
} from '../data/studioGuidesData';

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const MiniPortraitSvg: React.FC<{
  shirtFill?: string;
  skinFill?: string;
  hairFill?: string;
  className?: string;
}> = ({ shirtFill = '#0f172a', skinFill = '#ecc29f', hairFill = '#1f1814', className = 'w-full h-full' }) => (
  <svg viewBox="0 0 80 96" aria-hidden="true" className={className}>
    <path d="M12 96 C16 66, 28 58, 40 58 C52 58, 64 66, 68 96 Z" fill={shirtFill} />
    <path d="M32 58 L40 74 L48 58 Z" fill="#f1f5f9" />
    <rect x="35" y="46" width="10" height="14" rx="4" fill={skinFill} />
    <path d="M25 36 C24 18, 32 13, 40 13 C48 13, 56 18, 55 36 Z" fill={hairFill} />
    <ellipse cx="40" cy="36" rx="13.5" ry="16" fill={skinFill} />
    <path d="M26 32 C27 19, 33 16, 40 16 C47 16, 53 19, 54 32 C50 24, 45 22, 40 22 C35 22, 30 24, 26 32 Z" fill={hairFill} />
    <circle cx="35" cy="36" r="1.4" fill="#181210" />
    <circle cx="45" cy="36" r="1.4" fill="#181210" />
    <path d="M36 43 Q40 46 44 43" stroke="#9a6445" strokeWidth="1.4" strokeLinecap="round" fill="none" />
  </svg>
);

/** Article 1 Widget: Live clickable background swatches + animated Name/Date strip toggle */
const BackgroundStripWidget: React.FC = () => {
  const [swatchId, setSwatchId] = useState<'white' | 'light-blue' | 'dark-blue'>('light-blue');
  const [showStrip, setShowStrip] = useState(true);

  const active = GUIDE_BG_SWATCHES.find((s) => s.id === swatchId) ?? GUIDE_BG_SWATCHES[1];

  return (
    <div
      data-testid="sg-widget-backgrounds"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-950/75 p-3.5 flex flex-col sm:flex-row items-center gap-3.5"
    >
      <div
        className="relative shrink-0 w-24 h-28 rounded-xl overflow-hidden border border-slate-300/80 dark:border-slate-700 shadow-sm flex flex-col justify-end transition-colors duration-300"
        style={{ backgroundColor: active.hex }}
      >
        <div className="w-full h-full flex items-end justify-center px-1 pt-1">
          <MiniPortraitSvg className="w-20 h-24 block" />
        </div>
        <div
          className={`absolute inset-x-0 bottom-0 bg-white/95 border-t border-slate-300 text-slate-900 text-center py-1 px-1 transition-all duration-300 ${
            showStrip ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-full pointer-events-none'
          }`}
        >
          <p className="text-[7px] font-extrabold tracking-tight leading-none">ALI RAZA</p>
          <p className="text-[6.5px] font-mono text-slate-600 leading-none mt-0.5">14-08-2026</p>
        </div>
      </div>

      <div className="flex-1 min-w-0 w-full space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preview background colours">
          {GUIDE_BG_SWATCHES.map((sw) => {
            const isSelected = sw.id === swatchId;
            return (
              <button
                key={sw.id}
                type="button"
                data-testid={`sg-swatch-${sw.id}`}
                aria-pressed={isSelected}
                onClick={() => setSwatchId(sw.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isSelected
                    ? 'border-indigo-500 dark:border-sky-400 bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-[0_0_12px_-3px_rgba(79,70,229,0.5)]'
                    : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                  style={{ backgroundColor: sw.hex }}
                />
                <span>{sw.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            HEX: {active.hex}
          </span>
          <button
            type="button"
            data-testid="sg-strip-toggle"
            aria-pressed={showStrip}
            onClick={() => setShowStrip((prev) => !prev)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap ${
              showStrip
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-[0_0_12px_-2px_rgba(79,70,229,0.65)]'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            Name/Date: {showStrip ? 'On' : 'Off'}
          </button>
        </div>
      </div>
    </div>
  );
};

/** Article 2 Widget: Live glowing 300 DPI crop frame resizing between Stamp / Passport / US 2×2 */
const DpiSizingWidget: React.FC = () => {
  const [presetId, setPresetId] = useState<'stamp' | 'passport' | 'us-visa'>('passport');
  const active = GUIDE_SIZE_PRESETS.find((p) => p.id === presetId) ?? GUIDE_SIZE_PRESETS[1];

  return (
    <div
      data-testid="sg-widget-sizing"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-950/75 p-3.5 flex flex-col sm:flex-row items-center gap-3.5"
    >
      <div className="shrink-0 w-28 h-28 flex items-center justify-center rounded-xl bg-slate-200/70 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
        <div
          data-testid="sg-crop-frame"
          style={{ width: `${active.frameW}px`, height: `${active.frameH}px` }}
          className="relative rounded-md border-2 border-sky-500 dark:border-cyan-400 bg-white dark:bg-slate-950 shadow-[0_0_16px_-2px_rgba(14,165,233,0.55)] overflow-hidden transition-all duration-300 ease-out flex items-end justify-center"
        >
          <MiniPortraitSvg className="w-[82%] h-[86%]" />
          {/* Dashed auto-center face ellipse */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[14%] left-1/2 -translate-x-1/2 w-[48%] h-[42%] rounded-full border border-dashed border-sky-500/85 dark:border-cyan-300/85"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-1/2 border-l border-dashed border-indigo-400/35"
          />
        </div>
      </div>

      <div className="flex-1 min-w-0 w-full space-y-2.5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="300 DPI size presets">
          {GUIDE_SIZE_PRESETS.map((preset) => {
            const isSelected = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`sg-size-${preset.id}`}
                aria-pressed={isSelected}
                onClick={() => setPresetId(preset.id)}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap ${
                  isSelected
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 border-transparent text-white shadow-[0_0_14px_-2px_rgba(56,189,248,0.65)]'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div>
          <p data-testid="sg-size-readout" className="text-xs font-mono font-bold text-slate-900 dark:text-white tabular-nums">
            {active.pxLabel}
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
            {active.useLabel}
          </p>
        </div>
      </div>
    </div>
  );
};

/** Article 3 Widget: Interactive Before/After hair fringe vs clean edge-glow split */
const HairEdgeWidget: React.FC = () => {
  const [splitPct, setSplitPct] = useState(52);

  return (
    <div
      data-testid="sg-widget-hair"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-950/75 p-3.5 space-y-2.5"
    >
      <div className="relative h-24 w-full rounded-xl overflow-hidden border border-slate-300/80 dark:border-slate-700 bg-checkered select-none">
        {/* Clean isolated right side */}
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/5 dark:bg-slate-950/40">
          <div className="relative w-24 h-24 flex items-end justify-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-14 h-16 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.45) 0%, transparent 72%)' }}
            />
            <MiniPortraitSvg className="relative w-20 h-24" />
          </div>
        </div>

        {/* Left side (Before: amber fringe halo over solid room wall) */}
        <div
          className="absolute inset-0 flex items-center justify-center bg-slate-300 dark:bg-slate-700"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        >
          <div className="relative w-24 h-24 flex items-end justify-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 w-16 h-18 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.58) 0%, transparent 72%)' }}
            />
            <MiniPortraitSvg className="relative w-20 h-24" />
          </div>
        </div>

        {/* Glowing divider */}
        <div
          aria-hidden="true"
          style={{ left: `${splitPct}%` }}
          className="pointer-events-none absolute inset-y-0 -translate-x-1/2 w-[2px] bg-gradient-to-b from-cyan-300 via-sky-500 to-indigo-500 shadow-[0_0_10px_rgba(56,189,248,0.95)]"
        />

        <span className="pointer-events-none absolute top-1.5 left-2 px-1.5 py-0.5 rounded bg-amber-950/75 text-amber-100 text-[9px] font-bold">
          Before · Fringe
        </span>
        <span className="pointer-events-none absolute top-1.5 right-2 px-1.5 py-0.5 rounded bg-sky-600/90 text-white text-[9px] font-bold shadow-[0_0_8px_rgba(56,189,248,0.7)]">
          After · Clean
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <label htmlFor="sg-hair-slider" className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
          Split
        </label>
        <input
          id="sg-hair-slider"
          type="range"
          min={15}
          max={85}
          value={splitPct}
          onChange={(e) => setSplitPct(Number(e.target.value))}
          className="studio-slider flex-1"
          aria-label="Compare hair edge before and after cleanup"
        />
        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 w-9 text-right">
          {splitPct}%
        </span>
      </div>
    </div>
  );
};

/** Article 4 Widget: Animated KB compression drop from 1188 KB to 46 KB (Portal Ready ✓) */
const KbCompressorWidget: React.FC = () => {
  const [progress, setProgress] = useState(1);
  const [runToken, setRunToken] = useState(0);

  useEffect(() => {
    if (runToken === 0) return;
    if (prefersReducedMotion()) {
      setProgress(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 1200;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setProgress(t);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    setProgress(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [runToken]);

  const kb = interpolateCompressionKb(progress);
  const barScale = Math.max(0.08, 1 - progress * 0.92);
  const isReady = kb <= 50;

  return (
    <div
      data-testid="sg-widget-kb"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-950/75 p-3.5 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none">
            <span className="line-through font-mono tabular-nums">1188 KB</span> →{' '}
            <strong
              data-testid="sg-kb-value"
              className="text-sm font-mono tabular-nums text-emerald-700 dark:text-emerald-300"
            >
              {kb} KB
            </strong>
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isReady && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/45 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shadow-[0_0_12px_-2px_rgba(16,185,129,0.55)]">
              <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>Portal Ready</span>
            </span>
          )}
          <button
            type="button"
            data-testid="sg-kb-replay"
            onClick={() => setRunToken((k) => k + 1)}
            aria-label="Replay compression animation"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Smooth GPU scaleX bar */}
      <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full w-full origin-left rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-transform duration-150"
          style={{ transform: `scaleX(${barScale})` }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
        <span>Photo Report:</span>
        <span className="text-emerald-700 dark:text-emerald-300">Brightness ✓</span>
        <span className="text-emerald-700 dark:text-emerald-300">Sharpness ✓</span>
        <span className="text-emerald-700 dark:text-emerald-300">Framing ✓</span>
      </div>
    </div>
  );
};

/** Article 5 Widget: Interactive A4 / 4×6 8-copy print sheet preview with glowing dashed cut guides */
const PrintSheetWidget: React.FC = () => {
  const [sheet, setSheet] = useState<'a4' | '4x6'>('a4');

  return (
    <div
      data-testid="sg-widget-print"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-950/75 p-3.5 flex flex-col sm:flex-row items-center gap-3.5"
    >
      <div
        className={`shrink-0 rounded-lg bg-white border border-slate-300 dark:border-slate-600 shadow-sm p-1.5 transition-all duration-300 ${
          sheet === 'a4' ? 'w-28 h-[106px]' : 'w-32 h-24'
        }`}
      >
        <div className="grid grid-cols-4 grid-rows-2 gap-1 w-full h-full">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              style={{ animationDelay: `${idx * 120}ms` }}
              className="cz-sg-cut-tile rounded-[3px] border border-dashed border-violet-400/80 bg-blue-50 flex items-end justify-center overflow-hidden"
            >
              <MiniPortraitSvg className="w-[84%] h-[92%]" />
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0 w-full space-y-2">
        <div className="flex items-center gap-1.5" role="group" aria-label="Print sheet paper size">
          <button
            type="button"
            data-testid="sg-sheet-a4"
            aria-pressed={sheet === 'a4'}
            onClick={() => setSheet('a4')}
            className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
              sheet === 'a4'
                ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 border-transparent text-white shadow-[0_0_12px_-2px_rgba(139,92,246,0.6)]'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            A4 Sheet
          </button>
          <button
            type="button"
            data-testid="sg-sheet-4x6"
            aria-pressed={sheet === '4x6'}
            onClick={() => setSheet('4x6')}
            className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
              sheet === '4x6'
                ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 border-transparent text-white shadow-[0_0_12px_-2px_rgba(139,92,246,0.6)]'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            4×6 Photo
          </button>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5 leading-snug">
          <Scissors className="w-3.5 h-3.5 text-violet-500 shrink-0" aria-hidden="true" />
          <span>8 crisp copies · {sheet === 'a4' ? 'A4 300 DPI PDF/JPG' : '4×6 in kiosk print'}</span>
        </p>
      </div>
    </div>
  );
};

/** Article 6 Widget: Interactive Standard → 2K → 4K clarity toggle with glowing shimmer sweep */
const UpscalerWidget: React.FC = () => {
  const [tierId, setTierId] = useState<'standard' | '2k' | '4k'>('4k');
  const [sweepKey, setSweepKey] = useState(0);

  const active = GUIDE_UPSCALE_TIERS.find((t) => t.id === tierId) ?? GUIDE_UPSCALE_TIERS[2];

  const selectTier = (id: 'standard' | '2k' | '4k') => {
    setTierId(id);
    setSweepKey((k) => k + 1);
  };

  return (
    <div
      data-testid="sg-widget-upscaler"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-950/75 p-3.5 flex flex-col sm:flex-row items-center gap-3.5"
    >
      <div className="relative shrink-0 w-24 h-24 rounded-xl overflow-hidden border border-indigo-400/50 bg-gradient-to-br from-blue-100 via-indigo-50 to-violet-100 dark:from-slate-800 dark:via-indigo-950/70 dark:to-slate-900 flex items-end justify-center shadow-[0_0_16px_-4px_rgba(99,102,241,0.45)]">
        <div
          className="w-20 h-22 transition-all duration-300"
          style={{ filter: `blur(${active.blurPx}px) contrast(${active.contrast})` }}
        >
          <MiniPortraitSvg className="w-full h-full" />
        </div>
        {/* Glowing shimmer sweep triggered on tier change */}
        <span
          key={sweepKey}
          aria-hidden="true"
          className="cz-sg-upscale-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent"
        />
        <span className="pointer-events-none absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-indigo-600/90 text-white text-[9px] font-bold">
          {active.label}
        </span>
      </div>

      <div className="flex-1 min-w-0 w-full space-y-2">
        <div className="flex items-center gap-1.5" role="group" aria-label="Upscale clarity preview">
          {GUIDE_UPSCALE_TIERS.map((tier) => {
            const isSelected = tier.id === tierId;
            return (
              <button
                key={tier.id}
                type="button"
                data-testid={`sg-upscale-${tier.id}`}
                aria-pressed={isSelected}
                onClick={() => selectTier(tier.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 whitespace-nowrap ${
                  isSelected
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 border-transparent text-white shadow-[0_0_12px_-2px_rgba(99,102,241,0.65)]'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
        <div>
          <p data-testid="sg-upscale-readout" className="text-xs font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" aria-hidden="true" />
            <span>{active.dimension}</span>
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
            {active.modeNote} · Local tile-based export
          </p>
        </div>
      </div>
    </div>
  );
};

export const StudioGuideWidget: React.FC<{ id: StudioGuideId }> = ({ id }) => {
  switch (id) {
    case 'backgrounds-hex-strip':
      return <BackgroundStripWidget />;
    case 'dpi-sizing-autocenter':
      return <DpiSizingWidget />;
    case 'hair-edge-cleanup':
      return <HairEdgeWidget />;
    case 'kb-compressor-report':
      return <KbCompressorWidget />;
    case 'print-sheet-generator':
      return <PrintSheetWidget />;
    case 'upscaler-2k-4k':
      return <UpscalerWidget />;
  }
};
