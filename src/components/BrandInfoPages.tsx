import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Brush,
  Check,
  Cloud,
  Copy,
  Crop,
  Database,
  Download,
  Globe2,
  HardDrive,
  Laptop,
  Lock,
  Mail,
  MessageSquare,
  Palette,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  UserX
} from 'lucide-react';
import { CropzillyLogo } from './CropzillyLogo';

export const CONTACT_EMAIL = 'saimsajidaipro@gmail.com';

export type FeedbackType = 'bug' | 'idea' | 'other';

export function buildFeedbackMailto(type: FeedbackType, message: string): string {
  const label = type === 'bug' ? 'Bug Report' : type === 'idea' ? 'Feature Idea' : 'Feedback';
  const subject = `[Cropzilly] ${label}`;
  const cleanMsg = message.trim();
  const body = cleanMsg
    ? `${cleanMsg}\n\n---\nNote: No photos were attached.`
    : 'Hi Cropzilly team,\n\n(Write your message here. Please do not attach passport, CNIC, or personal ID photos.)';
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const RevealSection: React.FC<{
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}> = ({ children, className = '', delayMs = 0 }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`cz-reveal ${visible ? 'cz-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

const ABOUT_FEATURES: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
}[] = [
  {
    title: 'Background change',
    description: 'Swap messy walls for pure white, light blue, royal blue, custom colours, gradients, or coded studio backdrops.',
    icon: Palette,
    iconBg: 'from-blue-500 to-cyan-500'
  },
  {
    title: 'Stamp and passport sizes',
    description: 'Frame portraits at 300 DPI for Stamp (20×25 mm), Passport (35×45 mm), US Visa (2×2 in), or custom dimensions.',
    icon: Crop,
    iconBg: 'from-indigo-500 to-violet-500'
  },
  {
    title: 'KB limit compression',
    description: 'Set an exact portal file size limit (such as under 25 KB, 30 KB, 50 KB, or 240 KB) before downloading your JPG.',
    icon: HardDrive,
    iconBg: 'from-emerald-500 to-teal-500'
  },
  {
    title: 'Print sheets',
    description: 'Arrange multiple copies onto 4×6 inch or A4 sheets with crisp cutting guides and a 50 mm scale check.',
    icon: Printer,
    iconBg: 'from-sky-500 to-blue-600'
  },
  {
    title: 'Templates and frames',
    description: 'Style non-official portraits with colour looks, 20 drawn backgrounds, soft shadows, and 10 clean frames.',
    icon: Sparkles,
    iconBg: 'from-fuchsia-500 to-purple-600'
  },
  {
    title: 'Brush tools',
    description: 'Touch up fine edges with Erase, Restore, and a separate Pen layer, complete with zoom, magnifier, undo, and redo.',
    icon: Brush,
    iconBg: 'from-amber-500 to-orange-500'
  },
  {
    title: 'Country photo pages',
    description: 'Dedicated preset pages and Student Hub checkers for US, UK, Saudi Arabia, India, Pakistan, and UAE forms.',
    icon: Globe2,
    iconBg: 'from-rose-500 to-pink-600'
  }
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Upload your photo',
    description: 'Choose a JPG, PNG, or WebP portrait, paste from your clipboard, or snap a quick photo with your camera.',
    icon: Upload,
    accent: 'from-blue-500 to-cyan-500'
  },
  {
    step: '02',
    title: 'Pick background, crop & refine',
    description: 'Use Standard (or optional HD) cutout, choose your backdrop and exact 300 DPI size, then adjust edges or lighting.',
    icon: Palette,
    accent: 'from-indigo-500 to-violet-500'
  },
  {
    step: '03',
    title: 'Save or print',
    description: 'Compress under your portal KB limit, export PNG, JPG, or PDF, or generate a ready-to-cut 4×6 or A4 print sheet.',
    icon: Download,
    accent: 'from-fuchsia-500 to-pink-500'
  }
];

export const AboutInfoPage: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="space-y-8 sm:space-y-10">
    {/* Colourful glowing hero */}
    <section className="cz-info-hero-about relative overflow-hidden rounded-3xl p-6 sm:p-10 text-white">
      <div aria-hidden="true" className="cz-orb-float pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-fuchsia-400/30 blur-3xl" />
      <div aria-hidden="true" className="cz-orb-float-slow pointer-events-none absolute -bottom-14 -left-10 w-56 h-56 rounded-full bg-cyan-300/25 blur-3xl" />

      <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="p-1.5 rounded-2xl bg-white/15 backdrop-blur-md ring-1 ring-white/25 shadow-lg">
          <CropzillyLogo size={56} className="rounded-xl" />
        </div>
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">About Cropzilly</h1>
          <p className="text-sm sm:text-base text-blue-50/95 leading-relaxed">
            Cropzilly is a fast stamp size, passport, and ID photo studio built for clarity and
            control. Change backgrounds, crop to exact 300 DPI dimensions, meet strict KB limits,
            and prepare clean print sheets from any phone or desktop.
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-6">
        <button
          type="button"
          onClick={onBack}
          className="cz-btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-blue-50 text-sm font-bold shadow-lg transition-transform active:scale-95"
        >
          <span>Open Photo Studio</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>

    {/* Feature cards */}
    <RevealSection className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          What you can do with Cropzilly
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Everything you need for ID photos, job portals, exam forms, and home prints in one workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ABOUT_FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <RevealSection key={feat.title} delayMs={Math.min(idx * 45, 240)}>
              <article className="cz-card-lift h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col gap-3">
                <span className={`w-11 h-11 rounded-xl bg-gradient-to-br ${feat.iconBg} text-white flex items-center justify-center shadow-md`}>
                  <Icon className="w-5 h-5" />
                </span>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{feat.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              </article>
            </RevealSection>
          );
        })}
      </div>
    </RevealSection>

    {/* Animated 3-step How it works timeline */}
    <RevealSection className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6 shadow-xs">
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          How it works
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Three straightforward steps from raw portrait to finished download or print sheet.
        </p>
      </div>

      {/* Horizontal on desktop, vertical on mobile */}
      <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          aria-hidden="true"
          className="hidden md:block absolute top-6 left-[16%] right-[16%] h-1 rounded-full cz-timeline-track opacity-85"
        />
        <div
          aria-hidden="true"
          className="md:hidden absolute top-6 bottom-6 left-[23px] w-1 rounded-full cz-timeline-track-v opacity-85"
        />

        {HOW_IT_WORKS_STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.step} className="relative flex md:flex-col items-start md:items-center md:text-center gap-4">
              <div className={`relative z-10 w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br ${item.accent} text-white flex items-center justify-center shadow-lg ring-4 ring-white dark:ring-slate-900`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-1 pt-0.5 md:pt-1">
                <span className="inline-block text-[11px] font-mono font-bold tracking-wider uppercase text-indigo-600 dark:text-indigo-400">
                  Step {item.step}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </RevealSection>

    {/* Honest processing note */}
    <RevealSection>
      <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-blue-50 to-purple-50 dark:from-indigo-950/50 dark:via-slate-900 dark:to-purple-950/40 border border-indigo-200/80 dark:border-indigo-800/70 p-5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
        Background removal uses <strong>Standard</strong> mode by default and an optional{' '}
        <strong>HD</strong> pass. Cloud background removal sends your photo over HTTPS to a
        third-party cloud server; when the cloud is unavailable, an on-device Standard fallback runs
        right in your browser. Cropping, adjustments, templates, brush edits, KB compression, and
        print sheets always run directly in your browser.
      </div>
    </RevealSection>
  </div>
);

export const ContactInfoPage: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('bug');
  const [message, setMessage] = useState('');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      const input = document.createElement('input');
      input.value = CONTACT_EMAIL;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(input);
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleSendFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    window.location.href = buildFeedbackMailto(feedbackType, message);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Colourful hero */}
      <section className="cz-info-hero-contact relative overflow-hidden rounded-3xl p-6 sm:p-10 text-white">
        <div aria-hidden="true" className="cz-orb-float pointer-events-none absolute -top-12 -right-10 w-48 h-48 rounded-full bg-pink-300/35 blur-3xl" />
        <div aria-hidden="true" className="cz-orb-float-slow pointer-events-none absolute -bottom-14 -left-10 w-52 h-52 rounded-full bg-sky-300/30 blur-3xl" />
        <div className="relative z-10 flex items-start gap-4">
          <span className="w-13 h-13 rounded-2xl bg-white/15 backdrop-blur-md ring-1 ring-white/25 flex items-center justify-center shrink-0">
            <Mail className="w-6 h-6 text-white" />
          </span>
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Contact Cropzilly</h1>
            <p className="text-sm sm:text-base text-purple-50/95 leading-relaxed">
              Report a bug, suggest a new photo size or feature, or ask a question about privacy.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Direct email + copy card */}
        <RevealSection className="lg:col-span-2">
          <div className="cz-card-lift h-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white flex items-center justify-center shadow-md">
                <Mail className="w-5 h-5" />
              </span>
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Direct Email
                </p>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  data-testid="contact-email-link"
                  className="text-base sm:text-lg font-bold text-indigo-700 dark:text-indigo-300 hover:underline break-all"
                >
                  {CONTACT_EMAIL}
                </a>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Include your browser name and the preset size when reporting an issue so we can reproduce it quickly.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                data-testid="copy-email-btn"
                onClick={handleCopyEmail}
                className="cz-btn-shine w-full h-11 px-4 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-200 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors active:scale-95"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied!' : 'Copy email'}</span>
              </button>

              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Never attach photos.</strong> Do not email original passports, CNICs, or sensitive identity documents.
                </span>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* Send Feedback form opening user's email app */}
        <RevealSection className="lg:col-span-3" delayMs={80}>
          <form
            onSubmit={handleSendFeedback}
            className="cz-card-lift h-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5"
          >
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500 to-pink-600 text-white flex items-center justify-center shadow-md shrink-0">
                <MessageSquare className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Send Feedback</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Opens your email app with a pre-filled message — no photos are attached.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Feedback type
              </span>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'bug', label: 'Bug' },
                  { id: 'idea', label: 'Idea' },
                  { id: 'other', label: 'Other' }
                ] as const).map((opt) => {
                  const selected = feedbackType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`feedback-type-${opt.id}`}
                      aria-pressed={selected}
                      onClick={() => setFeedbackType(opt.id)}
                      className={`h-10 rounded-xl border text-sm font-bold transition-all active:scale-95 ${
                        selected
                          ? 'border-transparent bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-2">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Message
              </span>
              <textarea
                data-testid="feedback-message-input"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what happened or what you would like to see improved..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
              />
            </label>

            <button
              type="submit"
              data-testid="send-feedback-btn"
              className="cz-btn-shine w-full sm:w-auto h-11 px-6 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95"
            >
              <Send className="w-4 h-4" />
              <span>Send Feedback</span>
            </button>
          </form>
        </RevealSection>
      </div>
    </div>
  );
};

export const PrivacyInfoPage: React.FC<{ onOpenContact: () => void }> = ({ onOpenContact }) => {
  const sections: {
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    body: React.ReactNode;
  }[] = [
    {
      title: 'Cloud background removal',
      icon: Cloud,
      iconBg: 'from-amber-500 to-orange-500',
      body: (
        <p>
          When you use cloud background removal — including <strong>HD</strong> mode — your photo{' '}
          <strong>may be sent over HTTPS to third-party cloud servers</strong> to separate the
          person from the background. Those third-party providers handle requests under their own
          privacy and retention policies.
        </p>
      )
    },
    {
      title: 'What runs on your device',
      icon: Laptop,
      iconBg: 'from-emerald-500 to-teal-500',
      body: (
        <ul className="list-disc pl-5 space-y-1.5">
          <li>When the cloud service is unavailable, the on-device <strong>Standard</strong> fallback processes the photo inside your browser.</li>
          <li>Camera preview stays on your device until you choose to process a captured photo.</li>
          <li>Cropping, rotation, straightening, background colours, templates, frames, hair controls, Erase/Restore/Pen edits, KB compression, PDF/JPG exports, and print sheets run locally in your browser memory.</li>
        </ul>
      )
    },
    {
      title: 'What is saved in your browser',
      icon: Database,
      iconBg: 'from-blue-500 to-indigo-600',
      body: (
        <p>
          Only convenience preferences — such as your last selected background colour, photo size
          preset, target KB limit, theme, and saved template favourites — are stored in your
          browser’s <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">localStorage</code>.{' '}
          <strong>Your photos, cutout masks, names, and dates are never saved</strong> to browser
          storage, cookies, or any app database.
        </p>
      )
    },
    {
      title: 'Accounts & tracking',
      icon: UserX,
      iconBg: 'from-violet-500 to-purple-600',
      body: (
        <p>
          Cropzilly has no user accounts, logins, backend database, or advertising trackers.
          Closing or reloading the browser tab clears your uploaded photo and edits from memory.
        </p>
      )
    },
    {
      title: 'How to contact us',
      icon: Lock,
      iconBg: 'from-cyan-500 to-blue-600',
      body: (
        <div className="space-y-3">
          <p>
            If you have a privacy question, please reach out at{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline break-all"
            >
              {CONTACT_EMAIL}
            </a>
            . Please do not attach passport, CNIC, or personal ID photos.
          </p>
          <button
            type="button"
            onClick={onOpenContact}
            className="cz-btn-shine inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 text-white text-xs font-bold shadow-md transition-transform active:scale-95"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Open Contact page</span>
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Colourful hero */}
      <section className="cz-info-hero-privacy relative overflow-hidden rounded-3xl p-6 sm:p-10 text-white">
        <div aria-hidden="true" className="cz-orb-float pointer-events-none absolute -top-10 -right-12 w-48 h-48 rounded-full bg-teal-300/35 blur-3xl" />
        <div aria-hidden="true" className="cz-orb-float-slow pointer-events-none absolute -bottom-14 -left-10 w-52 h-52 rounded-full bg-blue-300/30 blur-3xl" />
        <div className="relative z-10 flex items-start gap-4">
          <span className="w-13 h-13 rounded-2xl bg-white/15 backdrop-blur-md ring-1 ring-white/25 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-white" />
          </span>
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Privacy Policy</h1>
            <p className="text-sm sm:text-base text-teal-50/95 leading-relaxed">
              An honest summary of when photos may be sent to third-party cloud servers, what runs
              on your device, and what your browser stores.
            </p>
          </div>
        </div>
      </section>

      <RevealSection>
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-800/80 p-4 sm:p-5 flex items-start gap-3 text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p>
            <strong>Please note:</strong> Photos used for cloud background removal (including HD
            mode) may leave your device and be sent over HTTPS to third-party cloud servers.
          </p>
        </div>
      </RevealSection>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((section, idx) => {
          const Icon = section.icon;
          const fullWidth = idx === sections.length - 1;
          return (
            <RevealSection key={section.title} delayMs={Math.min(idx * 50, 220)} className={fullWidth ? 'md:col-span-2' : ''}>
              <article className="cz-card-lift h-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <span className={`w-10 h-10 rounded-xl bg-gradient-to-br ${section.iconBg} text-white flex items-center justify-center shadow-md shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    {section.title}
                  </h2>
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {section.body}
                </div>
              </article>
            </RevealSection>
          );
        })}
      </div>
    </div>
  );
};
