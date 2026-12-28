import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  GraduationCap,
  Search,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { StudentHubFlag } from './StudentHubFlag';
import {
  STUDENT_HUB_CATEGORIES,
  STUDENT_HUB_COUNTRIES,
  STUDENT_HUB_FAQS,
  STUDENT_HUB_SEO,
  clearRecentHubSearches,
  filterCountriesByHubQuery,
  loadRecentHubSearches,
  saveRecentHubSearch,
  searchStudentHub,
  type StudentHubCategory,
  type StudentHubCountryCard,
  type StudentHubSearchEntry
} from '../utils/studentHubData';

interface StudentHubPageProps {
  onNavigatePath: (path: string) => void;
  plannedCountryNotice?: string | null;
  onDismissPlannedNotice?: () => void;
}

const QUICK_SUGGESTIONS = ['SAT', 'ACT', 'DS-160', 'PDF', 'IBPS', 'UK visa'];

export const StudentHubPage: React.FC<StudentHubPageProps> = ({
  onNavigatePath,
  plannedCountryNotice = null,
  onDismissPlannedNotice
}) => {
  const [query, setQuery] = useState('');
  const [activeCategories, setActiveCategories] = useState<StudentHubCategory[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [phaseModalItem, setPhaseModalItem] = useState<{
    title: string;
    phaseNumber: number;
    description: string;
  } | null>(null);

  const searchWrapperRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  useEffect(() => {
    setRecentSearches(loadRecentHubSearches());
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const searchResults = useMemo(
    () => searchStudentHub(query, activeCategories, 8),
    [query, activeCategories]
  );

  const visibleCountries = useMemo(
    () => filterCountriesByHubQuery(query, activeCategories),
    [query, activeCategories]
  );

  const toggleCategory = (cat: StudentHubCategory) => {
    setActiveCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
    setHighlightedIndex(-1);
  };

  const commitRecent = (text: string) => {
    const next = saveRecentHubSearch(text);
    setRecentSearches(next);
  };

  const openEntry = (entry: StudentHubSearchEntry) => {
    commitRecent(query.trim() || entry.title);
    setIsDropdownOpen(false);
    setHighlightedIndex(-1);

    if (entry.isLive && entry.targetPath) {
      onNavigatePath(entry.targetPath);
      return;
    }

    setPhaseModalItem({
      title: entry.title,
      phaseNumber: entry.phaseNumber ?? 2,
      description: `${entry.title} is scheduled for Step ${entry.phaseNumber ?? 2} of the shared Student Hub rollout (USA → UK → Saudi Arabia → India → Pakistan → UAE). Open USA right now to try all 7 shared tools.`
    });
  };

  const openCountryCard = (country: StudentHubCountryCard) => {
    commitRecent(country.name);
    if (country.existingPath) {
      onNavigatePath(country.existingPath);
      return;
    }
    setPhaseModalItem({
      title: `${country.name} Student Dashboard`,
      phaseNumber: country.phaseNumber,
      description: `The ${country.name} data config is scheduled for ${country.phaseLabel} using the exact same 7-tool shared dashboard. Open USA right now to explore the live dashboard.`
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsDropdownOpen(true);
      setHighlightedIndex((prev) =>
        searchResults.length === 0 ? -1 : (prev + 1) % searchResults.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIsDropdownOpen(true);
      setHighlightedIndex((prev) => {
        if (searchResults.length === 0) return -1;
        return prev <= 0 ? searchResults.length - 1 : prev - 1;
      });
    } else if (e.key === 'Enter') {
      if (isDropdownOpen && highlightedIndex >= 0 && searchResults[highlightedIndex]) {
        e.preventDefault();
        openEntry(searchResults[highlightedIndex].entry);
      } else if (query.trim()) {
        commitRecent(query.trim());
        setIsDropdownOpen(true);
        if (searchResults.length > 0) {
          setHighlightedIndex(0);
        }
      }
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
      setHighlightedIndex(-1);
      searchInputRef.current?.blur();
    }
  };

  const handleClearRecent = () => {
    clearRecentHubSearches();
    setRecentSearches([]);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10 sm:space-y-12">
      {/* Phase notice banner when redirected from a not-yet-built /student-hub/{country} route */}
      {plannedCountryNotice && (
        <div
          role="status"
          className="rounded-2xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-start justify-between gap-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <span>{plannedCountryNotice}</span>
          {onDismissPlannedNotice && (
            <button
              type="button"
              onClick={onDismissPlannedNotice}
              aria-label="Dismiss notice"
              className="p-1 rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-900/60 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Hero with subtle glow, large typo-tolerant search bar & filters */}
      <section className="student-hub-hero rounded-3xl px-5 py-7 sm:px-10 sm:py-9 text-white relative z-20 overflow-visible border border-white/10">
        <div className="max-w-3xl mx-auto text-center space-y-4 sm:space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/35 bg-white/10 px-3.5 py-1 text-[11px] sm:text-xs font-semibold tracking-wide text-sky-100 whitespace-nowrap">
            <GraduationCap className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>Student Hub · Shared Dashboard</span>
            <span className="hidden sm:inline text-sky-200/70">•</span>
            <span className="hidden sm:inline">All 6 countries live · 7 shared tools</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
            {STUDENT_HUB_SEO.h1}
          </h1>

          <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto leading-relaxed">
            One shared 7-tool student dashboard for every country — only the flag, colours, and
            preset data change. USA, UK, Saudi Arabia, India, Pakistan, and UAE are all live now.
          </p>

          {/* Search combobox */}
          <div ref={searchWrapperRef} className="relative max-w-2xl mx-auto pt-2 text-left">
            <div className="student-hub-search-glow flex items-center gap-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 px-3.5 py-2.5 sm:px-4 sm:py-3 transition-shadow">
              <Search className="w-5 h-5 text-slate-400 dark:text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                role="combobox"
                aria-expanded={isDropdownOpen}
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={
                  highlightedIndex >= 0 && searchResults[highlightedIndex]
                    ? `hub-opt-${searchResults[highlightedIndex].entry.id}`
                    : undefined
                }
                aria-label="Search countries, tests, portals, visas, and tools"
                placeholder="Search USA, FPSC, IBPS, DS-160, Nusuk, passport, signature..."
                value={query}
                onFocus={() => setIsDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIsDropdownOpen(true);
                  setHighlightedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                className="w-full bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm sm:text-base focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setHighlightedIndex(-1);
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (query.trim()) commitRecent(query.trim());
                  setIsDropdownOpen(true);
                  if (searchResults[0]) {
                    openEntry(searchResults[0].entry);
                  }
                }}
                className="student-hub-cta-animated px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shrink-0 transition-colors"
              >
                Search
              </button>
            </div>

            {/* Suggestions dropdown */}
            {isDropdownOpen && (
              <div
                id={listboxId}
                role="listbox"
                aria-label="Search suggestions"
                className="absolute left-0 right-0 mt-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden z-50 max-h-[380px] overflow-y-auto studio-scroll"
              >
                {searchResults.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    No matching country or tool found for &ldquo;{query}&rdquo;. Try searching
                    USA, Pakistan, IBPS, DS-160, or passport.
                  </div>
                ) : (
                  <div className="p-1.5">
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center justify-between">
                      <span>{query.trim() ? 'Matching tools & portals' : 'Popular shortcuts'}</span>
                      <span>↑↓ to navigate · Enter to open</span>
                    </div>
                    {searchResults.map((result, index) => {
                      const isActive = index === highlightedIndex;
                      return (
                        <button
                          key={result.entry.id}
                          id={`hub-opt-${result.entry.id}`}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setHighlightedIndex(index)}
                          onClick={() => openEntry(result.entry)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                            isActive
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-100'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm truncate">
                                {result.entry.title}
                              </span>
                              <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                                {result.entry.countryLabel}
                              </span>
                              {result.matchedFuzzy && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 font-medium">
                                  Close match
                                </span>
                              )}
                              {!result.entry.isLive && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-medium">
                                  Step {result.entry.phaseNumber ?? 2}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {result.entry.subtitle}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {recentSearches.length > 0 && (
                  <div className="border-t border-slate-100 dark:border-slate-800 px-3 py-2.5 bg-slate-50/70 dark:bg-slate-950/50">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <Clock className="w-3 h-3" />
                        Recent searches
                      </span>
                      <button
                        type="button"
                        onClick={handleClearRecent}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      >
                        <Trash2 className="w-3 h-3" />
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            setQuery(term);
                            setHighlightedIndex(0);
                            searchInputRef.current?.focus();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 hover:border-blue-400 transition-colors"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick suggestion chips */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs">
              <span className="text-slate-300/80 mr-1">Try:</span>
              {QUICK_SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setQuery(item);
                    setIsDropdownOpen(true);
                    setHighlightedIndex(0);
                    searchInputRef.current?.focus();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-100 transition-colors"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Category filter pills */}
          <div
            role="group"
            aria-label="Filter tools by purpose"
            className="flex flex-wrap items-center justify-center gap-2 pt-2"
          >
            <button
              type="button"
              onClick={() => setActiveCategories([])}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-200 ${
                activeCategories.length === 0
                  ? 'bg-white text-slate-900 border-white shadow-sm'
                  : 'bg-white/10 text-slate-100 border-white/20 hover:bg-white/20'
              }`}
            >
              All
            </button>
            {STUDENT_HUB_CATEGORIES.map((category) => {
              const selected = activeCategories.includes(category);
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCategory(category)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-200 ${
                    selected
                      ? 'bg-cyan-300 text-slate-950 border-cyan-200 shadow-sm'
                      : 'bg-white/10 text-slate-100 border-white/20 hover:bg-white/20'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent searches bar when dropdown is closed */}
      {recentSearches.length > 0 && !isDropdownOpen && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              Recent:
            </span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  setIsDropdownOpen(true);
                  setHighlightedIndex(0);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleClearRecent}
            className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear history
          </button>
        </section>
      )}

      {/* 6 Country cards with waving local SVG flags */}
      <section className="space-y-5 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Choose a country
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Local SVG flags with no emoji fallbacks. All 6 countries open the same live 7-tool
              shared dashboard.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Showing {visibleCountries.length} of {STUDENT_HUB_COUNTRIES.length} countries
          </span>
        </div>

        {visibleCountries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No country matches your current search and filter selection.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCategories([]);
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
            >
              Reset search &amp; filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {visibleCountries.map((country) => (
              <button
                key={country.slug}
                type="button"
                onClick={() => openCountryCard(country)}
                className={`student-hub-card group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${country.borderHover} p-5 flex flex-col gap-4 relative overflow-hidden`}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${country.accentGradient} opacity-60 group-hover:opacity-100 transition-opacity duration-200`}
                />

                <div className="relative z-10 flex items-start justify-between gap-4">
                  <StudentHubFlag
                    isoCode={country.isoCode}
                    countryName={country.name}
                    preserveTextRatio={country.preserveTextRatio}
                    className="w-24 h-18 sm:w-28 sm:h-21 shrink-0"
                  />
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 ${
                      country.existingPath
                        ? country.badgeClasses
                        : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70'
                    }`}
                  >
                    {country.existingPath ? 'Live' : country.phaseLabel}
                  </span>
                </div>

                <div className="relative z-10 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {country.name}
                    </h3>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {country.toolCount} tools
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {country.summary}
                  </p>
                </div>

                <div className="relative z-10 mt-auto pt-1 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {country.categories.slice(0, 3).map((cat) => (
                      <span
                        key={cat}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform duration-200">
                    {country.existingPath ? 'Open dashboard' : 'Preview'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Rollout transparency strip */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="space-y-2 min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Student Hub rollout plan
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Every country uses the <strong>exact same 7-tool dashboard</strong> (Photo Check,
              Background Changer, Signature Resize, Compress to KB, PDF Tools, unofficial Student ID
              Card, and Guide &amp; 5 FAQs). Only the flag, colours, and data come from config.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1 text-xs">
              {[
                { label: '1. USA (Live)', done: true },
                { label: '2. UK (Live)', done: true },
                { label: '3. Saudi (Live)', done: true },
                { label: '4. India (Live)', done: true },
                { label: '5. Pakistan (Live)', done: true },
                { label: '6. UAE (Live)', done: true }
              ].map((step) => (
                <div
                  key={step.label}
                  className={`px-2.5 py-1.5 rounded-lg border font-medium text-center ${
                    step.done
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-400'
                  }`}
                >
                  {step.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQs synced with FAQPage JSON-LD schema */}
      <section className="space-y-4">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Frequently asked questions
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Always check the published notice on your portal before submitting any photo or file.
          </p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {STUDENT_HUB_FAQS.map((faq, idx) => {
            const open = openFaqIdx === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaqIdx(open ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal for unbuilt Phase 2-7 country items */}
      {phaseModalItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hub-phase-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
          onClick={() => setPhaseModalItem(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Rollout Step {phaseModalItem.phaseNumber}
                </span>
                <h3
                  id="hub-phase-modal-title"
                  className="text-lg font-bold text-slate-900 dark:text-white mt-0.5"
                >
                  {phaseModalItem.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setPhaseModalItem(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {phaseModalItem.description}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPhaseModalItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhaseModalItem(null);
                  onNavigatePath('/student-hub/usa');
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Open USA Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentHubPage;
