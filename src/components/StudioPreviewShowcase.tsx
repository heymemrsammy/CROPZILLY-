import React, { useState } from 'react';
import { Check, FileDown, Grid3X3, Layers, ScanLine } from 'lucide-react';

interface BackdropSwatch {
  id: string;
  label: string;
  hex: string;
  isChecker?: boolean;
  swatchClass: string;
}

const BACKDROP_SWATCHES: BackdropSwatch[] = [
  {
    id: 'transparent',
    label: 'Transparent Grid',
    hex: 'PNG Alpha',
    isChecker: true,
    swatchClass: 'bg-slate-200'
  },
  {
    id: 'white',
    label: 'Pure White',
    hex: '#FFFFFF',
    swatchClass: 'bg-white border border-slate-300 dark:border-slate-500'
  },
  {
    id: 'sky',
    label: 'Sky Blue',
    hex: '#E0F2FE',
    swatchClass: 'bg-[#E0F2FE] border border-sky-300'
  },
  {
    id: 'royal',
    label: 'Royal Blue',
    hex: '#1D4ED8',
    swatchClass: 'bg-[#1D4ED8] border border-blue-500'
  }
];

const IllustratedPortrait: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 180 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Subtle soft drop shadow behind silhouette */}
    <ellipse cx="90" cy="212" rx="68" ry="10" fill="#0f172a" fillOpacity="0.12" />
    {/* Shoulders / formal blazer */}
    <path
      d="M18 220C22 169 49 148 90 148C131 148 158 169 162 220H18Z"
      fill="#1e293b"
    />
    {/* Inner shirt collar */}
    <path d="M68 148L90 184L112 148L102 144H78L68 148Z" fill="#f8fafc" />
    <path d="M78 148L90 176L72 162L66 150L78 148Z" fill="#e2e8f0" />
    <path d="M102 148L90 176L108 162L114 150L102 148Z" fill="#e2e8f0" />
    {/* Neck */}
    <rect x="78" y="124" width="24" height="28" rx="10" fill="#e6b89c" />
    <path d="M78 128C84 134 96 134 102 128V138C96 143 84 143 78 138V128Z" fill="#d49e7e" fillOpacity="0.65" />
    {/* Hair back */}
    <path
      d="M49 92C46 58 63 32 90 32C117 32 134 58 131 92C131 102 129 110 124 116H56C51 110 49 102 49 92Z"
      fill="#1e1b2e"
    />
    {/* Ears */}
    <ellipse cx="55" cy="94" rx="7" ry="11" fill="#e0ae90" />
    <ellipse cx="125" cy="94" rx="7" ry="11" fill="#e0ae90" />
    {/* Face */}
    <path
      d="M57 86C57 62 71 48 90 48C109 48 123 62 123 86C123 111 109 131 90 131C71 131 57 111 57 86Z"
      fill="#f2cbb1"
    />
    {/* Cheek glow */}
    <ellipse cx="68" cy="103" rx="8" ry="4.5" fill="#ea9085" fillOpacity="0.22" />
    <ellipse cx="112" cy="103" rx="8" ry="4.5" fill="#ea9085" fillOpacity="0.22" />
    {/* Hair front sweep */}
    <path
      d="M55 82C56 54 74 41 94 42C114 43 127 59 125 83C121 71 112 61 98 58C82 55 68 62 55 82Z"
      fill="#262238"
    />
    {/* Eyebrows */}
    <path d="M68 81C72 78 78 78 82 81" stroke="#2c2538" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M98 81C102 78 108 78 112 81" stroke="#2c2538" strokeWidth="2.8" strokeLinecap="round" />
    {/* Eyes */}
    <circle cx="75" cy="90" r="3.4" fill="#1e1b2e" />
    <circle cx="105" cy="90" r="3.4" fill="#1e1b2e" />
    <circle cx="76.2" cy="88.8" r="1.1" fill="#ffffff" />
    <circle cx="106.2" cy="88.8" r="1.1" fill="#ffffff" />
    {/* Nose */}
    <path d="M90 92V104C90 105.5 92.2 106 94 105" stroke="#c98e6e" strokeWidth="2" strokeLinecap="round" />
    {/* Calm neutral studio smile */}
    <path d="M79 114C84 119 96 119 101 114" stroke="#b96d62" strokeWidth="2.6" strokeLinecap="round" />
    {/* Collar lapels */}
    <path d="M60 149L82 220H54L46 154L60 149Z" fill="#0f172a" fillOpacity="0.65" />
    <path d="M120 149L98 220H126L134 154L120 149Z" fill="#0f172a" fillOpacity="0.65" />
  </svg>
);

export const StudioPreviewShowcase: React.FC = () => {
  const [selectedBg, setSelectedBg] = useState<string>('sky');
  const [scanTick, setScanTick] = useState<number>(0);
  const [sheetCount, setSheetCount] = useState<8 | 24>(8);

  const activeSwatch = BACKDROP_SWATCHES.find((s) => s.id === selectedBg) ?? BACKDROP_SWATCHES[2];

  const handleSelectSwatch = (id: string) => {
    setSelectedBg(id);
    setScanTick((n) => n + 1);
  };

  const gridCols = sheetCount === 8 ? 'grid-cols-4' : 'grid-cols-6';
  const copies = Array.from({ length: sheetCount }, (_, i) => i);

  return (
    <div
      id="interactive-preview"
      className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-sm max-w-5xl mx-auto"
    >
      {/* Top gradient accent hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#00c6ff] via-[#3b3bff] via-55% to-[#ff3d9a]"
      />
      {/* Ambient background glow orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 w-64 h-64 rounded-full bg-cyan-400/10 dark:bg-cyan-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 w-64 h-64 rounded-full bg-violet-500/10 dark:bg-violet-500/12 blur-3xl"
      />

      {/* Section header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-7">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#00c6ff] via-[#3b3bff] to-[#8b2cf5] text-white flex items-center justify-center shadow-sm shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Interactive AI Studio Preview
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Tap a backdrop swatch or toggle print sheet layout to preview instant studio results.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-cyan-300 border border-blue-200/80 dark:border-blue-800/70">
          <ScanLine className="w-3.5 h-3.5 shrink-0" />
          <span>Live Demo</span>
        </span>
      </div>

      {/* 2-Column Interactive Grid */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Background Switcher Demo */}
        <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Background Switcher
            </span>
            <span className="text-xs font-mono font-semibold text-blue-600 dark:text-cyan-300">
              {activeSwatch.label} · {activeSwatch.hex}
            </span>
          </div>

          <div
            className={`relative mx-auto w-full max-w-[240px] aspect-[4/5] rounded-2xl overflow-hidden border border-slate-300/80 dark:border-slate-700 shadow-inner transition-colors duration-500 ease-out flex items-end justify-center ${
              activeSwatch.isChecker ? 'cz-checkerboard' : ''
            }`}
            style={activeSwatch.isChecker ? undefined : { backgroundColor: activeSwatch.hex }}
          >
            {/* Crop guide corner brackets */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-3 border border-dashed border-cyan-500/35 rounded-lg" />
            <div aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-cyan-400 rounded-tl-sm" />
            <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-cyan-400 rounded-tr-sm" />
            <div aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-cyan-400 rounded-bl-sm" />
            <div aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-cyan-400 rounded-br-sm" />

            <IllustratedPortrait className="relative z-10 w-[86%] h-[88%] drop-shadow-sm transition-transform duration-500" />

            {/* Animated AI scan-line sweep */}
            <div
              key={scanTick}
              aria-hidden="true"
              className="cz-scan-sweep pointer-events-none absolute inset-x-0 z-20 h-10 bg-gradient-to-b from-transparent via-cyan-400/35 to-transparent border-b-2 border-cyan-300/90"
            />

            <span className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900/75 text-white backdrop-blur-xs whitespace-nowrap">
              35 × 45 mm · 300 DPI
            </span>
          </div>

          {/* Swatch buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
            {BACKDROP_SWATCHES.map((swatch) => {
              const isSelected = swatch.id === selectedBg;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => handleSelectSwatch(swatch.id)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-all duration-200 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800 border-blue-500 dark:border-cyan-400 shadow-xs ring-2 ring-blue-500/20 dark:ring-cyan-400/20'
                      : 'bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md shrink-0 flex items-center justify-center ${
                      swatch.isChecker ? 'cz-checkerboard border border-slate-300 dark:border-slate-500' : swatch.swatchClass
                    }`}
                  >
                    {isSelected && (
                      <Check
                        className={`w-3 h-3 ${
                          swatch.id === 'royal' ? 'text-white' : 'text-slate-800'
                        }`}
                      />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {swatch.id === 'transparent' ? 'Grid' : swatch.label.split(' ')[0]}
                    </span>
                    <span className="block text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {swatch.id === 'transparent' ? 'Alpha' : swatch.hex}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Live Print-Sheet & 50 KB Compression Visualizer */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Print Sheet Visualizer */}
          <div className="flex-1 flex flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <Grid3X3 className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  A4 Print Sheet Generator
                </span>
              </div>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700 shrink-0">
                <button
                  type="button"
                  onClick={() => setSheetCount(8)}
                  aria-pressed={sheetCount === 8}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold tabular-nums transition-all cursor-pointer ${
                    sheetCount === 8
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-cyan-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  8-Copy
                </button>
                <button
                  type="button"
                  onClick={() => setSheetCount(24)}
                  aria-pressed={sheetCount === 24}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold tabular-nums transition-all cursor-pointer ${
                    sheetCount === 24
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-cyan-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  24-Copy
                </button>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-3.5 shadow-inner">
              <div key={sheetCount} className={`grid ${gridCols} gap-1.5 sm:gap-2`}>
                {copies.map((idx) => (
                  <div
                    key={idx}
                    style={{ animationDelay: `${Math.min(idx * 22, 320)}ms` }}
                    className={`cz-ref-row aspect-[4/5] rounded-[3px] border border-slate-300/80 dark:border-slate-600 overflow-hidden flex items-end justify-center transition-colors duration-500 ${
                      activeSwatch.isChecker ? 'cz-checkerboard' : ''
                    }`}
                  >
                    <div
                      className={`w-full h-full flex items-end justify-center ${
                        activeSwatch.isChecker ? 'cz-checkerboard' : ''
                      }`}
                      style={activeSwatch.isChecker ? undefined : { backgroundColor: activeSwatch.hex }}
                    >
                      <IllustratedPortrait className="w-[88%] h-[88%]" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>1 Photo → {sheetCount} Copies</span>
                <span className="font-semibold text-violet-600 dark:text-violet-300">A4 · 300 DPI PDF/JPG</span>
              </div>
            </div>
          </div>

          {/* 50 KB Portal Compression Visualizer */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                  Smart &lt; 50 KB Compression
                </span>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                −98% File Size
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-600 dark:text-slate-400">Original Phone Photo</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    2,420 KB
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    Portal-Ready Export
                  </span>
                  <span className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    42 KB (&lt; 50 KB)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="cz-compress-bar h-full w-[16%] rounded-full bg-gradient-to-r from-emerald-400 to-cyan-500" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
