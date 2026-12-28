import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Info,
  Ruler,
  ShieldAlert,
  XCircle
} from 'lucide-react';
import {
  evaluateCountryRequirements,
  type CountryPageConfig
} from '../utils/countryPages';
import type { ExportFormatType, UsPhotoPresetConfig } from '../utils/usPhotoPresets';
import { UK_PHOTO_PRESETS, type UkPhotoPresetConfig } from '../utils/ukPhotoPresets';
import {
  SAUDI_PHOTO_PRESETS,
  evaluateNusukTargetReachability,
  type NusukVariant,
  type SaudiPhotoPresetConfig,
  type SaudiUiLang
} from '../utils/saudiPhotoPresets';
import { SAUDI_AR_CONTENT } from '../utils/saudiArabicContent';
import { PAKISTAN_PHOTO_PRESETS, type PakistanPhotoPresetConfig } from '../utils/pakistanPhotoPresets';
import { INDIA_PHOTO_PRESETS, type IndiaPhotoPresetConfig } from '../utils/indiaPhotoPresets';
import type { PresetSizeId } from '../types';

interface CountryPassFailCardProps {
  config: CountryPageConfig;
  widthPx: number;
  heightPx: number;
  fileSizeBytes: number | null;
  dpi?: number;
  hasPhoto?: boolean;
  usPreset?: UsPhotoPresetConfig | null;
  ukPreset?: UkPhotoPresetConfig | null;
  saudiPreset?: SaudiPhotoPresetConfig | null;
  pakistanPreset?: PakistanPhotoPresetConfig | null;
  indiaPreset?: IndiaPhotoPresetConfig | null;
  nusukVariant?: NusukVariant;
  saudiLang?: SaudiUiLang;
  exportFormat?: ExportFormatType;
  cropZoom?: number;
  selectedPresetId?: PresetSizeId;
}

export const CountryPassFailCard: React.FC<CountryPassFailCardProps> = ({
  config,
  widthPx,
  heightPx,
  fileSizeBytes,
  dpi = 300,
  hasPhoto = false,
  usPreset = null,
  ukPreset = null,
  saudiPreset = null,
  pakistanPreset = null,
  indiaPreset = null,
  nusukVariant = 'standard',
  saudiLang = 'en',
  exportFormat = 'jpg',
  cropZoom = 1,
  selectedPresetId
}) => {
  const { checks, allPass } = evaluateCountryRequirements(
    config,
    widthPx,
    heightPx,
    fileSizeBytes,
    dpi,
    hasPhoto,
    usPreset,
    exportFormat,
    ukPreset,
    { cropZoom, selectedPresetId },
    saudiPreset,
    pakistanPreset,
    indiaPreset
  );

  const isAr = config.id === 'saudi-photo' && saudiLang === 'ar';
  const nusukReachability =
    saudiPreset?.id === 'nusuk_hajj_umrah'
      ? evaluateNusukTargetReachability(fileSizeBytes, nusukVariant)
      : { warning: null, warningAr: null, status: 'idle' as const };

  const activePresetLabel =
    usPreset?.shortLabel ??
    ukPreset?.shortLabel ??
    (saudiPreset ? (isAr ? saudiPreset.shortLabelAr : saudiPreset.shortLabel) : null) ??
    pakistanPreset?.shortLabel ??
    indiaPreset?.shortLabel ??
    config.navLabel;

  return (
    <div
      data-testid="country-pass-fail-card"
      className={`rounded-xl border p-3 space-y-2 ${
        allPass
          ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/30'
          : 'border-amber-200 dark:border-amber-900/70 bg-amber-50/60 dark:bg-amber-950/30'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          {activePresetLabel} Check
        </span>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
            allPass
              ? 'bg-emerald-600 text-white'
              : 'bg-amber-600 text-white'
          }`}
        >
          {allPass ? 'All Checks Pass' : 'Needs Review'}
        </span>
      </div>

      <div className="space-y-1.5">
        {checks.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
              {c.pass ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
              )}
              {c.label}
            </span>
            <span
              className={`font-mono text-[10px] text-right ${
                c.pass
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-red-700 dark:text-red-300 font-semibold'
              }`}
            >
              {c.detail}
            </span>
          </div>
        ))}
      </div>

      {config.id === 'us-visa' && (
        <p className="text-[10px] text-slate-600 dark:text-slate-300 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
          Head guide on canvas: keep chin-to-top-of-hair between 50% and 69% of square height.
        </p>
      )}
      {config.id === 'uk-visa' && ukPreset && (
        <p className="text-[10px] text-slate-600 dark:text-slate-300 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
          {ukPreset.headSizeRule}
        </p>
      )}
      {nusukReachability.status === 'warn' && (
        <div
          data-testid="nusuk-reachability-warning"
          role="alert"
          className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-100/80 dark:bg-amber-950/60 px-2.5 py-2 flex items-start gap-1.5 text-[10px] text-amber-950 dark:text-amber-200"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>{isAr ? nusukReachability.warningAr : nusukReachability.warning}</span>
        </div>
      )}
      {config.id.startsWith('saudi') && saudiPreset && (
        <p className="text-[10px] text-slate-600 dark:text-slate-300 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
          {isAr ? saudiPreset.hijabRuleAr : saudiPreset.hijabRule}
        </p>
      )}
    </div>
  );
};

interface CountryRejectionBannerProps {
  warning: string;
}

export const CountryRejectionBanner: React.FC<CountryRejectionBannerProps> = ({ warning }) => (
  <div
    role="alert"
    className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 p-3 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200"
  >
    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
    <span className="leading-snug font-medium">{warning}</span>
  </div>
);

interface CountryGuideSectionProps {
  config: CountryPageConfig;
  activeUsPreset?: UsPhotoPresetConfig | null;
  activeUkPreset?: UkPhotoPresetConfig | null;
  activeSaudiPreset?: SaudiPhotoPresetConfig | null;
  activePakistanPreset?: PakistanPhotoPresetConfig | null;
  activeIndiaPreset?: IndiaPhotoPresetConfig | null;
  saudiLang?: SaudiUiLang;
}

export const CountryGuideSection: React.FC<CountryGuideSectionProps> = ({
  config,
  activeUsPreset = null,
  activeUkPreset = null,
  activeSaudiPreset = null,
  activePakistanPreset = null,
  activeIndiaPreset = null,
  saudiLang = 'en'
}) => {
  const isUsPage = config.id === 'us-visa';
  const isUkPage = config.id === 'uk-visa';
  const isSaudiHubPage = config.id === 'saudi-photo';
  const isSaudiAnyPage = config.id.startsWith('saudi');
  const isPakistanPage = config.id === 'pakistan-photo';
  const isIndiaPage = config.id === 'india-photo';
  const isSaudiAr = isSaudiHubPage && saudiLang === 'ar';
  const activePreset =
    activeUsPreset ?? activeUkPreset ?? activeSaudiPreset ?? activePakistanPreset ?? activeIndiaPreset ?? null;
  const fadeClass = isUsPage
    ? 'us-section-fade'
    : isUkPage
    ? 'uk-section-fade'
    : isSaudiHubPage
    ? 'saudi-section-fade'
    : isPakistanPage
    ? 'pak-section-fade'
    : isIndiaPage
    ? 'india-section-fade'
    : '';
  const linksToRender =
    config.referenceLinks && config.referenceLinks.length > 0
      ? config.referenceLinks
      : [{ label: config.sourceLabel, url: config.sourceUrl }];

  const articlesToRender = isSaudiAr ? SAUDI_AR_CONTENT.helpArticles : config.helpArticles;
  const tipsToRender = isSaudiAr ? SAUDI_AR_CONTENT.photoTips : config.photoTips;
  const mistakesToRender = isSaudiAr ? SAUDI_AR_CONTENT.commonMistakes : config.commonMistakes;
  const faqsToRender = isSaudiAr ? SAUDI_AR_CONTENT.faqs : config.faqs;

  const digitalSizeText = activePreset
    ? activePreset.minWidthPx === activePreset.maxWidthPx
      ? `${activePreset.minWidthPx} × ${activePreset.minHeightPx} px`
      : activePreset.maxWidthPx >= 5000
      ? `Min ${activePreset.minWidthPx} × ${activePreset.minHeightPx} px`
      : `${activePreset.minWidthPx}–${activePreset.maxWidthPx} px`
    : `${config.expectedWidthPx} × ${config.expectedHeightPx} px`;

  const fileSizeText = activePreset
    ? activePreset.minKb !== undefined && activePreset.maxKb !== undefined
      ? `${activePreset.minKb} KB – ${activePreset.maxKb >= 1024 ? `${(activePreset.maxKb / 1024).toFixed(0)} MB` : `${activePreset.maxKb} KB`}`
      : activePreset.maxKb !== undefined
      ? `Max ${activePreset.maxKb >= 1024 ? `${(activePreset.maxKb / 1024).toFixed(0)} MB` : `${activePreset.maxKb} KB`}`
      : isSaudiAr
      ? 'كيلوبايت مخصص وHD'
      : 'Custom KB & HD'
    : config.minKb !== undefined && config.maxKb !== undefined
    ? `${config.minKb}–${config.maxKb} KB`
    : config.maxKb !== undefined
    ? `Max ${config.maxKb} KB`
    : 'Editable KB';

  return (
    <div dir={isSaudiAr ? 'rtl' : 'ltr'} className="max-w-[1180px] mx-auto px-4 sm:px-6 pb-14 space-y-10">
      {/* Quick spec strip */}
      <section className={`grid grid-cols-2 md:grid-cols-4 gap-3 ${fadeClass}`}>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isSaudiAr ? (activePreset ? 'الإعداد النشط' : 'مقاس الطباعة') : activePreset ? 'Active Preset' : 'Print Size'}
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
            {activeSaudiPreset
              ? isSaudiAr
                ? activeSaudiPreset.labelAr
                : activeSaudiPreset.label
              : activePreset
              ? activePreset.label
              : config.physicalSizeLabel}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isSaudiAr ? 'المقاس بالبكسل' : 'Digital Size'}
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">{digitalSizeText}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isSaudiAr ? 'حجم الملف' : 'File Size'}
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">{fileSizeText}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isSaudiAr ? (activePreset ? 'الصيغ المتاحة' : 'الخلفية') : activePreset ? 'Formats' : 'Background'}
          </p>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
            {activePreset
              ? activePreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')
              : config.bgRecommendation}
          </p>
        </div>
      </section>

      {/* Size guide table */}
      <section className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden ${fadeClass}`}>
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ruler className={`w-4 h-4 ${isUsPage ? 'text-teal-600 dark:text-teal-400' : isSaudiAnyPage ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`} />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {isSaudiAr
                ? `دليل مقاسات السعودية (${config.expectedDpi} DPI)`
                : `${config.navLabel} Size Guide (${config.expectedDpi} DPI)`}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
            <Calendar className="w-3.5 h-3.5" />
            {isSaudiAr ? `آخر مراجعة: ${config.lastChecked}` : `Last checked: ${config.lastChecked}`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-semibold">Measurement</th>
                <th className="px-5 py-3 font-semibold">Spec</th>
                <th className="px-5 py-3 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {config.sizeGuideRows.map((row) => (
                <tr key={row.item}>
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{row.item}</td>
                  <td className="px-5 py-3 font-mono text-xs text-blue-700 dark:text-blue-400 whitespace-nowrap">{row.value}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-preset Source Links & Last Checked Dates on /uk-photo & /saudi-photo */}
      {isUkPage && (
        <section className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${fadeClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              All 7 UK Presets — Source Links &amp; Last Checked Dates
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Independent reference checklist
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {UK_PHOTO_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{preset.label}</span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      Checked {preset.lastChecked}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                    {preset.description}
                  </p>
                </div>
                <a
                  href={preset.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  <span className="truncate">{preset.sourceLabel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {isSaudiHubPage && (
        <section className={`rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-5 space-y-4 ${fadeClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {isSaudiAr
                ? 'جميع الإعدادات السعودية الستة — الروابط المرجعية وتواريخ المراجعة'
                : 'All 6 Saudi Presets — Source Links & Last Checked Dates'}
            </h2>
            <span className="text-xs font-mono text-emerald-700 dark:text-amber-300">
              {isSaudiAr ? 'قائمة مراجعة مستقلة' : 'Independent reference checklist'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SAUDI_PHOTO_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {isSaudiAr ? preset.labelAr : preset.label}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {isSaudiAr ? `مراجعة ${preset.lastChecked}` : `Checked ${preset.lastChecked}`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                    {isSaudiAr ? preset.descriptionAr : preset.description}
                  </p>
                </div>
                <a
                  href={preset.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-amber-300 hover:underline"
                >
                  <span className="truncate">{preset.sourceLabel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {isPakistanPage && (
        <section
          data-testid="pakistan-presets-reference-grid"
          className={`rounded-2xl border border-sky-200/80 dark:border-sky-900/60 bg-white dark:bg-slate-900 p-5 space-y-4 ${fadeClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              All 8 Pakistan Presets — Source Links &amp; Last Checked Dates
            </h2>
            <span className="text-xs font-mono text-sky-700 dark:text-sky-300">
              Independent reference checklist
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PAKISTAN_PHOTO_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {preset.label}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {preset.lastChecked}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                    {preset.description}
                  </p>
                </div>
                <a
                  href={preset.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 dark:text-sky-300 hover:underline"
                >
                  <span className="truncate">{preset.sourceLabel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {isIndiaPage && (
        <section
          data-testid="india-presets-reference-grid"
          className={`rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-5 space-y-4 ${fadeClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              All 5 India Presets — Source Links &amp; Last Checked Dates
            </h2>
            <span className="text-xs font-mono text-indigo-700 dark:text-amber-300">
              Independent reference checklist
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {INDIA_PHOTO_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {preset.label}
                    </span>
                  </div>
                  <span className="inline-block text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    Checked {preset.lastChecked}
                  </span>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                    {preset.description}
                  </p>
                </div>
                <a
                  href={preset.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 dark:text-amber-300 hover:underline"
                >
                  <span className="truncate">{preset.sourceLabel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Short Help Articles (3 on /us-photo, 4 on /uk-photo, /saudi-photo, /pakistan-photo & /india-photo) */}
      {articlesToRender && articlesToRender.length > 0 && (
        <section className={`space-y-4 ${fadeClass}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className={`w-5 h-5 ${isUsPage ? 'text-teal-600 dark:text-teal-400' : isSaudiAnyPage ? 'text-emerald-700 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400'}`} />
              {isSaudiAr ? 'أدلة سريعة خطوة بخطوة' : 'Step-by-Step Help Guides'}
            </h2>
          </div>
          <div
            className={`grid grid-cols-1 gap-5 ${
              articlesToRender.length >= 4 ? 'md:grid-cols-2' : 'md:grid-cols-3'
            }`}
          >
            {articlesToRender.map((article) => (
              <article
                key={article.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <span className={`inline-block text-[10px] font-mono uppercase tracking-wider font-semibold ${isUsPage ? 'text-teal-700 dark:text-teal-300' : isSaudiAnyPage ? 'text-emerald-700 dark:text-amber-300' : 'text-blue-700 dark:text-blue-400'}`}>
                    {article.readTime}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {article.summary}
                  </p>
                </div>
                <ul className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  {article.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${isUsPage ? 'bg-teal-500' : isSaudiAnyPage ? 'bg-emerald-600' : 'bg-blue-500'}`} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Photo tips + Common mistakes + Reference links */}
      <section
        className={`grid grid-cols-1 gap-5 ${fadeClass} ${
          mistakesToRender && mistakesToRender.length > 0
            ? 'lg:grid-cols-[1.15fr_1.15fr_0.9fr]'
            : 'md:grid-cols-[1.5fr_1fr]'
        }`}
      >
        <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {isSaudiAr ? 'نصائح التقاط الصورة' : 'Photo Capture Tips'}
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {tipsToRender.map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2 ${isSaudiAnyPage ? 'bg-emerald-700 dark:bg-amber-400' : 'bg-blue-600 dark:bg-blue-400'}`} />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        {mistakesToRender && mistakesToRender.length > 0 && (
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              {isSaudiAr ? 'أخطاء شائعة يُفضّل تجنبها' : 'Common Mistakes to Avoid'}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {mistakesToRender.map((mistake) => (
                <li key={mistake.title} className="space-y-0.5">
                  <p className="font-semibold text-slate-900 dark:text-white text-xs sm:text-sm">{mistake.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{mistake.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={`p-5 sm:p-6 rounded-2xl border space-y-3 flex flex-col justify-between ${
          isUsPage || isUkPage || isPakistanPage
            ? 'border-sky-200 dark:border-sky-900/70 bg-gradient-to-b from-slate-900 to-[#0f294d] text-white'
            : isIndiaPage
            ? 'border-amber-300/35 dark:border-indigo-900/70 bg-gradient-to-b from-[#0b142c] to-[#1b2f5c] text-white'
            : isSaudiAnyPage
            ? 'border-amber-300/40 dark:border-amber-700/40 bg-gradient-to-b from-[#062c1f] to-[#0c4a34] text-white'
            : 'border-blue-200 dark:border-blue-900/70 bg-blue-50/50 dark:bg-blue-950/30'
        }`}>
          <div className="space-y-2.5">
            <h2 className={`text-base font-bold flex items-center gap-2 ${isUsPage || isUkPage || isPakistanPage || isIndiaPage || isSaudiAnyPage ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
              <Info className={`w-4 h-4 ${isUsPage ? 'text-teal-300' : isUkPage || isPakistanPage ? 'text-sky-300' : isSaudiAnyPage || isIndiaPage ? 'text-amber-300' : 'text-blue-600 dark:text-blue-400'}`} />
              {isSaudiAr ? 'المصادر المرجعية وتاريخ المراجعة' : 'Reference Sources & Date'}
            </h2>
            <p className={`text-sm leading-relaxed ${isUsPage || isUkPage || isPakistanPage || isIndiaPage || isSaudiAnyPage ? 'text-slate-100' : 'text-slate-600 dark:text-slate-300'}`}>
              {isSaudiAr
                ? 'أداة متصفح مستقلة لمساعدتك على قص وضبط الصور والمستندات محلياً. يرجى مراجعة البوابات المعنية أدناه قبل رفع الطلب.'
                : 'This independent browser tool helps you frame, resize, check KB, and print your own photos. Rules can change, so confirm current guidance directly at the source links below before submitting.'}
            </p>
            <p className={`text-xs font-mono ${isUsPage ? 'text-teal-200' : isUkPage || isPakistanPage ? 'text-sky-200' : isSaudiAnyPage || isIndiaPage ? 'text-amber-200' : 'text-slate-500 dark:text-slate-400'}`}>
              {isSaudiAr ? `آخر مراجعة: ${config.lastChecked}` : `Last checked: ${config.lastChecked}`}
            </p>
          </div>
          <div className="space-y-2 pt-2">
            {linksToRender.map((item) => (
              <a
                key={item.url + item.label}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full inline-flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  isUsPage || isUkPage || isPakistanPage || isIndiaPage || isSaudiAnyPage
                    ? 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
                    : 'bg-white dark:bg-slate-900 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100/60 dark:hover:bg-blue-950/60'
                }`}
              >
                <span className="truncate">{item.label}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ (6 questions on /us-photo, /uk-photo & /saudi-photo, synced with FAQPage JSON-LD) */}
      <section className={`space-y-4 ${fadeClass}`}>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <HelpCircle className={`w-5 h-5 ${isUsPage ? 'text-teal-600 dark:text-teal-400' : isSaudiAnyPage ? 'text-emerald-700 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400'}`} />
          {isSaudiAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqsToRender.map((faq) => (
            <div
              key={faq.q}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{faq.q}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

