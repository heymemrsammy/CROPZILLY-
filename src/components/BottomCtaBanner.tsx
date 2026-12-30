import React from 'react';
import { ArrowUp } from 'lucide-react';

interface BottomCtaBannerProps {
  onScrollToUpload?: () => void;
}

export const BottomCtaBanner: React.FC<BottomCtaBannerProps> = ({ onScrollToUpload }) => {
  const handleClick = () => {
    if (onScrollToUpload) {
      onScrollToUpload();
      return;
    }
    const target = document.getElementById('top');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 pt-4">
      <div className="relative overflow-hidden rounded-3xl border border-indigo-400/25 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-6 py-12 sm:px-12 sm:py-16 text-center shadow-2xl shadow-indigo-950/30">
        {/* Glassmorphic ambient orbs */}
        <div
          aria-hidden="true"
          className="cz-orb-float pointer-events-none absolute -top-24 -left-16 w-64 h-64 rounded-full bg-cyan-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="cz-orb-float-slow pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-fuchsia-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_circle_at_50%_0%,rgba(99,102,241,0.22),transparent_65%)]"
        />

        <div className="relative z-10 max-w-2xl mx-auto space-y-5">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight text-balance">
            Ready to Create Your 300 DPI ID Photo?
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed text-balance">
            Upload your portrait above to remove the background, set exact stamp or passport dimensions, and download in seconds.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleClick}
              className="cz-cta-glow cz-btn-shine inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#00c6ff] via-[#3b3bff] to-[#8b2cf5] text-white text-sm sm:text-base font-bold shadow-lg shadow-indigo-600/40 transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <span>Scroll Up &amp; Upload Photo</span>
              <ArrowUp className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
