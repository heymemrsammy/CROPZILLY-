import React from 'react';
import { ArrowLeft, BookOpen, FileText, Info, Mail, ShieldCheck } from 'lucide-react';

export type InfoPageType = 'about' | 'privacy' | 'contact' | 'terms' | 'licences';

interface InfoPageProps {
  pageType: InfoPageType;
  onBack: () => void;
  onNavigate: (page: InfoPageType) => void;
}

export const InfoPage: React.FC<InfoPageProps> = ({ pageType, onBack, onNavigate }) => {
  const pages: Record<
    InfoPageType,
    { title: string; subtitle: string; icon: React.ReactNode; body: React.ReactNode }
  > = {
    about: {
      title: 'About StampSizePhoto',
      subtitle: 'Fast stamp, passport, and visa photo studio designed for clarity and control.',
      icon: <Info className="w-6 h-6 text-blue-600" />,
      body: (
        <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
          <p>
            StampSizePhoto helps you change photo backgrounds, frame portraits to exact 300 DPI ID sizes
            (Stamp 20×25 mm, Passport 35×45 mm, US Visa 2×2 inch, or custom dimensions), adjust lighting,
            add optional borders or a name/date strip, compress under portal KB limits, and export single
            photos (PNG, JPG, PDF) or printable 4×6 / A4 sheets.
          </p>
          <p>
            Background removal offers <strong>Standard</strong> mode by default, with an optional{' '}
            <strong>HD</strong> pass under Max Quality that combines both results for cleaner hair and
            body edges. When you use <strong>HD</strong> (or cloud Standard processing), your photo goes
            over HTTPS to a third-party cloud server. If the cloud service is unavailable, an on-device
            Standard fallback runs directly in your browser.
          </p>
          <p>
            All framing, rotation, flipping, straightening, photo adjustments, hair controls, borders,
            name/date strips, PDF/JPG exports, and print sheets run directly in your browser.
          </p>
        </div>
      )
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'Clear details about when photos stay on your device and when they go to a cloud server.',
      icon: <ShieldCheck className="w-6 h-6 text-emerald-600" />,
      body: (
        <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/70 text-amber-950 dark:text-amber-100 text-sm leading-relaxed">
            <strong className="block mb-1">Important: Third-Party Cloud Processing</strong>
            When you use cloud background removal — including <strong>HD</strong> mode — your original
            photo <strong>is sent over HTTPS to a third-party cloud server</strong> to extract the cutout.
            That third-party provider’s own privacy policy and retention rules govern requests handled on
            their server.
          </div>

          <h4 className="font-bold text-slate-900 text-base pt-1">When photos stay strictly on your device</h4>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>If the cloud service is unavailable and the on-device <strong>Standard</strong> fallback runs, the image is processed entirely inside your browser.</li>
            <li>Live camera preview and capture run solely on your device — nothing is uploaded from the camera until you choose to process a captured photo.</li>
            <li>All editing after background removal — background color, hair controls, brush touch-ups, brightness/contrast/warmth/sharpness, rotate/flip/straighten, photo checks, borders, name/date strip, PDF/JPG export, and print sheets — runs locally in your browser memory.</li>
          </ul>

          <h4 className="font-bold text-slate-900 text-base pt-1">What is saved in your browser (localStorage)</h4>
          <p>
            Only your preferences (such as last selected <strong>background color</strong>,{' '}
            <strong>photo size preset</strong>, <strong>target file size</strong>, theme, and saved
            template favourites) are stored in your browser’s{' '}
            <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">localStorage</code> for
            convenience. <strong>Photos, masks, names, and dates are never saved</strong> to localStorage,
            cookies, or any app database.
          </p>

          <h4 className="font-bold text-slate-900 text-base pt-1">Accounts &amp; Tracking</h4>
          <p>
            This app has no user accounts, login, backend database, or advertising trackers. Closing or
            reloading the tab clears your uploaded photo and edits from memory.
          </p>
        </div>
      )
    },
    contact: {
      title: 'Contact',
      subtitle: 'Bug reports, size preset suggestions, or privacy questions.',
      icon: <Mail className="w-6 h-6 text-blue-600" />,
      body: (
        <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
          <p>
            Have feedback, found a bug with a specific photo size, or need a preset for an exam or
            government portal? Reach out by email and include your browser name and the preset dimensions.
          </p>
          <div className="bg-slate-50 dark:bg-slate-800/70 p-5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Support Email</p>
            <a
              href="mailto:support@stampsizephoto.local"
              className="text-blue-600 dark:text-blue-400 hover:underline font-semibold text-base"
            >
              support@stampsizephoto.local
            </a>
          </div>
          <p className="text-xs text-slate-500">
            Please do not email original passport, CNIC, or sensitive identity documents.
          </p>
        </div>
      )
    },
    terms: {
      title: 'Terms of Use',
      subtitle: 'Simple terms for using StampSizePhoto responsibly.',
      icon: <FileText className="w-6 h-6 text-indigo-600" />,
      body: (
        <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
          <p>
            By uploading or processing an image in StampSizePhoto, you confirm that you have the legal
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
            StampSizePhoto incorporates open-source libraries and models. Copyright notices and licence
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

  const current = pages[pageType];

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

        <div className="mt-10 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2.5 text-xs font-semibold">
          {(['about', 'privacy', 'contact', 'terms', 'licences'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onNavigate(p)}
              className={`px-3 py-1.5 rounded-lg border transition-colors ${
                p === pageType
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {p === 'licences' ? 'Open-source licences' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </article>
    </div>
  );
};
