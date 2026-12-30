import React, { useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, Ruler } from 'lucide-react';

export type SizeRefCategory = 'all' | 'stamp' | 'passport' | 'visa';

export interface SizeReferenceEntry {
  id: string;
  name: string;
  category: Exclude<SizeRefCategory, 'all'>;
  categoryLabel: string;
  physicalSize: string;
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  commonUse: string;
}

export const SIZE_REFERENCE_CATEGORIES: { id: SizeRefCategory; label: string }[] = [
  { id: 'all', label: 'All Sizes' },
  { id: 'stamp', label: 'Stamp & Exam' },
  { id: 'passport', label: 'Passports' },
  { id: 'visa', label: 'Visas & IDs' }
];

export const SIZE_REFERENCE_ENTRIES: SizeReferenceEntry[] = [
  {
    id: 'stamp-20x25',
    name: 'Stamp Size',
    category: 'stamp',
    categoryLabel: 'Stamp & Exam',
    physicalSize: '20 × 25 mm',
    widthMm: 20,
    heightMm: 25,
    widthPx: 236,
    heightPx: 295,
    commonUse: 'Pakistan & India admission forms, registers & basic documents'
  },
  {
    id: 'small-stamp-25x30',
    name: 'Small Stamp',
    category: 'stamp',
    categoryLabel: 'Stamp & Exam',
    physicalSize: '25 × 30 mm',
    widthMm: 25,
    heightMm: 30,
    widthPx: 295,
    heightPx: 354,
    commonUse: 'School forms, hall tickets & institutional registers'
  },
  {
    id: 'exam-35x45',
    name: 'Exam Portal Portrait',
    category: 'stamp',
    categoryLabel: 'Stamp & Exam',
    physicalSize: '3.5 × 4.5 cm',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    commonUse: 'University admissions, HEC, PPSC, FPSC & national exam portals'
  },
  {
    id: 'passport-pk-uk-35x45',
    name: 'Pakistani / UK / EU Passport',
    category: 'passport',
    categoryLabel: 'Passports',
    physicalSize: '35 × 45 mm',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    commonUse: 'CNIC, Pakistani, UK, Australia & EU passport renewals'
  },
  {
    id: 'passport-us-2x2',
    name: 'US Passport',
    category: 'passport',
    categoryLabel: 'Passports',
    physicalSize: '2 × 2 inch',
    widthMm: 50.8,
    heightMm: 50.8,
    widthPx: 600,
    heightPx: 600,
    commonUse: 'US passport books, renewals & federal ID cards'
  },
  {
    id: 'passport-saudi-40x60',
    name: 'Saudi / Gulf Passport',
    category: 'passport',
    categoryLabel: 'Passports',
    physicalSize: '40 × 60 mm',
    widthMm: 40,
    heightMm: 60,
    widthPx: 472,
    heightPx: 709,
    commonUse: 'Saudi Arabia & tall Gulf passport applications'
  },
  {
    id: 'visa-us-2x2',
    name: 'US Visa / OCI Square',
    category: 'visa',
    categoryLabel: 'Visas & IDs',
    physicalSize: '2 × 2 inch',
    widthMm: 50.8,
    heightMm: 50.8,
    widthPx: 600,
    heightPx: 600,
    commonUse: 'US Visa (DS-160), India OCI & square visa portals'
  },
  {
    id: 'visa-schengen-35x45',
    name: 'Schengen / UK / Canada Visa',
    category: 'visa',
    categoryLabel: 'Visas & IDs',
    physicalSize: '35 × 45 mm',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    commonUse: 'Schengen, UK & study-permit visa photo uploads'
  },
  {
    id: 'id-card-25x35',
    name: 'ID / Student Card',
    category: 'visa',
    categoryLabel: 'Visas & IDs',
    physicalSize: '25 × 35 mm',
    widthMm: 25,
    heightMm: 35,
    widthPx: 295,
    heightPx: 413,
    commonUse: 'Student ID cards, office badges & transit railcards'
  }
];

function computeAspectPreviewBox(widthMm: number, heightMm: number): { width: number; height: number } {
  const maxW = 24;
  const maxH = 28;
  const ratio = widthMm / Math.max(1, heightMm);
  if (ratio >= maxW / maxH) {
    return { width: maxW, height: Math.max(12, Math.round(maxW / ratio)) };
  }
  return { width: Math.max(12, Math.round(maxH * ratio)), height: maxH };
}

function writeClipboardFallback(text: string): boolean {
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export const SizeReferenceTable: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<SizeRefCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const visibleEntries = useMemo(() => {
    if (activeCategory === 'all') return SIZE_REFERENCE_ENTRIES;
    return SIZE_REFERENCE_ENTRIES.filter((entry) => entry.category === activeCategory);
  }, [activeCategory]);

  const handleCopyDimensions = async (entry: SizeReferenceEntry) => {
    const value = `${entry.widthPx} × ${entry.heightPx} px`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        writeClipboardFallback(value);
      }
    } catch {
      writeClipboardFallback(value);
    }

    setCopiedId(entry.id);
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId((current) => (current === entry.id ? null : current));
    }, 1800);
  };

  return (
    <div
      id="sizes"
      className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-8 shadow-sm border border-slate-200/90 dark:border-slate-800 max-w-5xl mx-auto"
    >
      {/* Subtle decorative top gradient hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-blue-600 to-violet-600"
      />

      {/* Header + Status Pill + Filter Tabs */}
      <div className="flex flex-col gap-5 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Ruler className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
                Standard ID Photo Size Reference (300 DPI)
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Tap any pixel dimension badge to copy the exact resolution.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>300 DPI Print Verified</span>
          </span>
        </div>

        {/* Category Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="Filter photo sizes by category"
          className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 p-1 bg-slate-100/90 dark:bg-slate-800/80 rounded-xl border border-slate-200/70 dark:border-slate-700/70"
        >
          {SIZE_REFERENCE_CATEGORIES.map((tab) => {
            const count =
              tab.id === 'all'
                ? SIZE_REFERENCE_ENTRIES.length
                : SIZE_REFERENCE_ENTRIES.filter((entry) => entry.category === tab.id).length;
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(tab.id)}
                className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all duration-200 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-cyan-300 shadow-xs border border-slate-200/80 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums ${
                    isActive
                      ? 'text-blue-600 dark:text-cyan-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Table (sm+) */}
      <div className="hidden sm:block">
        <div className="grid grid-cols-[minmax(0,1.4fr)_116px_156px_minmax(0,1.4fr)] gap-3 px-4 pb-2.5 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
          <span>Preset</span>
          <span>Physical Size</span>
          <span>Pixels (300 DPI)</span>
          <span>Common Use</span>
        </div>

        <ul key={`desktop-${activeCategory}`} className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-1">
          {visibleEntries.map((entry, idx) => {
            const box = computeAspectPreviewBox(entry.widthMm, entry.heightMm);
            const isCopied = copiedId === entry.id;
            const pxText = `${entry.widthPx} × ${entry.heightPx} px`;

            return (
              <li
                key={entry.id}
                style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
                className="cz-ref-row group grid grid-cols-[minmax(0,1.4fr)_116px_156px_minmax(0,1.4fr)] gap-3 items-center px-4 py-3.5 rounded-xl border border-transparent hover:border-blue-200/80 dark:hover:border-blue-700/60 hover:bg-blue-50/45 dark:hover:bg-blue-950/25 hover:-translate-y-0.5 transition-all duration-200 ease-out"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <div
                      style={{ width: `${box.width}px`, height: `${box.height}px` }}
                      className="rounded-[2px] border-[1.5px] border-blue-500/80 dark:border-cyan-400/80 bg-gradient-to-br from-blue-100 to-violet-100 dark:from-blue-900/60 dark:to-violet-900/50 transition-transform duration-200 group-hover:scale-110"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {entry.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {entry.categoryLabel}
                    </p>
                  </div>
                </div>

                <span className="text-sm font-mono tabular-nums whitespace-nowrap text-slate-700 dark:text-slate-200">
                  {entry.physicalSize}
                </span>

                <div>
                  <button
                    type="button"
                    onClick={() => handleCopyDimensions(entry)}
                    aria-label={`Copy ${entry.name} pixel dimensions ${pxText}`}
                    title="Click to copy exact pixel dimensions"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-mono text-xs font-semibold tabular-nums whitespace-nowrap border transition-all duration-200 ease-out active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      isCopied
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                        : 'bg-blue-50/80 dark:bg-blue-950/45 border-blue-200/80 dark:border-blue-800/70 text-blue-700 dark:text-cyan-300 hover:bg-blue-100 dark:hover:bg-blue-900/55 hover:border-blue-300 dark:hover:border-blue-600'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <span>{pxText}</span>
                        <Copy className="w-3 h-3 opacity-60 group-hover:opacity-100 shrink-0 transition-opacity" />
                      </>
                    )}
                  </button>
                </div>

                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-snug">
                  {entry.commonUse}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Mobile Stacked Cards (< sm) — Zero overlap & zero horizontal overflow */}
      <ul key={`mobile-${activeCategory}`} className="sm:hidden space-y-2.5">
        {visibleEntries.map((entry, idx) => {
          const box = computeAspectPreviewBox(entry.widthMm, entry.heightMm);
          const isCopied = copiedId === entry.id;
          const pxText = `${entry.widthPx} × ${entry.heightPx} px`;

          return (
            <li
              key={entry.id}
              style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
              className="cz-ref-row rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/45 p-3.5 hover:border-blue-200 dark:hover:border-blue-700 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div
                    style={{ width: `${box.width}px`, height: `${box.height}px` }}
                    className="rounded-[2px] border-[1.5px] border-blue-500/80 dark:border-cyan-400/80 bg-gradient-to-br from-blue-100 to-violet-100 dark:from-blue-900/60 dark:to-violet-900/50"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {entry.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                    {entry.categoryLabel}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 pl-[42px] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono tabular-nums whitespace-nowrap text-slate-700 dark:text-slate-200 font-medium">
                  {entry.physicalSize}
                </span>

                <button
                  type="button"
                  onClick={() => handleCopyDimensions(entry)}
                  aria-label={`Copy ${entry.name} pixel dimensions ${pxText}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0 border transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isCopied
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-cyan-300'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 shrink-0" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <span>{pxText}</span>
                      <Copy className="w-3 h-3 opacity-65 shrink-0" />
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 pl-[42px] leading-relaxed">
                {entry.commonUse}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
