import React from 'react';
import { ArrowUp, Upload } from 'lucide-react';

interface BottomCtaBannerProps {
  onScrollToUpload?: () => void;
  onUploadClick?: () => void;
}

export const BottomCtaBanner: React.FC<BottomCtaBannerProps> = ({
  onScrollToUpload,
  onUploadClick
}) => {
  const handleScrollTop = () => {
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

  const handlePrimaryClick = () => {
    if (onUploadClick) {
      onUploadClick();
      return;
    }
    handleScrollTop();
  };

  return (
    <section
      aria-labelledby="final-cta-heading"
      data-testid="final-upload-cta"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-12 pt-2"
    >
      <div className="relative overflow-hidden rounded-3xl border border-indigo-400/25 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-6 py-12 sm:px-12 sm:py-16 text-center shadow-2xl shadow-indigo-950/30">
        {/* Lightweight radial-gradient ambient glow (no expensive software blur-3xl) */}
        <div
          aria-hidden="true"
          className="cz-orb-float pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(0,198,255,0.28) 0%, rgba(0,198,255,0) 70%)' }}
        />
        <div
          aria-hidden="true"
          className="cz-orb-float-slow pointer-events-none absolute -bottom-24 -right-16 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255,61,154,0.24) 0%, rgba(255,61,154,0) 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_circle_at_50%_0%,rgba(99,102,241,0.22),transparent_65%)]"
        />

        <div className="relative z-10 max-w-2xl mx-auto space-y-5">
          <h2
            id="final-cta-heading"
            className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight text-balance"
          >
            Ready to prepare your ID photo?
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed text-balance">
            Upload a clear portrait to remove the background, frame exact 300 DPI dimensions, and download or print sheets in seconds.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              data-testid="final-cta-upload-btn"
              onClick={handlePrimaryClick}
              className="cz-cta-glow cz-btn-shine w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#00c6ff] via-[#3b3bff] to-[#8b2cf5] text-white text-sm sm:text-base font-bold shadow-lg shadow-indigo-600/40 transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>Upload your photo</span>
            </button>
            <button
              type="button"
              onClick={handleScrollTop}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
              <span>Back to top</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
