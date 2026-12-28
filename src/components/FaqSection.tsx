import React from 'react';
import { HelpCircle } from 'lucide-react';

export const FaqSection: React.FC = () => {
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
        <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3">
          <HelpCircle className="w-5 h-5" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, idx) => (
          <div key={idx} className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-start gap-2.5">
              <span className="text-blue-600 dark:text-blue-400 font-extrabold">Q.</span>
              <span>{faq.q}</span>
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 pl-6 leading-relaxed">{faq.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
