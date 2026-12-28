import React, { useEffect, useRef, useState } from 'react';
import { Layers, Palette, Printer } from 'lucide-react';

const BG_SWATCHES = [
  { id: 'white', label: 'White', hex: '#FFFFFF', border: '#CBD5E1', shirt: '#1E293B' },
  { id: 'light-blue', label: 'Light Blue', hex: '#B8DCF8', border: '#7BB8E8', shirt: '#1E3A5F' },
  { id: 'royal-blue', label: 'Royal Blue', hex: '#2563EB', border: '#1D4ED8', shirt: '#0F172A' },
  { id: 'red', label: 'Red', hex: '#DC2626', border: '#B91C1C', shirt: '#1E293B' },
  { id: 'grey', label: 'Grey', hex: '#E2E8F0', border: '#94A3B8', shirt: '#334155' }
] as const;

/** Drawn geometric portrait illustration — never uses a photo or real person */
const DrawnPortraitSvg: React.FC<{
  shirtColor?: string;
  accentColor?: string;
  className?: string;
}> = ({ shirtColor = '#1E3A5F', accentColor = '#3B82F6', className = 'w-full h-full' }) => (
  <svg viewBox="0 0 120 140" aria-hidden="true" className={className}>
    <path
      d="M14 140 C16 106, 36 94, 60 94 C84 94, 104 106, 106 140 Z"
      fill={shirtColor}
    />
    <path d="M46 95 L60 118 L74 95 Z" fill="#F8FAFC" />
    <path d="M56 102 L60 128 L64 102 L60 96 Z" fill={accentColor} opacity="0.85" />
    <rect x="51" y="76" width="18" height="22" rx="8" fill="#E8C3A5" />
    <path d="M51 78 C56 85, 64 85, 69 78 L69 83 C64 89, 56 89, 51 83 Z" fill="#D4A786" opacity="0.55" />
    <ellipse cx="35" cy="56" rx="4.5" ry="7.5" fill="#E2B898" />
    <ellipse cx="85" cy="56" rx="4.5" ry="7.5" fill="#E2B898" />
    <path
      d="M34 55 C32 28, 44 17, 60 17 C76 17, 88 28, 86 55 C84 44, 78 36, 60 36 C42 36, 36 44, 34 55 Z"
      fill="#2C221E"
    />
    <path
      d="M37 49 C37 33, 47 26, 60 26 C73 26, 83 33, 83 49 C83 68, 72 82, 60 82 C48 82, 37 68, 37 49 Z"
      fill="#F1CFB3"
    />
    <path
      d="M35 48 C34 26, 47 16, 62 17 C77 18, 87 28, 85 49 C81 36, 73 29, 60 29 C49 29, 41 35, 35 48 Z"
      fill="#2C221E"
    />
    <path d="M46 47 Q51 45 55 47" stroke="#3B2E28" strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d="M65 47 Q69 45 74 47" stroke="#3B2E28" strokeWidth="2" strokeLinecap="round" fill="none" />
    <circle cx="51" cy="53" r="2.2" fill="#231B17" />
    <circle cx="69" cy="53" r="2.2" fill="#231B17" />
    <path d="M60 54 L59 63 Q60 64.5 62 63" stroke="#C89A78" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    <path d="M54 70 Q60 72.5 66 70" stroke="#A66D5B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
  </svg>
);

export const TransformShowcase: React.FC = () => {
  const [swatchIdx, setSwatchIdx] = useState(1);
  const [userPickedSwatch, setUserPickedSwatch] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (userPickedSwatch) return;
    const id = window.setInterval(() => {
      setSwatchIdx((prev) => (prev + 1) % BG_SWATCHES.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [userPickedSwatch]);

  const activeSwatch = BG_SWATCHES[swatchIdx];

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientWidth <= 0) return;
    const slideW = Math.max(1, el.clientWidth * 0.84);
    const idx = Math.round(el.scrollLeft / slideW);
    setActiveSlide(Math.max(0, Math.min(2, idx)));
  };

  const scrollToSlide = (idx: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      el.scrollTo({ left: child.offsetLeft - 4, behavior: 'smooth' });
      setActiveSlide(idx);
    }
  };

  return (
    <section
      aria-label="How your photo transforms"
      data-testid="transform-showcase"
      className="mt-7"
    >
      <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
          How your photo transforms
        </h2>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 md:hidden">
          Swipe to preview
        </span>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex md:grid md:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar pb-1"
      >
        {/* Card 1: Animated Before / After demo */}
        <article className="snap-center shrink-0 w-[84%] sm:w-[46%] md:w-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 flex flex-col gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Before &amp; After
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Clean background cutout
              </p>
            </div>
          </div>

          <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white">
            <div className="absolute inset-0 bg-gradient-to-b from-amber-100 via-orange-100 to-amber-200">
              <svg viewBox="0 0 200 150" aria-hidden="true" className="w-full h-full">
                <rect x="10" y="18" width="48" height="62" rx="3" fill="#B45309" opacity="0.25" />
                <rect x="16" y="26" width="36" height="6" fill="#92400E" opacity="0.28" />
                <rect x="16" y="42" width="36" height="6" fill="#92400E" opacity="0.28" />
                <rect x="16" y="58" width="36" height="6" fill="#92400E" opacity="0.28" />
                <rect x="138" y="14" width="50" height="58" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" opacity="0.6" />
                <line x1="163" y1="14" x2="163" y2="72" stroke="#D97706" strokeWidth="1.5" opacity="0.45" />
                <circle cx="176" cy="108" r="18" fill="#15803D" opacity="0.28" />
                <circle cx="164" cy="116" r="14" fill="#166534" opacity="0.24" />
              </svg>
              <div className="absolute inset-x-0 bottom-0 flex justify-center h-[88%]">
                <DrawnPortraitSvg shirtColor="#334155" accentColor="#94A3B8" className="h-full w-auto" />
              </div>
              <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-bold uppercase tracking-wide">
                Before
              </span>
            </div>

            <div className="absolute inset-0 bg-gradient-to-b from-slate-50 to-blue-50 showcase-wipe-layer">
              <div className="absolute inset-x-0 bottom-0 flex justify-center h-[88%]">
                <DrawnPortraitSvg shirtColor="#1E3A5F" accentColor="#2563EB" className="h-full w-auto" />
              </div>
              <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold uppercase tracking-wide">
                After
              </span>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(37,99,235,0.65)] showcase-wipe-divider"
            >
              <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border border-blue-500 shadow flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
              </span>
            </div>
          </div>
        </article>

        {/* Card 2: Interactive Colour Changer */}
        <article className="snap-center shrink-0 w-[84%] sm:w-[46%] md:w-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 flex flex-col gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-cyan-50 dark:bg-cyan-950/70 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Palette className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Colour Changer
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Tap a studio backdrop
              </p>
            </div>
          </div>

          <div
            className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 transition-colors duration-300"
            style={{ backgroundColor: activeSwatch.hex }}
          >
            <div className="absolute inset-x-0 bottom-0 flex justify-center h-[88%]">
              <DrawnPortraitSvg
                shirtColor={activeSwatch.shirt}
                accentColor={activeSwatch.id === 'royal-blue' ? '#60A5FA' : '#2563EB'}
                className="h-full w-auto"
              />
            </div>
            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-bold">
              {activeSwatch.label}
            </span>
          </div>

          <div className="flex items-center justify-center gap-2">
            {BG_SWATCHES.map((swatch, idx) => (
              <button
                key={swatch.id}
                type="button"
                aria-label={`Preview ${swatch.label} background`}
                aria-pressed={idx === swatchIdx}
                onClick={() => {
                  setUserPickedSwatch(true);
                  setSwatchIdx(idx);
                }}
                className={`w-6 h-6 rounded-full border-2 transition-transform active:scale-90 ${
                  idx === swatchIdx ? 'ring-2 ring-blue-500 ring-offset-1 scale-110 dark:ring-offset-slate-900' : 'opacity-85 hover:opacity-100'
                }`}
                style={{ backgroundColor: swatch.hex, borderColor: swatch.border }}
              />
            ))}
          </div>
        </article>

        {/* Card 3: Size Preview (Stamp, Passport, Print sheet) */}
        <article className="snap-center shrink-0 w-[84%] sm:w-[46%] md:w-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 flex flex-col gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Printer className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Size Preview
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Stamp, passport &amp; print sheet
              </p>
            </div>
          </div>

          <div className="aspect-[4/3] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5 flex items-end justify-between gap-2">
            <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
              <div className="w-10 h-12 rounded-sm bg-blue-100 border border-slate-300 shadow-xs overflow-hidden flex items-end justify-center">
                <DrawnPortraitSvg shirtColor="#1E3A5F" className="h-[92%] w-auto" />
              </div>
              <span className="text-[9px] font-bold text-slate-700 dark:text-slate-200 leading-none">
                Stamp
              </span>
              <span className="text-[8px] font-mono text-slate-500 dark:text-slate-400 leading-none">
                20×25
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
              <div className="w-12 h-16 rounded-sm bg-white border border-slate-300 shadow-sm overflow-hidden flex items-end justify-center">
                <DrawnPortraitSvg shirtColor="#1E293B" className="h-[92%] w-auto" />
              </div>
              <span className="text-[9px] font-bold text-slate-700 dark:text-slate-200 leading-none">
                Passport
              </span>
              <span className="text-[8px] font-mono text-slate-500 dark:text-slate-400 leading-none">
                35×45
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
              <div className="w-16 h-12 rounded-sm bg-white border border-slate-300 shadow-sm p-1 grid grid-cols-4 gap-0.5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-[1px] bg-blue-100 border border-slate-200/80 overflow-hidden flex items-end justify-center"
                  >
                    <svg viewBox="0 0 20 24" aria-hidden="true" className="w-full h-full">
                      <circle cx="10" cy="9" r="4" fill="#E8C3A5" />
                      <path d="M7 7 Q10 3 13 7" fill="#2C221E" />
                      <path d="M3 24 C4 16, 16 16, 17 24 Z" fill="#1E3A5F" />
                    </svg>
                  </div>
                ))}
              </div>
              <span className="text-[9px] font-bold text-slate-700 dark:text-slate-200 leading-none">
                Sheet
              </span>
              <span className="text-[8px] font-mono text-slate-500 dark:text-slate-400 leading-none">
                4×6 print
              </span>
            </div>
          </div>
        </article>
      </div>

      <div className="flex md:hidden items-center justify-center gap-1.5 mt-2.5">
        {['Before and After', 'Colour Changer', 'Size Preview'].map((label, idx) => (
          <button
            key={label}
            type="button"
            aria-label={`Show ${label}`}
            onClick={() => scrollToSlide(idx)}
            className={`h-1.5 rounded-full transition-all ${
              activeSlide === idx
                ? 'w-5 bg-blue-600'
                : 'w-1.5 bg-slate-300 dark:bg-slate-600'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
