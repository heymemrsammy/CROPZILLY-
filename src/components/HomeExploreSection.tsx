import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Check,
  GraduationCap,
  IdCard,
  Printer,
  RotateCcw,
  Ruler,
  UserSquare2,
  X
} from 'lucide-react';
import type { BgColorType, PresetSizeId } from '../types';
import {
  BENTO_FEATURES,
  FINDER_NEEDS,
  PHOTO_TIPS_QUIZ,
  SIZE_EXPLORER_PRESETS,
  computeScaleBoxPx,
  scorePhotoQuiz,
  type FinderNeedDef,
  type FinderNeedId,
  type SizeExplorerPresetDef
} from '../data/homeExploreData';
import { BentoMiniVisual } from './HomeExploreVisuals';
import UiErrorBoundary from './UiErrorBoundary';

const CutoutShowcaseSection = React.lazy(() => import('./CutoutShowcaseSection'));

export interface HomeExploreSectionProps {
  onSelectPresetAndUpload: (
    presetId: PresetSizeId,
    bgColor?: BgColorType,
    customMm?: { widthMm: number; heightMm: number }
  ) => void;
  onOpenPrintStudio: () => void;
  onNavigatePath: (path: string) => void;
}

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FINDER_ICONS: Record<FinderNeedId, React.ComponentType<{ className?: string }>> = {
  job: Briefcase,
  passport: IdCard,
  'student-id': GraduationCap,
  cv: UserSquare2,
  print: Printer
};

/** Subtle CSS 3D perspective card hover using GPU transform only, skipped for reduced motion. */
const TiltBentoCard: React.FC<{
  className?: string;
  children: React.ReactNode;
}> = ({ className = '', children }) => {
  const cardRef = useRef<HTMLElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translate3d(0, -3px, 0)`;
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = '';
  };

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`cz-bento-3d rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col gap-3 shadow-sm hover:border-[#3b3bff]/40 dark:hover:border-[#00c6ff]/45 ${className}`}
    >
      {children}
    </article>
  );
};

const HomeExploreSection: React.FC<HomeExploreSectionProps> = ({
  onSelectPresetAndUpload,
  onOpenPrintStudio,
  onNavigatePath
}) => {
  const [selectedNeedId, setSelectedNeedId] = useState<FinderNeedId>('passport');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [selectedSizeId, setSelectedSizeId] = useState<SizeExplorerPresetDef['id']>('passport');

  const selectedNeed = useMemo(
    () => FINDER_NEEDS.find((n) => n.id === selectedNeedId) ?? FINDER_NEEDS[1],
    [selectedNeedId]
  );

  const selectedSize = useMemo(
    () => SIZE_EXPLORER_PRESETS.find((s) => s.id === selectedSizeId) ?? SIZE_EXPLORER_PRESETS[2],
    [selectedSizeId]
  );

  const scaleBox = useMemo(
    () => computeScaleBoxPx(selectedSize.widthMm, selectedSize.heightMm, 176),
    [selectedSize]
  );

  const answeredCount = Object.keys(quizAnswers).length;
  const quizScore = useMemo(() => scorePhotoQuiz(quizAnswers), [quizAnswers]);

  const handleApplyFinderNeed = (need: FinderNeedDef) => {
    setSelectedNeedId(need.id);
    if (need.action === 'print-studio') {
      onOpenPrintStudio();
    } else if (need.action === 'student-hub') {
      onNavigatePath('/student-hub');
    } else if (need.presetId) {
      onSelectPresetAndUpload(need.presetId, need.bgColor ?? undefined);
    }
  };

  return (
    <div
      id="explore-features"
      data-testid="home-explore-section"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-12 pb-10 pt-2"
    >
      {/* 1. BENTO GRID OF REAL FEATURES */}
      <section aria-labelledby="bento-features-heading">
        <header className="max-w-2xl mb-5">
          <p className="text-xs font-semibold text-[#3b3bff] dark:text-[#00c6ff]">
            Built-in studio tools
          </p>
          <h2
            id="bento-features-heading"
            className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance"
          >
            Everything inside Cropzilly, without bloat
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Every feature runs in your browser studio today. Hover any card on desktop for a subtle tilt preview.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BENTO_FEATURES.map((feat) => (
            <TiltBentoCard key={feat.id} className={feat.spanClass}>
              <div className="h-20 rounded-xl bg-slate-50 dark:bg-slate-950/75 border border-slate-100 dark:border-slate-800/80 px-2.5 py-1.5 text-slate-800 dark:text-slate-100">
                <BentoMiniVisual id={feat.id} />
              </div>
              <div className="min-w-0 flex-1 flex flex-col">
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {feat.title}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex-1">
                  {feat.description}
                </p>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  {feat.meta}
                </p>
              </div>
            </TiltBentoCard>
          ))}
        </div>
      </section>

      {/* Live Cutout & Backdrop Showcase */}
      <UiErrorBoundary label="cutout-showcase">
        <React.Suspense fallback={null}>
          <CutoutShowcaseSection />
        </React.Suspense>
      </UiErrorBoundary>

      {/* 2. "WHAT DO YOU NEED?" FINDER */}
      <section
        aria-labelledby="finder-heading"
        data-testid="need-finder-section"
        className="rounded-3xl border border-slate-200/85 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 p-5 sm:p-7"
      >
        <header className="max-w-2xl mb-5">
          <p className="text-xs font-semibold text-[#3b3bff] dark:text-[#00c6ff]">
            Quick preset finder
          </p>
          <h2
            id="finder-heading"
            className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance"
          >
            What do you need?
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Pick a purpose below to jump straight to the matching preset, Print Studio, or Student Hub.
          </p>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {FINDER_NEEDS.map((need) => {
            const Icon = FINDER_ICONS[need.id];
            const active = selectedNeedId === need.id;
            return (
              <button
                key={need.id}
                type="button"
                data-testid={`finder-btn-${need.id}`}
                onClick={() => setSelectedNeedId(need.id)}
                aria-pressed={active}
                className={`text-left rounded-2xl border p-4 min-h-[104px] flex flex-col justify-between gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff] ${
                  active
                    ? 'bg-white dark:bg-slate-900 border-[#3b3bff] dark:border-[#00c6ff] shadow-sm'
                    : 'bg-white/75 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    active ? 'text-[#3b3bff] dark:text-[#00c6ff]' : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    {need.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {need.presetLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div
          aria-live="polite"
          className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {selectedNeed.presetLabel.startsWith(selectedNeed.label)
                ? selectedNeed.presetLabel
                : `${selectedNeed.label} · ${selectedNeed.presetLabel}`}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
              {selectedNeed.summary}
            </p>
          </div>
          <button
            type="button"
            data-testid="finder-apply-btn"
            onClick={() => handleApplyFinderNeed(selectedNeed)}
            className="shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#3b3bff] to-[#8b2cf5] hover:opacity-95 text-white text-sm font-semibold active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff]"
          >
            <span>
              {selectedNeed.action === 'print-studio'
                ? 'Open Print Studio'
                : selectedNeed.action === 'student-hub'
                ? 'Open Student Hub'
                : `Use ${selectedNeed.label} preset`}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </section>

      {/* 3. INTERACTIVE PHOTO-TIPS QUIZ + 4. SIZE EXPLORER */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* 3. Interactive photo-tips quiz (4 questions) */}
        <section
          aria-labelledby="quiz-heading"
          data-testid="photo-tips-quiz"
          className="scroll-mt-20 rounded-3xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-semibold text-[#3b3bff] dark:text-[#00c6ff]">
                Quick check
              </p>
              <h2
                id="quiz-heading"
                className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance"
              >
                Photo-tips quiz
              </h2>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {answeredCount} / {PHOTO_TIPS_QUIZ.length} answered
              </p>
              {answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => setQuizAnswers({})}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#3b3bff] dark:text-[#00c6ff] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff] rounded"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Try again</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4 flex-1">
            {PHOTO_TIPS_QUIZ.map((q, qIdx) => {
              const picked = quizAnswers[q.id];
              const isAnswered = Boolean(picked);
              const isCorrect = picked === q.correctOptionId;
              return (
                <fieldset
                  key={q.id}
                  data-testid={`quiz-q-${qIdx + 1}`}
                  className="border-t border-slate-100 dark:border-slate-800 pt-3.5 first:border-t-0 first:pt-0"
                >
                  <legend className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug mb-2">
                    {qIdx + 1}. {q.question}
                  </legend>
                  <div className="space-y-1.5">
                    {q.options.map((opt) => {
                      const chosen = picked === opt.id;
                      const showRight = isAnswered && opt.id === q.correctOptionId;
                      const showWrong = chosen && !isCorrect;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                          aria-pressed={chosen}
                          className={`w-full text-left px-3 py-2 rounded-xl border text-xs sm:text-sm flex items-start justify-between gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff] ${
                            showRight
                              ? 'border-emerald-500/70 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                              : showWrong
                              ? 'border-red-500/70 bg-red-50/80 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/40 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <span className="leading-snug">{opt.label}</span>
                          {showRight && <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />}
                          {showWrong && <X className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <p
                      className={`mt-2 text-xs leading-relaxed ${
                        isCorrect
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <strong className="font-semibold">
                        {isCorrect ? 'Correct:' : 'Not quite:'}
                      </strong>{' '}
                      {q.explanation}
                    </p>
                  )}
                </fieldset>
              );
            })}
          </div>

          {answeredCount === PHOTO_TIPS_QUIZ.length && (
            <div
              role="status"
              data-testid="quiz-score-banner"
              className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
            >
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-snug">
                <strong className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                  Score: {quizScore.correct}/{quizScore.total}.
                </strong>{' '}
                {quizScore.summary}
              </p>
            </div>
          )}
        </section>

        {/* 4. Size explorer (drawn to scale with mm, px, and KB) */}
        <section
          aria-labelledby="size-explorer-heading"
          data-testid="size-explorer"
          className="scroll-mt-20 xl:sticky xl:top-20 rounded-3xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-semibold text-[#3b3bff] dark:text-[#00c6ff]">
                Drawn to scale
              </p>
              <h2
                id="size-explorer-heading"
                className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance"
              >
                Size explorer
              </h2>
            </div>
            <Ruler className="w-5 h-5 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
          </div>

          {/* Preset switcher buttons */}
          <div
            role="group"
            aria-label="Choose a photo size preset"
            className="flex flex-wrap gap-1.5 mb-5"
          >
            {SIZE_EXPLORER_PRESETS.map((preset) => {
              const active = preset.id === selectedSizeId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`size-preset-${preset.id}`}
                  aria-pressed={active}
                  onClick={() => setSelectedSizeId(preset.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff] ${
                    active
                      ? 'bg-[#3b3bff] border-[#3b3bff] text-white'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Shared-scale visual preview frame */}
          <div className="flex-1 min-h-[248px] rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 flex flex-col items-center justify-center p-5 gap-3">
            <div className="flex items-center justify-center min-h-[188px]">
              <div
                data-testid="size-scale-box"
                className="relative rounded-md border-2 border-[#3b3bff] dark:border-[#00c6ff] bg-white dark:bg-slate-900 shadow-md flex flex-col items-center justify-center transition-transform duration-200"
                style={{ width: `${scaleBox.w}px`, height: `${scaleBox.h}px` }}
              >
                {/* Head-height guide proportion */}
                <svg viewBox="0 0 80 100" aria-hidden="true" className="w-[72%] h-[78%] opacity-75">
                  <ellipse cx="40" cy="40" rx="18" ry="23" fill="none" stroke="#00c6ff" strokeWidth="1.6" strokeDasharray="3 2.5" />
                  <circle cx="40" cy="39" r="10" fill="#e5b898" />
                  <path d="M18 86 C21 61, 59 61, 62 86 Z" fill="#1e293b" />
                </svg>
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {selectedSize.widthMm} mm
                </span>
                <span className="absolute top-1/2 -right-2 translate-x-full -translate-y-1/2 text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {selectedSize.heightMm} mm
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 text-center">
              All sizes share the same scale (60 mm tall reference).
            </p>
          </div>

          {/* Readouts: mm, px, KB */}
          <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div>
              <dt className="text-[11px] text-slate-500 dark:text-slate-400">Physical (mm)</dt>
              <dd className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                {selectedSize.widthMm} × {selectedSize.heightMm}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500 dark:text-slate-400">Pixels (300 DPI)</dt>
              <dd className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                {selectedSize.widthPx} × {selectedSize.heightPx}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-slate-500 dark:text-slate-400">Typical KB</dt>
              <dd className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {selectedSize.typicalKbRange}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              {selectedSize.typicalUse} · Portal limits vary, so double-check before submitting.
            </p>
            <button
              type="button"
              data-testid="size-explorer-use-btn"
              onClick={() =>
                onSelectPresetAndUpload(
                  selectedSize.presetToOpen,
                  'white',
                  selectedSize.presetToOpen === 'custom'
                    ? { widthMm: selectedSize.widthMm, heightMm: selectedSize.heightMm }
                    : undefined
                )
              }
              className="shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-bold active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00c6ff]"
            >
              <span>Use {selectedSize.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HomeExploreSection;
