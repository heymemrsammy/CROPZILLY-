import React from 'react';
import { ArrowLeft, BookOpen, FileText } from 'lucide-react';
import { AboutInfoPage, ContactInfoPage, PrivacyInfoPage } from './BrandInfoPages';

export type InfoPageType = 'about' | 'privacy' | 'contact' | 'terms' | 'licences';

interface InfoPageProps {
  pageType: InfoPageType;
  onBack: () => void;
  onNavigate: (page: InfoPageType) => void;
}

export const InfoPage: React.FC<InfoPageProps> = ({ pageType, onBack, onNavigate }) => {
  const isRedesigned = pageType === 'about' || pageType === 'privacy' || pageType === 'contact';

  const compactPages: Record<
    'terms' | 'licences',
    { title: string; subtitle: string; icon: React.ReactNode; body: React.ReactNode }
  > = {
    terms: {
      title: 'Terms of Use',
      subtitle: 'Simple terms for using Cropzilly responsibly.',
      icon: <FileText className="w-6 h-6 text-indigo-600" />,
      body: (
        <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
          <p>
            By uploading or processing an image in Cropzilly, you confirm that you have the legal
            right and permission to edit that photo.
          </p>
          <p>
            Official passport, visa, CNIC, and university portal rules (such as HEC, PPSC, FPSC, NUST, or
            embassy portals) frequently prohibit brightness, contrast, warmth, sharpening, borders, or
            background edits that alter your appearance or framing. Always verify the exact official
            requirements before submitting any photo.
          </p>
          <p>
            <strong>HD</strong> and cloud background removal rely on a third-party cloud server and may
            occasionally be busy or unavailable. This service is provided “as is” without warranty of
            acceptance by any authority or portal.
          </p>
        </div>
      )
    },
    licences: {
      title: 'Open-source licences',
      subtitle: 'Third-party software and open-source notices used by this application.',
      icon: <BookOpen className="w-6 h-6 text-slate-600" />,
      body: (
        <div className="space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <p>
            Cropzilly incorporates open-source libraries and models. Copyright notices and licence
            terms for these components are listed below for attribution:
          </p>

          <div className="divide-y divide-slate-200 dark:divide-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
            <div className="p-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">React &amp; React DOM</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">MIT License — Copyright (c) Meta Platforms, Inc. and affiliates.</p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">Lucide Icons</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">ISC License — Copyright (c) Lucide Contributors.</p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">BiRefNet (Bilateral Reference Network)</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">MIT License — Copyright (c) ZhengPeng7 &amp; contributors. Remote demo hosted via Gradio / Hugging Face Spaces.</p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">Transformers.js / ONNX Runtime Web</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Apache License 2.0 / MIT License — Copyright (c) Hugging Face &amp; Microsoft Corporation.</p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">MediaPipe Tasks Vision</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Apache License 2.0 — Copyright (c) Google LLC.</p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">UpscalerJS &amp; ESRGAN Models</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">MIT License — Copyright (c) Kevin Scott &amp; contributors. Powered by TensorFlow.js (Apache License 2.0).</p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">jsPDF &amp; JSZip</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">MIT License — Copyright (c) Parallax / Stuart Knightley &amp; contributors.</p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-bold text-slate-900 dark:text-white">Tailwind CSS &amp; Vite</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">MIT License — Copyright (c) Tailwind Labs, Inc. &amp; Evan You / Vite contributors.</p>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            Full licence texts are available in the respective open-source repositories.
          </p>
        </div>
      )
    }
  };

  const navStrip = (
    <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2.5 text-xs font-semibold">
      {(['about', 'privacy', 'contact', 'terms', 'licences'] as const).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onNavigate(p)}
          className={`px-3 py-1.5 rounded-lg border transition-colors ${
            p === pageType
              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {p === 'licences' ? 'Open-source licences' : p.charAt(0).toUpperCase() + p.slice(1)}
        </button>
      ))}
    </div>
  );

  if (isRedesigned) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Studio
        </button>

        {pageType === 'about' && <AboutInfoPage onBack={onBack} />}
        {pageType === 'privacy' && <PrivacyInfoPage onOpenContact={() => onNavigate('contact')} />}
        {pageType === 'contact' && <ContactInfoPage />}

        {navStrip}
      </div>
    );
  }

  const current = compactPages[pageType];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Studio
      </button>

      <article className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-10">
        <div className="flex items-start gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
            {current.icon}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {current.title}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{current.subtitle}</p>
          </div>
        </div>

        <div className="dark:[&_p]:text-slate-300 dark:[&_li]:text-slate-300 dark:[&_h4]:text-white dark:[&_code]:bg-slate-800 dark:[&_code]:text-slate-200">
          {current.body}
        </div>

        {navStrip}
      </article>
    </div>
  );
};
