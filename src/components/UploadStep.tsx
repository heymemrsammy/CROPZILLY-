import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  CheckCircle2,
  Clipboard,
  ExternalLink,
  Image as ImageIcon,
  Printer,
  Scissors,
  ShieldCheck,
  SlidersHorizontal,
  Upload
} from 'lucide-react';
import { loadImageWithExifFix } from '../utils/imageUtils';
import { ErrorBoundary } from './ErrorBoundary';
import { StudioStepBar } from './StudioStepBar';
import { TransformShowcase } from './TransformShowcase';
import type { CountryGuideLines } from '../utils/countryPages';

const LiveCameraCoach = React.lazy(() =>
  import('./LiveCameraCoach').then((m) => ({ default: m.LiveCameraCoach }))
);
import {
  US_PHOTO_PRESETS,
  type UsPhotoPresetConfig,
  type UsPhotoPresetId
} from '../utils/usPhotoPresets';
import {
  UK_PHOTO_PRESETS,
  type UkPhotoPresetConfig,
  type UkPhotoPresetId
} from '../utils/ukPhotoPresets';
import {
  SAUDI_HIJAB_PRESERVATION_NOTE,
  SAUDI_HIJAB_PRESERVATION_NOTE_AR,
  SAUDI_PHOTO_PRESETS,
  type EmbassySizeChoice,
  type NusukVariant,
  type SaudiPhotoPresetConfig,
  type SaudiPhotoPresetId,
  type SaudiUiLang
} from '../utils/saudiPhotoPresets';
import { SAUDI_AR_CONTENT } from '../utils/saudiArabicContent';
import {
  PAKISTAN_PHOTO_PRESETS,
  type PakistanPhotoPresetConfig,
  type PakistanPhotoPresetId
} from '../utils/pakistanPhotoPresets';
import {
  INDIA_PHOTO_PRESETS,
  type IndiaPhotoPresetConfig,
  type IndiaPhotoPresetId
} from '../utils/indiaPhotoPresets';

interface UploadStepProps {
  onImageLoaded: (imgEl: HTMLImageElement, originalFile: File | Blob) => void;
  onError: (error: { title: string; message: string; canRetry?: boolean }) => void;
  title?: string;
  subtitle?: string;
  isUsPhotoPage?: boolean;
  usPresetId?: UsPhotoPresetId;
  activeUsPreset?: UsPhotoPresetConfig | null;
  onSelectUsPreset?: (id: UsPhotoPresetId) => void;
  isUkPhotoPage?: boolean;
  ukPresetId?: UkPhotoPresetId;
  activeUkPreset?: UkPhotoPresetConfig | null;
  onSelectUkPreset?: (id: UkPhotoPresetId) => void;
  isSaudiPhotoPage?: boolean;
  saudiPresetId?: SaudiPhotoPresetId;
  activeSaudiPreset?: SaudiPhotoPresetConfig | null;
  onSelectSaudiPreset?: (id: SaudiPhotoPresetId) => void;
  isPakistanPhotoPage?: boolean;
  pakistanPresetId?: PakistanPhotoPresetId;
  activePakistanPreset?: PakistanPhotoPresetConfig | null;
  onSelectPakistanPreset?: (id: PakistanPhotoPresetId) => void;
  isIndiaPhotoPage?: boolean;
  indiaPresetId?: IndiaPhotoPresetId;
  activeIndiaPreset?: IndiaPhotoPresetConfig | null;
  onSelectIndiaPreset?: (id: IndiaPhotoPresetId) => void;
  nusukVariant?: NusukVariant;
  onNusukVariantChange?: (v: NusukVariant) => void;
  embassySize?: EmbassySizeChoice;
  onEmbassySizeChange?: (s: EmbassySizeChoice) => void;
  saudiLang?: SaudiUiLang;
  onSaudiLangChange?: (lang: SaudiUiLang) => void;
  onNavigatePath?: (path: string) => void;
  onOpenPrintStudio?: () => void;
  countryGuide?: CountryGuideLines | null;
}

export const UploadStep: React.FC<UploadStepProps> = ({
  onImageLoaded,
  onError,
  title,
  subtitle,
  isUsPhotoPage = false,
  usPresetId,
  activeUsPreset = null,
  onSelectUsPreset,
  isUkPhotoPage = false,
  ukPresetId,
  activeUkPreset = null,
  onSelectUkPreset,
  isSaudiPhotoPage = false,
  saudiPresetId,
  activeSaudiPreset = null,
  onSelectSaudiPreset,
  isPakistanPhotoPage = false,
  pakistanPresetId,
  activePakistanPreset = null,
  onSelectPakistanPreset,
  isIndiaPhotoPage = false,
  indiaPresetId,
  activeIndiaPreset = null,
  onSelectIndiaPreset,
  nusukVariant = 'standard',
  onNusukVariantChange,
  embassySize = '2x2_in',
  onEmbassySizeChange,
  saudiLang = 'en',
  onSaudiLangChange,
  onNavigatePath,
  onOpenPrintStudio,
  countryGuide = null
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.indexOf('image') !== -1) {
          const file = item.getAsFile();
          if (file) {
            await processFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  const processFile = async (file: File | Blob) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (
      file.type &&
      !validTypes.includes(file.type.toLowerCase()) &&
      !file.type.startsWith('image/')
    ) {
      onError({
        title: 'Unsupported File Format',
        message: 'Please upload a valid JPG, PNG, or WebP photo.'
      });
      return;
    }

    if (file.size > 30 * 1024 * 1024) {
      onError({
        title: 'File Too Large',
        message: 'The uploaded file exceeds 30 MB. Please choose a smaller photo.'
      });
      return;
    }

    try {
      const imgEl = await loadImageWithExifFix(file);
      if (imgEl.naturalWidth < 100 || imgEl.naturalHeight < 100) {
        onError({
          title: 'Low Resolution Photo',
          message: 'Please upload a sharper photo at least 100 × 100 pixels.'
        });
        return;
      }
      onImageLoaded(imgEl, file);
    } catch {
      onError({
        title: 'Failed to Load Image',
        message: 'Could not read the selected image file. Please try another photo.'
      });
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const startCamera = () => {
    setIsCameraActive(true);
  };

  const stopCamera = () => {
    setIsCameraActive(false);
  };

  const isSaudiAr = isSaudiPhotoPage && saudiLang === 'ar';
  const isBrandedCountryHero =
    isUsPhotoPage || isUkPhotoPage || isSaudiPhotoPage || isPakistanPhotoPage || isIndiaPhotoPage;
  const activeCountryPresetLabel = isUsPhotoPage
    ? activeUsPreset?.label
    : isUkPhotoPage
    ? activeUkPreset?.label
    : isSaudiPhotoPage
    ? (isSaudiAr ? activeSaudiPreset?.labelAr : activeSaudiPreset?.label)
    : isPakistanPhotoPage
    ? activePakistanPreset?.label
    : isIndiaPhotoPage
    ? activeIndiaPreset?.label
    : null;

  return (
    <div
      dir={isSaudiAr ? 'rtl' : 'ltr'}
      className={isBrandedCountryHero ? 'max-w-5xl mx-auto' : 'max-w-3xl mx-auto'}
    >
      {isUsPhotoPage ? (
        <div className="us-hero-surface us-section-fade rounded-2xl p-6 sm:p-8 border border-sky-400/20 text-white mb-6">
          <div className="text-center max-w-2xl mx-auto">
            <span className="inline-block text-[11px] font-mono uppercase tracking-widest text-teal-300 font-semibold mb-2">
              US Photo Studio • 2×2 in & Digital Formats
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {title ?? 'US Visa, Passport & ID Photo Maker'}
            </h1>
            <p className="text-sky-100/90 mt-2.5 text-sm sm:text-base">
              {subtitle}
            </p>
          </div>

          {/* 5 US Presets Selector */}
          {onSelectUsPreset && (
            <div className="mt-5 grid grid-cols-2 lg:grid-cols-5 gap-2">
              {US_PHOTO_PRESETS.map((preset, idx) => {
                const active = usPresetId === preset.id;
                const spanLastOnMobile = idx === US_PHOTO_PRESETS.length - 1 ? 'col-span-2 lg:col-span-1' : '';
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`us-preset-${preset.id}`}
                    aria-pressed={active}
                    onClick={() => onSelectUsPreset(preset.id)}
                    className={`${spanLastOnMobile} p-2.5 sm:p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-sky-500/25 border-teal-300 ring-1 ring-teal-300/60 text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/15 text-sky-100'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">{preset.shortLabel}</div>
                    <div className="text-[10px] font-mono text-teal-200/90 mt-0.5 sm:mt-1 leading-snug">
                      {preset.badgeText}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeUsPreset && (
            <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-100">
              <span>
                <strong className="text-white">{activeUsPreset.label}:</strong> {activeUsPreset.description}
              </span>
              <span className="font-mono text-[11px] text-teal-200">
                {activeUsPreset.editingOffByDefault
                  ? 'Editing off by default • Allowed: ' + activeUsPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')
                  : 'Full editor ON • Allowed: ' + activeUsPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')}
              </span>
            </div>
          )}
        </div>
      ) : isUkPhotoPage ? (
        <div className="uk-hero-surface uk-section-fade rounded-2xl p-5 sm:p-8 border border-blue-300/25 text-white mb-6">
          <div className="text-center max-w-2xl mx-auto">
            <span className="inline-block text-[11px] font-mono uppercase tracking-widest text-sky-300 font-semibold mb-2">
              UK Photo Studio • 35×45 mm &amp; Digital Sizes
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {title ?? 'UK Passport, Visa, Railcard & ID Photo Studio'}
            </h1>
            <p className="text-blue-100/90 mt-2.5 text-sm sm:text-base">
              {subtitle}
            </p>
          </div>

          {/* 7 UK Presets Selector */}
          {onSelectUkPreset && (
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {UK_PHOTO_PRESETS.map((preset, idx) => {
                const active = ukPresetId === preset.id;
                const spanOnSmall = idx === UK_PHOTO_PRESETS.length - 1 ? 'col-span-2 sm:col-span-2 lg:col-span-1' : '';
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`uk-preset-${preset.id}`}
                    aria-pressed={active}
                    onClick={() => onSelectUkPreset(preset.id)}
                    className={`${spanOnSmall} p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-sky-500/30 border-sky-300 ring-1 ring-sky-200/70 text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/15 text-blue-100'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">{preset.shortLabel}</div>
                    <div className="text-[10px] font-mono text-sky-200/90 mt-0.5 leading-snug">
                      {preset.badgeText}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeUkPreset && (
            <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-blue-100">
              <div className="space-y-0.5">
                <p>
                  <strong className="text-white">{activeUkPreset.label}:</strong> {activeUkPreset.description}
                </p>
                <p className="font-mono text-[11px] text-sky-200">
                  {activeUkPreset.editingOffByDefault
                    ? 'Editing off by default • Allowed: ' + activeUkPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')
                    : 'Full editor ON • Allowed: ' + activeUkPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')}
                  {' • '}Last checked: {activeUkPreset.lastChecked}
                </p>
              </div>
              <a
                href={activeUkPreset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-lg px-2.5 py-1.5 shrink-0 transition-colors"
              >
                <span>{activeUkPreset.sourceLabel}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          )}
        </div>
      ) : isPakistanPhotoPage ? (
        <div className="pak-hero-surface pak-section-fade rounded-2xl p-5 sm:p-8 border border-sky-400/30 text-white mb-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="inline-block text-[11px] font-mono uppercase tracking-widest text-sky-300 font-semibold">
              Pakistan Job, Exam & Passport Photo Studio • 100% On-Device
            </span>
          </div>

          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {title ?? 'Pakistan Job, Exam, Passport & ID Photo Studio'}
            </h1>
            <p className="text-sky-100/90 mt-2.5 text-sm sm:text-base leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* 8 Pakistan Presets */}
          {onSelectPakistanPreset && (
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PAKISTAN_PHOTO_PRESETS.map((preset) => {
                const active = pakistanPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`pak-preset-${preset.id}`}
                    aria-pressed={active}
                    onClick={() => onSelectPakistanPreset(preset.id)}
                    className={`p-3 rounded-xl border text-start transition-colors ${
                      active
                        ? 'bg-sky-500/30 border-sky-300 ring-1 ring-sky-300/70 text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/15 text-sky-50'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">{preset.shortLabel}</div>
                    <div className="text-[10px] font-mono text-sky-200/95 mt-0.5 leading-snug">
                      {preset.badgeText}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activePakistanPreset && (
            <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-sky-50">
              <div className="space-y-0.5">
                <p>
                  <strong className="text-white">{activePakistanPreset.label}:</strong> {activePakistanPreset.description}
                </p>
                <p className="font-mono text-[11px] text-sky-200">
                  {activePakistanPreset.editingOffByDefault
                    ? 'Editing off by default (Rejection warning active) • Allowed: ' + activePakistanPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')
                    : 'Full editor ON • Allowed: ' + activePakistanPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')}
                  {' • '}Last checked: {activePakistanPreset.lastChecked}
                </p>
              </div>
              <a
                href={activePakistanPreset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-white/10 hover:bg-white/15 border border-sky-300/35 rounded-lg px-2.5 py-1.5 shrink-0 transition-colors"
              >
                <span>{activePakistanPreset.sourceLabel}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          )}
        </div>
      ) : isIndiaPhotoPage ? (
        <div className="india-hero-surface india-section-fade rounded-2xl p-5 sm:p-8 border border-amber-300/25 text-white mb-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="inline-block text-[11px] font-mono uppercase tracking-widest text-amber-300 font-semibold">
              India Exam &amp; Passport Seva Studio • Local Browser Tools
            </span>
          </div>

          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {title ?? 'India Exam & Passport Seva Photo Studio'}
            </h1>
            <p className="text-indigo-100/90 mt-2.5 text-sm sm:text-base leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* 5 India Presets */}
          {onSelectIndiaPreset && (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {INDIA_PHOTO_PRESETS.map((preset) => {
                const active = indiaPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`india-preset-${preset.id}`}
                    aria-pressed={active}
                    onClick={() => onSelectIndiaPreset(preset.id)}
                    className={`p-3 rounded-xl border text-start transition-colors ${
                      active
                        ? 'bg-indigo-500/35 border-amber-300 ring-1 ring-amber-300/70 text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/15 text-indigo-50'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">{preset.shortLabel}</div>
                    <div className="text-[10px] font-mono text-amber-200/95 mt-0.5 leading-snug">
                      {preset.badgeText}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeIndiaPreset && (
            <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-indigo-50">
              <div className="space-y-0.5">
                <p>
                  <strong className="text-white">{activeIndiaPreset.label}:</strong> {activeIndiaPreset.description}
                </p>
                <p className="font-mono text-[11px] text-amber-200">
                  {activeIndiaPreset.editingOffByDefault
                    ? 'Editing off by default (Rejection warning active)'
                    : activeIndiaPreset.signatureOnly
                    ? 'Signature only (photo is captured live in SSC portal)'
                    : 'Full editor ON'}
                  {' • Allowed: '}
                  {activeIndiaPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')}
                  {' • Last checked: '}
                  {activeIndiaPreset.lastChecked}
                </p>
              </div>
              <a
                href={activeIndiaPreset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-white/10 hover:bg-white/15 border border-amber-300/35 rounded-lg px-2.5 py-1.5 shrink-0 transition-colors"
              >
                <span>{activeIndiaPreset.sourceLabel}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          )}
        </div>
      ) : isSaudiPhotoPage ? (
        <div className="saudi-hero-surface saudi-section-fade rounded-2xl p-5 sm:p-8 border border-amber-300/25 text-white mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="inline-block text-[11px] font-mono uppercase tracking-widest text-amber-300 font-semibold">
              {isSaudiAr ? SAUDI_AR_CONTENT.eyebrow : 'Saudi Photo & Document Hub • 100% On-Device'}
            </span>
            {onSaudiLangChange && (
              <div className="inline-flex items-center rounded-lg border border-amber-300/35 bg-white/10 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  data-testid="saudi-lang-toggle"
                  aria-label="Toggle Arabic or English"
                  onClick={() => onSaudiLangChange(saudiLang === 'en' ? 'ar' : 'en')}
                  className="px-2.5 py-1 rounded-md text-white hover:bg-white/15 transition-colors inline-flex items-center gap-1.5"
                >
                  <span className={saudiLang === 'en' ? 'text-amber-300 underline' : 'text-emerald-100/80'}>EN</span>
                  <span className="text-white/40">|</span>
                  <span className={saudiLang === 'ar' ? 'text-amber-300 underline' : 'text-emerald-100/80'}>العربية</span>
                </button>
              </div>
            )}
          </div>

          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {isSaudiAr ? SAUDI_AR_CONTENT.h1 : title ?? 'Saudi Photo & Document Hub'}
            </h1>
            <p className="text-emerald-50/90 mt-2.5 text-sm sm:text-base leading-relaxed">
              {isSaudiAr ? SAUDI_AR_CONTENT.subtitle : subtitle}
            </p>
          </div>

          {/* Hub links to dedicated eVisa and Iqama pages */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-emerald-100/80 font-medium">
              {isSaudiAr ? SAUDI_AR_CONTENT.hubLinksLabel : 'Dedicated pages:'}
            </span>
            <a
              href="/saudi-evisa-photo"
              data-testid="hub-link-saudi-evisa"
              onClick={(e) => {
                if (onNavigatePath) {
                  e.preventDefault();
                  onNavigatePath('/saudi-evisa-photo');
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-amber-300/35 text-amber-200 font-semibold transition-colors"
            >
              {isSaudiAr ? SAUDI_AR_CONTENT.linkEvisaLabel : 'Saudi eVisa Photo (200×200)'}
            </a>
            <a
              href="/saudi-iqama-photo"
              data-testid="hub-link-saudi-iqama"
              onClick={(e) => {
                if (onNavigatePath) {
                  e.preventDefault();
                  onNavigatePath('/saudi-iqama-photo');
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-amber-300/35 text-amber-200 font-semibold transition-colors"
            >
              {isSaudiAr ? SAUDI_AR_CONTENT.linkIqamaLabel : 'Saudi Iqama Photo (40×60 mm)'}
            </a>
          </div>

          {/* 6 Saudi Presets Selector */}
          {onSelectSaudiPreset && (
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {SAUDI_PHOTO_PRESETS.map((preset) => {
                const active = saudiPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`saudi-preset-${preset.id}`}
                    aria-pressed={active}
                    onClick={() => onSelectSaudiPreset(preset.id)}
                    className={`p-2.5 rounded-xl border text-start transition-colors ${
                      active
                        ? 'bg-emerald-500/30 border-amber-300 ring-1 ring-amber-300/70 text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/15 text-emerald-50'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">
                      {isSaudiAr ? preset.shortLabelAr : preset.shortLabel}
                    </div>
                    <div className="text-[10px] font-mono text-amber-200/95 mt-0.5 leading-snug">
                      {isSaudiAr ? preset.badgeTextAr : preset.badgeText}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Sub-options for Nusuk and Embassy Visa Print */}
          {saudiPresetId === 'nusuk_hajj_umrah' && onNusukVariantChange && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/20 border border-amber-300/30 px-3 py-2 text-xs">
              <span className="font-semibold text-amber-200">
                {isSaudiAr ? 'إصدار مقاس نسك:' : 'Nusuk format option:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid="nusuk-variant-standard"
                  onClick={() => onNusukVariantChange('standard')}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                    nusukVariant === 'standard'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                  }`}
                >
                  {isSaudiAr ? 'القياسي 480×640 (200–300 ك.ب)' : 'Standard 480×640 (Aim 200–300 KB)'}
                </button>
                <button
                  type="button"
                  data-testid="nusuk-variant-legacy"
                  onClick={() => onNusukVariantChange('legacy_200')}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                    nusukVariant === 'legacy_200'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                  }`}
                >
                  {isSaudiAr ? 'القديم 200×200 (حد 18 ك.ب)' : 'Old 200×200 (Max 18 KB)'}
                </button>
              </div>
            </div>
          )}

          {saudiPresetId === 'embassy_visa_print' && onEmbassySizeChange && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/20 border border-amber-300/30 px-3 py-2 text-xs">
              <span className="font-semibold text-amber-200">
                {isSaudiAr ? 'مقاس طباعة السفارة:' : 'Embassy print size:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid="embassy-size-2x2"
                  onClick={() => onEmbassySizeChange('2x2_in')}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                    embassySize === '2x2_in'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                  }`}
                >
                  {isSaudiAr ? '2×2 بوصة (600×600 بكسل)' : '2×2 inch (600×600 px)'}
                </button>
                <button
                  type="button"
                  data-testid="embassy-size-4x6cm"
                  onClick={() => onEmbassySizeChange('4x6_cm')}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                    embassySize === '4x6_cm'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                  }`}
                >
                  {isSaudiAr ? '4×6 سم (472×709 بكسل)' : '4×6 cm (472×709 px)'}
                </button>
              </div>
            </div>
          )}

          {activeSaudiPreset && (
            <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-50">
              <div className="space-y-0.5">
                <p>
                  <strong className="text-white">
                    {isSaudiAr ? activeSaudiPreset.labelAr : activeSaudiPreset.label}:
                  </strong>{' '}
                  {isSaudiAr ? activeSaudiPreset.descriptionAr : activeSaudiPreset.description}
                </p>
                <p className="font-mono text-[11px] text-amber-200">
                  {activeSaudiPreset.editingOffByDefault
                    ? isSaudiAr
                      ? 'التعديل متوقف افتراضياً • الصيغ: ' + activeSaudiPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')
                      : 'Editing off by default • Allowed: ' + activeSaudiPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')
                    : isSaudiAr
                    ? 'المحرر مفعّل • الصيغ: ' + activeSaudiPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')
                    : 'Editor ON • Allowed: ' + activeSaudiPreset.allowedFormats.map((f) => f.toUpperCase()).join(', ')}
                  {' • '}
                  {isSaudiAr ? `آخر مراجعة: ${activeSaudiPreset.lastChecked}` : `Last checked: ${activeSaudiPreset.lastChecked}`}
                </p>
                <p className="text-[11px] text-emerald-100/85">
                  {isSaudiAr ? SAUDI_HIJAB_PRESERVATION_NOTE_AR : SAUDI_HIJAB_PRESERVATION_NOTE}
                </p>
              </div>
              <a
                href={activeSaudiPreset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-white/10 hover:bg-white/15 border border-amber-300/35 rounded-lg px-2.5 py-1.5 shrink-0 transition-colors"
              >
                <span>{activeSaudiPreset.sourceLabel}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center mb-6 sm:mb-7">
          {title ? (
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h1>
          ) : (
            <div className="flex flex-col items-center gap-3 sm:gap-3.5 relative">
              <span className="cz-badge-float inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold tracking-tight bg-gradient-to-r from-cyan-50 via-blue-50 to-violet-50 dark:from-cyan-950/60 dark:via-blue-950/70 dark:to-violet-950/70 text-blue-700 dark:text-cyan-200 border border-blue-200/80 dark:border-cyan-500/35 shadow-sm">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="cz-dot-pulse absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-r from-cyan-400 to-indigo-500" />
                </span>
                <span>Instant AI ID &amp; Stamp Photo Studio</span>
              </span>

              <div className="relative inline-flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="cz-hero-halo absolute -inset-x-10 -inset-y-4 rounded-full blur-3xl opacity-45 dark:opacity-55 pointer-events-none"
                />
                <h1 className="relative text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.03] cz-hero-shimmer bg-clip-text text-transparent text-balance select-none">
                  Cropzilly
                </h1>
              </div>

              <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed text-balance px-2">
                Change photo backgrounds, crop exact 300 DPI stamp &amp; passport sizes, and generate print-ready sheets in seconds.
              </p>

              <div
                aria-label="Key capabilities"
                className="flex flex-wrap items-center justify-center gap-2 pt-0.5 px-1"
              >
                <span
                  style={{ animationDelay: '80ms' }}
                  className="cz-cap-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 border border-cyan-200/80 dark:border-cyan-500/35 shadow-[0_0_16px_-6px_rgba(0,198,255,0.45)]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 shrink-0" aria-hidden="true" />
                  100% Browser-Private AI
                </span>
                <span
                  style={{ animationDelay: '180ms' }}
                  className="cz-cap-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 border border-indigo-200/80 dark:border-indigo-500/35 shadow-[0_0_16px_-6px_rgba(59,59,255,0.45)]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" aria-hidden="true" />
                  Hair-Strand Edge Precision
                </span>
                <span
                  style={{ animationDelay: '280ms' }}
                  className="cz-cap-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 border border-fuchsia-200/80 dark:border-fuchsia-500/35 shadow-[0_0_16px_-6px_rgba(255,61,154,0.4)]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500 shrink-0" aria-hidden="true" />
                  Auto &lt; 50 KB Portal Compression
                </span>
              </div>
            </div>
          )}
          <div className="mt-4">
            <StudioStepBar
              variant="hero"
              hasPhoto={false}
              activeStep="upload"
              onStepChange={() => fileInputRef.current?.click()}
              onUploadClick={() => fileInputRef.current?.click()}
            />
          </div>
        </div>
      )}

      {isCameraActive ? (
        <ErrorBoundary
          variant="feature"
          featureName="Live Camera Coach"
          onClose={stopCamera}
        >
          <React.Suspense
            fallback={
              <div className="bg-slate-900 rounded-2xl border border-slate-700 p-10 text-center text-xs text-slate-300">
                Loading camera coach…
              </div>
            }
          >
            <LiveCameraCoach
              onCapture={async (blob) => {
                stopCamera();
                await processFile(blob);
              }}
              onCancel={stopCamera}
              onUploadFallback={() => {
                stopCamera();
                fileInputRef.current?.click();
              }}
              guide={countryGuide}
            />
          </React.Suspense>
        </ErrorBoundary>
      ) : (
        <div
          data-testid="upload-dropzone"
          data-dragging={isDragging ? 'true' : 'false'}
          onDragEnter={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!isDragging) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={
            isBrandedCountryHero
              ? `border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all bg-white dark:bg-slate-900 ${
                  isUsPhotoPage
                    ? 'us-upload-glow us-section-fade'
                    : isUkPhotoPage
                    ? 'uk-upload-glow uk-section-fade'
                    : isSaudiPhotoPage
                    ? 'saudi-upload-glow saudi-section-fade'
                    : isPakistanPhotoPage
                    ? 'pak-upload-glow pak-section-fade'
                    : 'india-upload-glow india-section-fade'
                } ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/30'
                    : isUsPhotoPage
                    ? 'border-sky-300 dark:border-sky-800 hover:border-teal-500 hover:bg-slate-50/60 dark:hover:bg-slate-800/60'
                    : isUkPhotoPage
                    ? 'border-blue-300 dark:border-blue-800 hover:border-sky-500 hover:bg-slate-50/60 dark:hover:bg-slate-800/60'
                    : isSaudiPhotoPage
                    ? 'border-emerald-300 dark:border-emerald-800 hover:border-amber-500 hover:bg-emerald-50/30 dark:hover:bg-slate-800/60'
                    : isPakistanPhotoPage
                    ? 'border-sky-300 dark:border-sky-800 hover:border-sky-500 hover:bg-sky-50/30 dark:hover:bg-slate-800/60'
                    : 'border-indigo-300 dark:border-indigo-800 hover:border-amber-500 hover:bg-indigo-50/30 dark:hover:bg-slate-800/60'
                }`
              : 'cz-upload-box-wrap cursor-pointer'
          }
        >
          <div
            className={
              isBrandedCountryHero
                ? ''
                : `cz-upload-box-inner p-6 sm:p-12 text-center transition-colors ${
                    isDragging
                      ? 'bg-blue-50/95 dark:bg-slate-800/95'
                      : 'bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-900/95'
                  }`
            }
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
                e.target.value = '';
              }}
              accept="image/jpeg,image/png,image/webp,image/jpg"
              className="hidden"
            />

            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 ${
                isUsPhotoPage
                  ? 'bg-[#0f294d] text-teal-300 border border-teal-400/30'
                  : isUkPhotoPage
                  ? 'bg-[#0f2752] text-sky-300 border border-sky-400/30'
                  : isSaudiPhotoPage
                  ? 'bg-[#062c1f] text-amber-300 border border-amber-400/35'
                  : isPakistanPhotoPage
                  ? 'bg-slate-900 text-sky-300 border border-sky-400/35'
                  : isIndiaPhotoPage
                  ? 'bg-[#111e3d] text-amber-300 border border-amber-400/35'
                  : 'cz-upload-icon-float bg-gradient-to-br from-blue-50 to-violet-50 dark:from-blue-950/80 dark:to-violet-950/80 border border-blue-200/70 dark:border-violet-500/30 text-blue-600 dark:text-blue-400 shadow-sm'
              }`}
            >
              <Upload className="w-7 h-7" />
            </div>

            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {activeCountryPresetLabel
                ? isSaudiAr
                  ? `${SAUDI_AR_CONTENT.uploadHeadingPrefix} ${activeCountryPresetLabel}`
                  : `Drop your portrait for ${activeCountryPresetLabel}`
                : 'Drop your portrait photo here'}
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
              {isSaudiAr
                ? SAUDI_AR_CONTENT.uploadSub
                : 'JPG, PNG, or WebP • Full resolution • Auto EXIF orientation fix'}
            </p>

            <div
              className={
                isBrandedCountryHero
                  ? 'flex flex-wrap items-center justify-center gap-3 mt-7'
                  : 'flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mt-7 w-full max-w-xs sm:max-w-none mx-auto'
              }
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className={
                  isBrandedCountryHero
                    ? `px-5 py-2.5 font-semibold rounded-xl transition-colors flex items-center gap-2 text-sm text-white ${
                        isUsPhotoPage
                          ? 'us-cta-animated bg-[#0f294d] hover:bg-[#163a6b] border border-teal-400/40'
                          : isUkPhotoPage
                          ? 'uk-cta-animated bg-[#0f2752] hover:bg-[#173a78] border border-sky-300/45'
                          : isSaudiPhotoPage
                          ? 'saudi-cta-animated bg-[#083827] hover:bg-[#0e4d37] border border-amber-300/45'
                          : isPakistanPhotoPage
                          ? 'pak-cta-animated bg-slate-900 hover:bg-slate-800 border border-sky-400/45'
                          : 'india-cta-animated bg-[#111e3d] hover:bg-[#1a2e5c] border border-amber-300/45'
                      }`
                    : 'cz-browse-btn min-h-[48px] px-6 py-3 font-bold rounded-xl flex items-center justify-center gap-2.5 text-sm sm:text-[15px] text-white'
                }
              >
                <ImageIcon className={isBrandedCountryHero ? 'w-4 h-4' : 'w-4.5 h-4.5 cz-browse-icon shrink-0'} />
                <span className="relative z-10">{isSaudiAr ? SAUDI_AR_CONTENT.browseBtn : 'Browse Photo'}</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  startCamera();
                }}
                className={
                  isBrandedCountryHero
                    ? 'px-5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold rounded-xl transition-colors flex items-center gap-2 text-sm'
                    : 'cz-camera-btn min-h-[48px] px-5 py-3 font-semibold rounded-xl flex items-center justify-center gap-2 text-sm text-slate-800 dark:text-slate-100'
                }
              >
                <Camera className={`w-4 h-4 shrink-0 ${isSaudiPhotoPage ? 'text-emerald-700 dark:text-emerald-400' : isBrandedCountryHero ? 'text-blue-600 dark:text-blue-400' : 'text-indigo-600 dark:text-indigo-400'}`} />
                {isSaudiAr ? SAUDI_AR_CONTENT.cameraBtn : 'Use Camera'}
              </button>
              {isBrandedCountryHero && onOpenPrintStudio && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPrintStudio();
                  }}
                  className={`${
                    isSaudiPhotoPage
                      ? 'saudi-cta-animated bg-[#0b4b35] hover:bg-[#116046] border border-amber-300/35'
                      : isUkPhotoPage
                      ? 'uk-cta-animated bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700'
                      : isPakistanPhotoPage
                      ? 'pak-cta-animated bg-[#0f2752] hover:bg-[#173a78] border border-sky-300/35'
                      : isIndiaPhotoPage
                      ? 'india-cta-animated bg-[#1b2f5c] hover:bg-[#243d78] border border-amber-300/35'
                      : 'us-cta-animated bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700'
                  } px-5 py-2.5 text-white font-semibold rounded-xl flex items-center gap-2 text-sm`}
                >
                  <Printer className={`w-4 h-4 ${isSaudiPhotoPage || isIndiaPhotoPage ? 'text-amber-300' : isUkPhotoPage || isPakistanPhotoPage ? 'text-sky-300' : 'text-teal-300'} dark:text-white`} />
                  {isSaudiAr ? SAUDI_AR_CONTENT.printBtn : 'Open Print Studio'}
                </button>
              )}
            </div>

            <div className="mt-5 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
              <Clipboard className="w-3.5 h-3.5 shrink-0" />
              {isSaudiAr ? SAUDI_AR_CONTENT.pasteHint : 'You can also paste an image directly (Ctrl+V)'}
            </div>
          </div>
        </div>
      )}

      <div
        className={`grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 ${
          isUsPhotoPage
            ? 'us-section-fade'
            : isUkPhotoPage
            ? 'uk-section-fade'
            : isSaudiPhotoPage
            ? 'saudi-section-fade'
            : isPakistanPhotoPage
            ? 'pak-section-fade'
            : isIndiaPhotoPage
            ? 'india-section-fade'
            : ''
        }`}
      >
        {isUsPhotoPage ? (
          <>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">50–69% Head Guide</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Live pixel, KB & format check</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
              <SlidersHorizontal className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Visa vs ID Editor Rules</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Unedited by default for US forms</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
              <Printer className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">2×2 Print Studio</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">4×6, 5×7, A4 & US Letter sheets</p>
              </div>
            </div>
          </>
        ) : isUkPhotoPage ? (
          <>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Pixels, KB &amp; Head Checker</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">29–34 mm print &amp; upper-body rules</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
              <SlidersHorizontal className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Original Photo Protection</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Editing off unless on CV / LinkedIn</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
              <Printer className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">35×45 mm Print Studio</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">4×6 &amp; A4 sheets at exact 300 DPI</p>
              </div>
            </div>
          </>
        ) : isPakistanPhotoPage ? (
          <>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-sky-200/80 dark:border-sky-900/50 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">FPSC & PPSC KB Limits</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Under 25 KB & 30 KB compressor</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-sky-200/80 dark:border-sky-900/50 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Signature Cleaner & CNIC A4</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">On-device verification tools</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-sky-200/80 dark:border-sky-900/50 flex items-center gap-3">
              <Printer className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">35×45 mm Print Studio</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">4×6 & A4 multi-copy sheets</p>
              </div>
            </div>
          </>
        ) : isIndiaPhotoPage ? (
          <>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-900/50 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-amber-300 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">IBPS, UPSC &amp; NEET/JEE KB</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">20–50 KB, 20–200 KB &amp; 10–200 KB</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-900/50 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Signature Tool (On-Device)</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">IBPS 140×60, SSC 10–20 KB, UPSC</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-900/50 flex items-center gap-3">
              <Printer className="w-5 h-5 text-indigo-600 dark:text-amber-300 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Passport Seva 630×810</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Editing off by default + Print Studio</p>
              </div>
            </div>
          </>
        ) : isSaudiPhotoPage ? (
          <>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {isSaudiAr ? SAUDI_AR_CONTENT.feature1Title : 'Hijab & Head Covering Safe'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isSaudiAr ? SAUDI_AR_CONTENT.feature1Sub : 'Auto edge trimming stays at 0 px'}
                </p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {isSaudiAr ? SAUDI_AR_CONTENT.feature2Title : 'On-Device Document Kit'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isSaudiAr ? SAUDI_AR_CONTENT.feature2Sub : 'Passport scan, PDF merge & Family ZIP'}
                </p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 px-4 py-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 flex items-center gap-3">
              <Printer className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {isSaudiAr ? SAUDI_AR_CONTENT.feature3Title : '40×60 mm & 2×2 Print Studio'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isSaudiAr ? SAUDI_AR_CONTENT.feature3Sub : '4×6 & A4 layouts at exact 300 DPI'}
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="col-span-full">
            <TransformShowcase />
          </div>
        )}
      </div>
    </div>
  );
};
