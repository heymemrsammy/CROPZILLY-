import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  MoveHorizontal,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import {
  BEST_RESULTS_PAIRS,
  HELP_CENTRE_TABS,
  HELP_FAQ_ITEMS,
  HOW_TO_CATEGORIES,
  HOW_TO_GUIDES,
  SAMPLE_CASES,
  TIMELINE_STEPS,
  filterHowToGuides,
  type HelpCentreTabId,
  type HowToActionType,
  type HowToCategory,
  type SampleCaseDef
} from '../data/helpCentreData';
import { BestResultMiniSvg, SampleIllustrationSvg, TimelineStepDemo } from './HelpCentreVisuals';

export interface HelpCentreSectionProps {
  onRequestUpload: () => void;
  onOpenPrintStudio: () => void;
  onNavigatePath: (path: string) => void;
}

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const SampleSliderCard: React.FC<{ sample: SampleCaseDef; isTabActive: boolean }> = ({
  sample,
  isTabActive
}) => {
  const [pct, setPct] = useState(50);
  const [useIllustration, setUseIllustration] = useState(false);
  const draggingRef = useRef(false);
  const userTouchedRef = useRef(false);
  const autoPlayedRef = useRef(false);
  const cardRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  // Auto-demo once when scrolled into view while tab is active, unless reduced motion or user dragged
  useEffect(() => {
    if (!isTabActive || autoPlayedRef.current || prefersReducedMotion()) return;
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let rafId = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || autoPlayedRef.current) return;
        autoPlayedRef.current = true;
        io.disconnect();

        const start = performance.now();
        const duration = 2200;
        const tick = (now: number) => {
          if (userTouchedRef.current) return;
          const t = Math.min(1, (now - start) / duration);
          // Smooth sweep: 50 -> 20 -> 80 -> 50
          const val = 50 - Math.sin(t * Math.PI * 2) * 30 * (1 - t * 0.15);
          setPct(Math.max(10, Math.min(90, val)));
          if (t < 1) {
            rafId = requestAnimationFrame(tick);
          } else {
            setPct(50);
          }
        };
        rafId = requestAnimationFrame(tick);
      },
      { threshold: 0.35 }
    );

    io.observe(el);
    return () => {
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isTabActive]);

  const updateFromClientX = (clientX: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPct(Math.max(5, Math.min(95, next)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    userTouchedRef.current = true;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* noop */ }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      userTouchedRef.current = true;
      setPct((p) => Math.max(5, p - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      userTouchedRef.current = true;
      setPct((p) => Math.min(95, p + 5));
    }
  };

  const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (e.currentTarget.naturalWidth === 0) {
      setUseIllustration(true);
    }
  };

  return (
    <article
      ref={cardRef}
      data-testid={`hc-sample-${sample.id}`}
      className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 p-3 flex flex-col gap-2.5 shadow-sm"
    >
      <div
        ref={frameRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative aspect-[14/11] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 select-none touch-pan-y cursor-ew-resize bg-slate-100 dark:bg-slate-800"
      >
        {/* After layer (full base) */}
        {useIllustration || !isTabActive ? (
          <SampleIllustrationSvg sample={sample} isBefore={false} />
        ) : (
          <img
            src={sample.afterPath}
            alt={`${sample.title} after`}
            onLoad={handleImgLoad}
            onError={() => setUseIllustration(true)}
            className="w-full h-full object-cover block"
          />
        )}

        {/* Before layer clipped */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
        >
          {useIllustration || !isTabActive ? (
            <SampleIllustrationSvg sample={sample} isBefore={true} />
          ) : (
            <img
              src={sample.beforePath}
              alt={`${sample.title} before`}
              onLoad={handleImgLoad}
              onError={() => setUseIllustration(true)}
              className="w-full h-full object-cover block"
            />
          )}
        </div>

        {/* Labels */}
        <span className="pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-bold">
          Before
        </span>
        <span className="pointer-events-none absolute top-2 right-2 px-1.5 py-0.5 rounded bg-[#3b3bff]/90 text-white text-[10px] font-bold">
          After
        </span>
        {useIllustration && (
          <span
            data-testid={`hc-sample-illustration-badge-${sample.id}`}
            className="pointer-events-none absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-white/90 dark:bg-slate-950/85 border border-slate-300/80 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-200"
          >
            Illustration
          </span>
        )}

        {/* Slider handle (knob sits low over shoulders so faces stay clear at rest) */}
        <div
          role="slider"
          tabIndex={0}
          aria-label={`Compare ${sample.title} before and after`}
          aria-valuemin={5}
          aria-valuemax={95}
          aria-valuenow={Math.round(pct)}
          onKeyDown={handleKeyDown}
          className="absolute top-0 bottom-0 -ml-3 w-6 flex justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff]"
          style={{ left: `${pct}%` }}
        >
          <div className="w-0.5 h-full bg-white shadow-[0_0_8px_rgba(15,23,42,0.75)]" />
          <div className="absolute top-[76%] -translate-y-1/2 w-7 h-7 rounded-full bg-white dark:bg-slate-900 border-2 border-[#3b3bff] dark:border-[#00c6ff] text-[#3b3bff] dark:text-[#00c6ff] shadow-md flex items-center justify-center">
            <MoveHorizontal className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      <div className="px-0.5">
        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
          {sample.title}
        </h4>
        <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
          {sample.caption}
        </p>
      </div>
    </article>
  );
};

const HelpCentreSection: React.FC<HelpCentreSectionProps> = ({
  onRequestUpload,
  onOpenPrintStudio,
  onNavigatePath
}) => {
  const [activeTab, setActiveTab] = useState<HelpCentreTabId>('how-to-use');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<HowToCategory>('All');
  const [openGuideId, setOpenGuideId] = useState<string | null>(HOW_TO_GUIDES[0].id);
  const [openFaqId, setOpenFaqId] = useState<string | null>(HELP_FAQ_ITEMS[0].id);

  // Sliding tab indicator measurement
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ x: number; width: number }>({ x: 0, width: 96 });

  const syncIndicator = useCallback(() => {
    const activeBtn = tabBtnRefs.current[activeTab];
    if (!activeBtn) return;
    setIndicator({ x: activeBtn.offsetLeft, width: activeBtn.offsetWidth });
  }, [activeTab]);

  useEffect(() => {
    syncIndicator();
    window.addEventListener('resize', syncIndicator);
    return () => window.removeEventListener('resize', syncIndicator);
  }, [syncIndicator]);

  // Scroll-driven timeline progress rail (transform scaleY only)
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const [timelineProgress, setTimelineProgress] = useState(0.2);

  useEffect(() => {
    if (activeTab !== 'how-to-use') return;
    let raf = 0;
    const updateProgress = () => {
      const el = timelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const total = Math.max(1, rect.height);
      const passed = Math.max(0, vh * 0.72 - rect.top);
      setTimelineProgress(Math.max(0.15, Math.min(1, passed / total)));
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        updateProgress();
      });
    };
    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [activeTab]);

  const filteredGuides = useMemo(
    () => filterHowToGuides(HOW_TO_GUIDES, searchQuery, selectedCategory),
    [searchQuery, selectedCategory]
  );

  const handleTryAction = (actionType: HowToActionType) => {
    if (actionType === 'upload') {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      window.setTimeout(onRequestUpload, 180);
    } else if (actionType === 'print') {
      onOpenPrintStudio();
    } else if (actionType === 'student-hub') {
      onNavigatePath('/student-hub');
    } else if (actionType === 'us') {
      onNavigatePath('/us-photo');
    } else if (actionType === 'uk') {
      onNavigatePath('/uk-photo');
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = HELP_CENTRE_TABS.findIndex((t) => t.id === activeTab);
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % HELP_CENTRE_TABS.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + HELP_CENTRE_TABS.length) % HELP_CENTRE_TABS.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = HELP_CENTRE_TABS.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      const nextTab = HELP_CENTRE_TABS[nextIdx].id;
      setActiveTab(nextTab);
      tabBtnRefs.current[nextTab]?.focus();
      tabBtnRefs.current[nextTab]?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
    }
  };

  return (
    <section
      id="help-centre"
      aria-labelledby="help-centre-heading"
      data-testid="cropzilly-help-centre"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-8 pt-2"
    >
      {/* Animated gradient border wrapper (GPU transform/opacity only) */}
      <div className="cz-hc-border-frame relative overflow-hidden rounded-[28px] p-[1.5px] shadow-xl shadow-blue-900/5 dark:shadow-black/40">
        <div aria-hidden="true" className="cz-hc-border pointer-events-none absolute -inset-[60%] opacity-90" />
        {/* Glass panel interior with soft aurora background */}
        <div className="relative overflow-hidden rounded-[26.5px] bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
          {/* Soft aurora backdrop blobs (radial gradients, transform/opacity only for 60fps on mobile) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="cz-hc-aurora absolute -top-24 -left-24 w-96 h-96 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(0,198,255,0.22) 0%, rgba(0,198,255,0) 70%)' }}
            />
            <div
              className="cz-hc-aurora absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(139,44,245,0.2) 0%, rgba(139,44,245,0) 70%)', animationDelay: '1.8s' }}
            />
            <div
              className="cz-hc-aurora absolute -bottom-24 left-1/3 w-96 h-96 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(255,61,154,0.18) 0%, rgba(255,61,154,0) 70%)', animationDelay: '3.2s' }}
            />
          </div>

          <div className="relative px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
            {/* Header */}
            <header className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3b3bff] dark:text-[#00c6ff]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Cropzilly Help Centre</span>
              </div>
              <h2
                id="help-centre-heading"
                className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight"
              >
                Simple guides for cleaner ID &amp; stamp photos
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Follow the 5-step flow, search quick how-tos, compare sample results, or read honest answers about privacy and limits.
              </p>
            </header>

            {/* Sticky tab bar with sliding glow indicator; swipeable on 360px mobile */}
            <div className="sticky top-14 sm:top-16 z-20 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pt-4 pb-2 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/75 dark:border-slate-800/80 mt-5">
              <div
                ref={tabListRef}
                role="tablist"
                aria-label="Help Centre sections"
                onKeyDown={handleTabKeyDown}
                className="relative flex items-center gap-1 overflow-x-auto no-scrollbar pb-1"
              >
                {/* Sliding glow indicator */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-1 left-0 rounded-xl bg-gradient-to-r from-[#00c6ff]/20 via-[#3b3bff]/18 to-[#ff3d9a]/20 dark:from-[#00c6ff]/25 dark:via-[#3b3bff]/28 dark:to-[#ff3d9a]/22 border border-[#3b3bff]/35 dark:border-[#00c6ff]/45 shadow-[0_0_16px_rgba(59,59,255,0.22)] transition-transform duration-300 ease-out"
                  style={{
                    width: `${indicator.width}px`,
                    transform: `translate3d(${indicator.x}px, 0, 0)`
                  }}
                />
                {HELP_CENTRE_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => { tabBtnRefs.current[tab.id] = el; }}
                      id={`hc-tab-${tab.id}`}
                      data-testid={`hc-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={`hc-panel-${tab.id}`}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => {
                        setActiveTab(tab.id);
                        tabBtnRefs.current[tab.id]?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
                      }}
                      className={`relative z-10 shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff] ${
                        isActive
                          ? 'text-[#3b3bff] dark:text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panels — all kept in HTML for SEO and instant switching */}
            <div className="mt-6">
              {/* TAB 1: HOW TO USE (scroll-driven 5-step timeline) */}
              <div
                id="hc-panel-how-to-use"
                role="tabpanel"
                aria-labelledby="hc-tab-how-to-use"
                data-testid="hc-panel-how-to-use"
                className={activeTab === 'how-to-use' ? 'block' : 'hidden'}
              >
                <div ref={timelineRef} className="relative pl-7 sm:pl-10">
                  {/* Track + scroll-driven glowing progress line */}
                  <div
                    aria-hidden="true"
                    className="absolute left-2.5 sm:left-3.5 top-2 bottom-2 w-0.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"
                  >
                    <div
                      className="w-full h-full origin-top bg-gradient-to-b from-[#00c6ff] via-[#3b3bff] to-[#ff3d9a] transition-transform duration-150 ease-out"
                      style={{ transform: `scaleY(${timelineProgress})` }}
                    />
                  </div>

                  <ol className="space-y-4">
                    {TIMELINE_STEPS.map((step) => (
                      <li
                        key={step.id}
                        className="relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/75 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[25px] sm:-left-[34px] top-5 w-6 h-6 rounded-full bg-gradient-to-br from-[#00c6ff] via-[#3b3bff] to-[#8b2cf5] text-white text-[11px] font-extrabold flex items-center justify-center shadow-md ring-4 ring-white dark:ring-slate-950"
                        >
                          {step.stepNumber}
                        </span>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                            {step.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">
                            {step.summary}
                          </p>
                          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {step.detail}
                          </p>
                        </div>

                        <div className="w-full sm:w-32 h-20 shrink-0 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-950/70 p-1.5">
                          <TimelineStepDemo stepId={step.id} />
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* TAB 2: HOW TO (live search + filter chips + expandable cards with Try it) */}
              <div
                id="hc-panel-how-to"
                role="tabpanel"
                aria-labelledby="hc-tab-how-to"
                data-testid="hc-panel-how-to"
                className={activeTab === 'how-to' ? 'block' : 'hidden'}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      data-testid="hc-search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search tasks (e.g. 50 KB, stamp, hair, print)..."
                      aria-label="Search how-to guides"
                      className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00c6ff]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {HOW_TO_CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          data-testid={`hc-chip-${cat.toLowerCase()}`}
                          onClick={() => setSelectedCategory(cat)}
                          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#3b3bff] border-[#3b3bff] text-white'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {filteredGuides.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    No guides match &ldquo;{searchQuery}&rdquo;. Try another keyword or choose &ldquo;All&rdquo;.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-3">
                    {filteredGuides.map((guide) => {
                      const isOpen = openGuideId === guide.id;
                      return (
                        <article
                          key={guide.id}
                          data-testid={`hc-guide-${guide.id}`}
                          className={`rounded-2xl border ${
                            isOpen
                              ? 'bg-white dark:bg-slate-900 border-[#3b3bff]/50 dark:border-[#00c6ff]/50 shadow-md'
                              : 'bg-white/90 dark:bg-slate-900/85 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenGuideId(isOpen ? null : guide.id)}
                            className="w-full text-left p-4 flex items-start justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff] rounded-2xl"
                          >
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8b2cf5] dark:text-[#00c6ff]">
                                {guide.category}
                              </span>
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                                {guide.title}
                              </h3>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                                {guide.summary}
                              </p>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 shrink-0 mt-1 text-slate-400 transition-transform duration-300 ${
                                isOpen ? 'rotate-180 text-[#3b3bff] dark:text-[#00c6ff]' : ''
                              }`}
                            />
                          </button>

                          <div
                            className="grid transition-[grid-template-rows,opacity] duration-300 ease-out"
                            style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', opacity: isOpen ? 1 : 0 }}
                          >
                            <div className="overflow-hidden">
                              <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800">
                                <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200 mt-2">
                                  {guide.steps.map((s, idx) => (
                                    <li key={idx} className="flex items-start gap-2 leading-snug">
                                      <span className="shrink-0 w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-[#3b3bff] dark:text-[#00c6ff] flex items-center justify-center mt-0.5">
                                        {idx + 1}
                                      </span>
                                      <span>{s}</span>
                                    </li>
                                  ))}
                                </ol>
                                <button
                                  type="button"
                                  data-testid={`hc-try-${guide.id}`}
                                  onClick={() => handleTryAction(guide.actionType)}
                                  className="mt-3 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#3b3bff] to-[#8b2cf5] hover:opacity-95 text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-opacity"
                                >
                                  <span>{guide.tryLabel}</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* TAB 3: SAMPLES (draggable before/after sliders with auto-demo once + Illustration fallback) */}
              <div
                id="hc-panel-samples"
                role="tabpanel"
                aria-labelledby="hc-tab-samples"
                data-testid="hc-panel-samples"
                className={activeTab === 'samples' ? 'block' : 'hidden'}
              >
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-4">
                  Drag any handle (or use Left/Right arrow keys) to compare Before and After. Drawn previews are marked <strong>Illustration</strong>.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {SAMPLE_CASES.map((sample) => (
                    <SampleSliderCard
                      key={sample.id}
                      sample={sample}
                      isTabActive={activeTab === 'samples'}
                    />
                  ))}
                </div>
              </div>

              {/* TAB 4: BEST RESULTS (animated Do vs Don't comparisons) */}
              <div
                id="hc-panel-best-results"
                role="tabpanel"
                aria-labelledby="hc-tab-best-results"
                data-testid="hc-panel-best-results"
                className={activeTab === 'best-results' ? 'block' : 'hidden'}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {BEST_RESULTS_PAIRS.map((pair) => (
                    <article
                      key={pair.id}
                      data-testid={`hc-best-${pair.id}`}
                      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/80 p-4"
                    >
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3">
                        {pair.topic}
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <div className="aspect-[140/96] rounded-lg overflow-hidden border border-emerald-200 dark:border-emerald-900/70">
                            <BestResultMiniSvg id={pair.id} isDo={true} />
                          </div>
                          <div className="flex items-start gap-1 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold leading-snug">
                            <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>Do: {pair.doTitle}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                            {pair.doNote}
                          </p>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <div className="aspect-[140/96] rounded-lg overflow-hidden border border-red-200 dark:border-red-900/70">
                            <BestResultMiniSvg id={pair.id} isDo={false} />
                          </div>
                          <div className="flex items-start gap-1 text-red-700 dark:text-red-400 text-[11px] font-bold leading-snug">
                            <X className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>Don&apos;t: {pair.dontTitle}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                            {pair.dontNote}
                          </p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              {/* TAB 5: FAQ (smooth accordion, 8 honest answers) */}
              <div
                id="hc-panel-faq"
                role="tabpanel"
                aria-labelledby="hc-tab-faq"
                data-testid="hc-panel-faq"
                className={activeTab === 'faq' ? 'block' : 'hidden'}
              >
                <div className="space-y-2.5 max-w-4xl">
                  {HELP_FAQ_ITEMS.map((item) => {
                    const isOpen = openFaqId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border ${
                          isOpen
                            ? 'bg-white dark:bg-slate-900 border-[#3b3bff]/50 dark:border-[#00c6ff]/55 shadow-sm'
                            : 'bg-white/90 dark:bg-slate-900/85 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={`hc-faq-body-${item.id}`}
                          onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                          className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff] rounded-2xl"
                        >
                          <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                            {item.question}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-300 ${
                              isOpen ? 'rotate-180 text-[#3b3bff] dark:text-[#00c6ff]' : ''
                            }`}
                          />
                        </button>
                        <div
                          id={`hc-faq-body-${item.id}`}
                          className="grid transition-[grid-template-rows,opacity] duration-300 ease-out"
                          style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', opacity: isOpen ? 1 : 0 }}
                        >
                          <div className="overflow-hidden">
                            <p className="px-4 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {item.answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HelpCentreSection;
