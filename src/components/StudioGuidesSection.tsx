import React, { useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown } from 'lucide-react';
import { STUDIO_GUIDE_ARTICLES, type StudioGuideArticle } from '../data/studioGuidesData';
import { StudioGuideWidget } from './StudioGuideWidgets';

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const scrollToUploader = () => {
  const reduced = prefersReducedMotion();
  const target = document.getElementById('top');
  if (target) {
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  } else {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }
};

const StudioGuideCard: React.FC<{ article: StudioGuideArticle }> = ({ article }) => {
  const cardRef = useRef<HTMLElement | null>(null);
  const [showKeyChecklist, setShowKeyChecklist] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    el.style.transform = `perspective(1000px) rotateX(${(-y * 3.2).toFixed(2)}deg) rotateY(${(x * 3.2).toFixed(2)}deg) translate3d(0, -5px, 0)`;
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = '';
  };

  return (
    <article
      ref={cardRef}
      data-testid={`sg-article-${article.id}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`cz-sg-card group relative rounded-[24px] p-[1.5px] flex flex-col transition-shadow duration-300 ${article.borderGlowClass}`}
      style={{
        backgroundImage: `linear-gradient(135deg, ${article.accentFrom}88 0%, rgba(148,163,184,0.28) 50%, ${article.accentTo}88 100%)`
      }}
    >
      <div className="relative flex-1 rounded-[22.5px] bg-white/95 dark:bg-slate-950/95 p-5 sm:p-6 flex flex-col gap-4 overflow-hidden">
        {/* Subtle internal corner glow */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-44 h-44 rounded-full opacity-20 dark:opacity-25 transition-opacity duration-300 group-hover:opacity-40"
          style={{
            background: `radial-gradient(circle, ${article.accentTo} 0%, transparent 70%)`
          }}
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold tracking-tight ${article.badgeClass}`}
          >
            <span className="font-mono tabular-nums opacity-80">{article.number}</span>
            <span>·</span>
            <span>{article.category}</span>
          </span>
        </div>

        {/* Full article heading + SEO paragraphs always rendered in semantic HTML */}
        <div className="relative z-10 space-y-2.5">
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug tracking-tight text-balance">
            {article.title}
          </h3>
          {article.paragraphs.map((para, idx) => (
            <p
              key={idx}
              className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
            >
              {para}
            </p>
          ))}
        </div>

        {/* Interactive Mini-Widget */}
        <div className="relative z-10 pt-0.5">
          <StudioGuideWidget id={article.id} />
        </div>

        {/* Optional expandable quick-checklist (all SEO paragraphs remain visible above) */}
        <div className="relative z-10 border-t border-slate-200/80 dark:border-slate-800/80 pt-3 flex flex-col gap-2.5 mt-auto">
          <button
            type="button"
            data-testid={`sg-expand-${article.id}`}
            aria-expanded={showKeyChecklist}
            onClick={() => setShowKeyChecklist((prev) => !prev)}
            className="inline-flex items-center justify-between gap-2 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-sky-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md"
          >
            <span>Key tool highlights</span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                showKeyChecklist ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {showKeyChecklist && (
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 animate-studio-fade">
              {article.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check
                    className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-1 flex justify-end">
            <button
              type="button"
              data-testid={`sg-cta-${article.id}`}
              onClick={scrollToUploader}
              className="cz-sg-cta relative overflow-hidden inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              style={{
                backgroundImage: `linear-gradient(115deg, ${article.accentFrom}, ${article.accentTo})`
              }}
            >
              <span className="relative z-10">Open in Studio</span>
              <ArrowRight className="relative z-10 w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

const StudioGuidesSection: React.FC = () => {
  return (
    <section
      id="studio-guides"
      aria-labelledby="studio-guides-heading"
      data-testid="studio-guides-section"
      className="relative max-w-[1440px] mx-auto px-4 sm:px-6 pb-12 pt-2 scroll-mt-20 overflow-x-clip"
    >
      {/* Ambient radial aurora glow blobs (zero heavy blur-3xl) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div
          className="cz-sg-aurora absolute top-6 left-8 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(79,70,229,0.16) 0%, rgba(79,70,229,0) 70%)' }}
        />
        <div
          className="cz-sg-aurora absolute bottom-6 right-10 w-96 h-96 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(14,165,233,0.18) 0%, rgba(14,165,233,0) 70%)',
            animationDelay: '2.5s'
          }}
        />
      </div>

      {/* Animated gradient border container */}
      <div className="cz-sg-border-wrap rounded-[30px] p-[1.5px] shadow-xl shadow-indigo-950/10 dark:shadow-black/45">
        <div className="relative rounded-[28.5px] bg-slate-50/95 dark:bg-slate-950/95 px-4 sm:px-6 lg:px-8 py-8 sm:py-11 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(560px_circle_at_10%_6%,rgba(56,189,248,0.08),transparent_62%),radial-gradient(560px_circle_at_90%_94%,rgba(99,102,241,0.1),transparent_62%)]"
          />

          <div className="relative z-10">
            <header className="max-w-3xl mx-auto text-center mb-8 sm:mb-10">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-sky-400">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cropzilly Studio Feature Guides &amp; Articles</span>
              </p>
              <h2
                id="studio-guides-heading"
                className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance leading-tight"
              >
                Master Every Studio Tool: Complete ID &amp; Exam Photo Guides
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Explore how each Cropzilly tool solves real passport, job portal, and printing requirements right inside your browser.
              </p>
            </header>

            {/* 2-column grid on desktop, 1-column on 360px mobile */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
              {STUDIO_GUIDE_ARTICLES.map((article) => (
                <StudioGuideCard key={article.id} article={article} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StudioGuidesSection;
