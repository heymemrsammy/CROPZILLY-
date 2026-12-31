import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Layers, ScanLine, ShieldCheck, Sparkles } from 'lucide-react';
import {
  SHOWCASE_CARD_META,
  SHOWCASE_CATEGORIES,
  type ShowcaseCardRole,
  type ShowcaseCategoryDef,
  type ShowcaseCategoryId
} from '../data/cutoutShowcaseData';
import { CutoutShowcaseSvg } from './CutoutShowcaseVisuals';

interface ShowcaseCardProps {
  category: ShowcaseCategoryDef;
  role: ShowcaseCardRole;
  title: string;
  badge: string;
  staggerIndex: number;
}

const ShowcaseVisualCard: React.FC<ShowcaseCardProps> = ({
  category,
  role,
  title,
  badge,
  staggerIndex
}) => {
  const [useIllustration, setUseIllustration] = useState(false);

  // Reset image probe when category changes so real /samples/ files are checked per tab
  useEffect(() => {
    setUseIllustration(false);
  }, [category.id]);

  const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (e.currentTarget.naturalWidth === 0) {
      setUseIllustration(true);
    }
  };

  const isCutout = role === 'cutout';
  const isBackdrop = role === 'backdrop';
  const isStudio = role === 'studio';

  return (
    <article
      data-testid={`cs-card-${role}`}
      style={{ animationDelay: `${staggerIndex * 65}ms` }}
      className={`cz-cs-card-enter cz-cs-card group relative rounded-2xl p-[1.5px] flex flex-col ${
        isStudio ? 'cz-cs-studio-ring' : 'bg-slate-200/80 dark:bg-slate-800/90'
      }`}
    >
      {/* Animated gradient glow ring revealed smoothly on hover for Card 4 */}
      {isStudio && (
        <span
          aria-hidden="true"
          className="cz-cs-studio-ring-glow pointer-events-none absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        />
      )}

      <div className="relative z-10 flex-1 rounded-[14.5px] bg-white/95 dark:bg-slate-900/95 p-2.5 flex flex-col gap-2.5 overflow-hidden">
        {/* Visual viewport */}
        <div
          className={`relative aspect-[13/12] w-full rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-700/80 ${
            isCutout ? 'bg-checkered' : 'bg-slate-100 dark:bg-slate-800'
          }`}
        >
          <div
            className={`w-full h-full transition-transform duration-500 ease-out ${
              isStudio ? 'group-hover:scale-105' : ''
            }`}
          >
            {useIllustration ? (
              <CutoutShowcaseSvg category={category} role={role} />
            ) : (
              <img
                src={category.samplePaths[role]}
                alt={`${category.label} — ${title}`}
                loading="lazy"
                onLoad={handleImgLoad}
                onError={() => setUseIllustration(true)}
                className="w-full h-full object-cover block"
              />
            )}
          </div>

          {/* Card 2: animated glowing laser scan-beam sweeping vertically + edge glow */}
          {isCutout && (
            <>
              <div
                aria-hidden="true"
                className="cz-cs-edge-pulse pointer-events-none absolute inset-0 rounded-xl"
              />
              <div
                aria-hidden="true"
                className="cz-cs-scan-beam pointer-events-none absolute inset-x-0 h-14"
              >
                <div className="w-full h-full bg-gradient-to-b from-transparent via-sky-400/25 to-sky-400/55" />
                <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_12px_rgba(56,189,248,0.95)]" />
              </div>
            </>
          )}

          {/* Card 3: soft shimmer sweep across solid backdrop */}
          {isBackdrop && (
            <div
              aria-hidden="true"
              className="cz-cs-shimmer pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />
          )}

          {/* Top-left role badge */}
          <span
            className={`pointer-events-none absolute top-1.5 left-1.5 sm:top-2 sm:left-2 inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-tight whitespace-nowrap ${
              role === 'original'
                ? 'bg-slate-900/65 text-white backdrop-blur-md border border-white/25'
                : isCutout
                ? 'bg-sky-500/90 text-white shadow-[0_0_14px_rgba(56,189,248,0.75)] border border-cyan-200/50'
                : isBackdrop
                ? 'bg-indigo-600/92 text-white shadow-[0_0_14px_rgba(99,102,241,0.7)] border border-indigo-300/45'
                : 'bg-gradient-to-r from-indigo-600 to-sky-500 text-white shadow-[0_0_14px_rgba(56,189,248,0.55)]'
            }`}
          >
            {isCutout && <ScanLine className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />}
            {isBackdrop && <ShieldCheck className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />}
            {isStudio && <Layers className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />}
            <span>{badge}</span>
          </span>

          {/* Honest fallback badge whenever drawn SVG is rendered */}
          {useIllustration && (
            <span
              data-testid={`cs-illustration-badge-${role}`}
              className="pointer-events-none absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 px-1 sm:px-1.5 py-0.5 rounded bg-white/90 dark:bg-slate-950/85 border border-slate-300/80 dark:border-slate-700 text-[8px] sm:text-[9px] font-semibold text-slate-700 dark:text-slate-200"
            >
              Illustration
            </span>
          )}
        </div>

        {/* Concise footer copy */}
        <div className="px-0.5 pb-0.5 min-w-0">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
            {title}
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
            {category.captions[role]}
          </p>
        </div>
      </div>
    </article>
  );
};

const CutoutShowcaseSection: React.FC = () => {
  const [activeId, setActiveId] = useState<ShowcaseCategoryId>('passport-cnic');
  const [bounceKey, setBounceKey] = useState(0);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillRect, setPillRect] = useState<{ left: number; width: number }>({ left: 4, width: 132 });

  const activeCategory = useMemo(
    () => SHOWCASE_CATEGORIES.find((c) => c.id === activeId) ?? SHOWCASE_CATEGORIES[0],
    [activeId]
  );

  const syncPill = useCallback(() => {
    const btn = tabRefs.current[activeId];
    if (!btn) return;
    setPillRect({ left: btn.offsetLeft, width: btn.offsetWidth });
  }, [activeId]);

  useEffect(() => {
    syncPill();
    window.addEventListener('resize', syncPill);
    return () => window.removeEventListener('resize', syncPill);
  }, [syncPill]);

  const selectCategory = (id: ShowcaseCategoryId) => {
    setActiveId(id);
    setBounceKey((k) => k + 1);
    tabRefs.current[id]?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = SHOWCASE_CATEGORIES.findIndex((c) => c.id === activeId);
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % SHOWCASE_CATEGORIES.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + SHOWCASE_CATEGORIES.length) % SHOWCASE_CATEGORIES.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = SHOWCASE_CATEGORIES.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      const nextId = SHOWCASE_CATEGORIES[nextIdx].id;
      selectCategory(nextId);
      tabRefs.current[nextId]?.focus();
    }
  };

  const handleScrollToUploader = () => {
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const uploader = document.getElementById('top');
    if (uploader) {
      uploader.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      id="cutout-showcase"
      aria-labelledby="cutout-showcase-heading"
      data-testid="cutout-showcase-section"
      className="relative scroll-mt-20 py-2"
    >
      {/* Ambient aurora glow blobs (radial gradients for silky 60fps on mobile) */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-4 -z-10 overflow-hidden">
        <div
          className="cz-cs-aurora absolute -top-10 left-8 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(56,189,248,0) 70%)' }}
        />
        <div
          className="cz-cs-aurora absolute -bottom-12 right-6 w-96 h-96 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(99,102,241,0.22) 0%, rgba(99,102,241,0) 70%)',
            animationDelay: '2.2s'
          }}
        />
      </div>

      {/* Sleek animated gradient border container */}
      <div className="cz-cs-border-wrap rounded-[28px] p-[1.5px] shadow-xl shadow-indigo-950/10 dark:shadow-black/40">
        <div className="relative rounded-[26.5px] overflow-hidden bg-white/95 dark:bg-slate-950/95 px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
          {/* Soft internal aurora tint */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_circle_at_12%_0%,rgba(56,189,248,0.09),transparent_60%),radial-gradient(520px_circle_at_88%_100%,rgba(99,102,241,0.11),transparent_60%)]"
          />

          <div className="relative z-10">
            {/* Heading */}
            <header className="text-center max-w-2xl mx-auto">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-sky-400">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Interactive Preview</span>
              </p>
              <h2
                id="cutout-showcase-heading"
                className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance"
              >
                Live Cutout &amp; Backdrop Showcase
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Switch styles below to preview each stage from raw portrait to clean cutout, solid official backdrop, and print-ready output.
              </p>
            </header>

            {/* Centered top category pill tabs with sliding neon glow */}
            <div className="mt-6 flex justify-center">
              <div
                role="tablist"
                aria-label="Showcase style categories"
                onKeyDown={handleTabKeyDown}
                className="relative inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900/90"
              >
                {/* Sliding glowing active pill */}
                <span
                  key={bounceKey}
                  aria-hidden="true"
                  className="cz-cs-pill-glow pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-500 transition-transform duration-300 ease-out"
                  style={{
                    width: `${pillRect.width}px`,
                    transform: `translate3d(${pillRect.left}px, 0, 0)`
                  }}
                />
                {SHOWCASE_CATEGORIES.map((cat) => {
                  const isActive = cat.id === activeId;
                  return (
                    <button
                      key={cat.id}
                      ref={(el) => { tabRefs.current[cat.id] = el; }}
                      type="button"
                      role="tab"
                      data-testid={`cs-tab-${cat.id}`}
                      aria-selected={isActive}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => selectCategory(cat.id)}
                      className={`relative z-10 shrink-0 whitespace-nowrap px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active spec line */}
            <p
              aria-live="polite"
              data-testid="cs-active-spec"
              className="mt-3 text-center text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400"
            >
              {activeCategory.specText} · {activeCategory.solidBgLabel}
            </p>

            {/* 4-Card Visual Grid (4 cols desktop, 2x2 on 360px mobile) */}
            <div
              key={activeCategory.id}
              className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
            >
              {SHOWCASE_CARD_META.map((meta, idx) => (
                <ShowcaseVisualCard
                  key={`${activeCategory.id}-${meta.role}`}
                  category={activeCategory}
                  role={meta.role}
                  title={meta.title}
                  badge={meta.badge}
                  staggerIndex={idx}
                />
              ))}
            </div>

            {/* Glowing CTA Button with animated light-sweep effect */}
            <div className="mt-7 flex justify-center">
              <button
                type="button"
                data-testid="cs-try-studio-btn"
                onClick={handleScrollToUploader}
                className="cz-cs-cta relative overflow-hidden inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 rounded-full bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-500 text-white text-xs sm:text-sm font-bold transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
              >
                <span className="relative z-10">Try this style in Studio</span>
                <ArrowRight className="relative z-10 w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CutoutShowcaseSection;
