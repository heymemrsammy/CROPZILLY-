import React, { useState } from 'react';
import { HelpCircle, Plus } from 'lucide-react';

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: 'How does background removal achieve fine hair quality?',
      a: 'By default, your photo runs in Standard mode for crisp hair detail. Click Max Quality to also run HD (your photo goes to a third-party cloud server) and combine both by region for clean hair and body edges. If the cloud service is unavailable, an on-device Standard fallback runs right in your browser.'
    },
    {
      q: 'What is a stamp size photo?',
      a: 'A stamp size photo is a compact ID photograph measuring 20 × 25 mm (236 × 295 px at 300 DPI), commonly used on admission forms, employment registers, and official documents in Pakistan and India.'
    },
    {
      q: 'Can I remove leftover color halo around hair?',
      a: 'Yes. Use the dedicated Hair Controls panel with Hair Edge Cleanup (-3 to +3 px), Hair Edge Softness (0 to 3 px), Hair Gap Cleaner (0-100), Fine Strands (0-100), and Color Spill Removal (0-100, colour only), plus Erase gap and Restore strand brushes down to 1 px at up to 800% zoom.'
    },
    {
      q: 'How do I compress my photo under 50 KB for portals like HEC, PPSC, FPSC, or NUST?',
      a: 'Use the Portal File Size Limit slider in the Export panel or click JPG (< 50 KB). The tool lowers JPEG quality first and only reduces dimensions if needed to stay under your exact limit.'
    },
    {
      q: 'Can I print multiple copies on 4×6 or A4 photo paper?',
      a: 'Yes. Click Generate Print Sheet to arrange 8, 12, or 24 copies at 300 DPI onto a 4×6 inch or A4 sheet with thin light-grey cutting guides, ready to download as JPG or PDF.'
    }
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a
      }
    }))
  };

  return (
    <section id="faqs" className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="text-center mb-10">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500/15 to-violet-500/15 dark:from-blue-500/20 dark:to-violet-500/20 border border-blue-200/70 dark:border-blue-800/70 text-blue-600 dark:text-cyan-300 flex items-center justify-center mx-auto mb-3 shadow-xs">
          <HelpCircle className="w-5 h-5" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Frequently Asked Questions
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          Quick answers on cutouts, hair cleanup, portal KB limits, and 300 DPI printing.
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          const panelId = `faq-panel-${idx}`;
          const btnId = `faq-btn-${idx}`;

          return (
            <div
              key={faq.q}
              style={{ animationDelay: `${idx * 55}ms` }}
              className={`cz-ref-row relative overflow-hidden rounded-2xl border transition-all duration-300 ease-out ${
                isOpen
                  ? 'bg-white dark:bg-slate-900 border-blue-300/90 dark:border-indigo-500/60 shadow-md shadow-blue-500/5 dark:shadow-indigo-950/50'
                  : 'bg-white/90 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Subtle active left accent bar */}
              <div
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#00c6ff] via-[#3b3bff] to-[#8b2cf5] transition-opacity duration-300 ${
                  isOpen ? 'opacity-100' : 'opacity-0'
                }`}
              />

              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                className="w-full text-left px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
              >
                <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-start gap-2.5 leading-snug">
                  <span className="text-blue-600 dark:text-cyan-400 font-extrabold shrink-0">Q.</span>
                  <span>{faq.q}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-300 ${
                    isOpen
                      ? 'rotate-45 bg-blue-600 border-blue-600 text-white shadow-xs'
                      : 'rotate-0 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                </span>
              </button>

              <div
                id={panelId}
                role="region"
                aria-labelledby={btnId}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <p className="text-sm text-slate-600 dark:text-slate-400 px-5 sm:px-6 pb-5 pl-[46px] sm:pl-[52px] leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
