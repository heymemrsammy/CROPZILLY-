import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  ChevronDown,
  ExternalLink,
  FileText,
  Gauge,
  IdCard,
  Palette,
  PenTool,
  Search,
  X
} from 'lucide-react';
import { StudentHubFlag } from '../StudentHubFlag';
import { HubPhotoCheckerTool } from './HubPhotoCheckerTool';
import { HubBackgroundTool } from './HubBackgroundTool';
import { HubSignatureTool } from './HubSignatureTool';
import { HubCompressTool } from './HubCompressTool';
import { HubPdfTools } from './HubPdfTools';
import { HubStudentIdTool } from './HubStudentIdTool';
import {
  HUB_LAST_CHECKED,
  HUB_TOOL_NAV,
  type HubToolId,
  type StudentCountryConfig
} from '../../utils/studentHubConfigs';

interface SharedStudentDashboardProps {
  config: StudentCountryConfig;
  onNavigatePath: (path: string) => void;
  onOpenStudio: () => void;
}

const TOOL_ICONS: Record<HubToolId, React.ComponentType<{ className?: string }>> = {
  photo: Camera,
  background: Palette,
  signature: PenTool,
  compress: Gauge,
  pdf: FileText,
  'student-id': IdCard,
  guide: BookOpen
};

interface QuickJumpItem {
  id: string;
  label: string;
  subtitle: string;
  toolId: HubToolId;
  presetId?: string;
}

export const SharedStudentDashboard: React.FC<SharedStudentDashboardProps> = ({
  config,
  onNavigatePath,
  onOpenStudio
}) => {
  const [activeTool, setActiveTool] = useState<HubToolId>('photo');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(config.presets[0]?.id ?? '');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTool('photo');
    setSelectedPresetId(config.presets[0]?.id ?? '');
    setOpenFaqIdx(0);
    setSearchQuery('');
  }, [config.slug, config.presets]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchItems = useMemo<QuickJumpItem[]>(() => {
    const presetItems: QuickJumpItem[] = config.presets.map((p) => ({
      id: `preset-${p.id}`,
      label: p.label,
      subtitle: p.shortSpec,
      toolId: 'photo',
      presetId: p.id
    }));
    const toolItems: QuickJumpItem[] = HUB_TOOL_NAV.map((t) => ({
      id: `tool-${t.id}`,
      label: t.label,
      subtitle: t.id === 'guide' ? 'Steps, preset links & 5 FAQs' : 'Open shared dashboard tool',
      toolId: t.id
    }));
    return [...presetItems, ...toolItems];
  }, [config.presets]);

  const filteredSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchItems.slice(0, 7);
    return searchItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchItems, searchQuery]);

  const handleJump = (item: QuickJumpItem) => {
    setActiveTool(item.toolId);
    if (item.presetId) {
      setSelectedPresetId(item.presetId);
    }
    setSearchOpen(false);
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop left sidebar */}
        <aside
          aria-label={`${config.name} student dashboard navigation`}
          className="hidden lg:flex w-64 shrink-0 flex-col gap-2 sticky top-20 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4"
        >
          <button
            type="button"
            onClick={() => onNavigatePath('/student-hub')}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All countries
          </button>

          <div className="px-3 pb-3 mb-1 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <StudentHubFlag
              isoCode={config.isoCode}
              countryName={config.name}
              preserveTextRatio={config.preserveTextRatio}
              className="w-10 h-7 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {config.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                7 shared tools
              </p>
            </div>
          </div>

          <nav className="flex flex-col gap-1">
            {HUB_TOOL_NAV.map((item) => {
              const Icon = TOOL_ICONS[item.id];
              const active = activeTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTool(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition-colors ${
                    active
                      ? config.theme.activeNavClass
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 px-3 text-[11px] text-slate-500 dark:text-slate-400">
            Last checked: <strong className="text-slate-700 dark:text-slate-200">{HUB_LAST_CHECKED}</strong>
          </div>
        </aside>

        {/* Main content column */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Flag Header + Internal Search */}
          <header
            className={`${config.theme.heroBgClass} rounded-3xl px-5 py-6 sm:px-8 sm:py-7 text-white border border-white/10 relative z-20`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                <StudentHubFlag
                  isoCode={config.isoCode}
                  countryName={config.name}
                  preserveTextRatio={config.preserveTextRatio}
                  className="w-16 h-12 sm:w-20 sm:h-15 shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigatePath('/student-hub')}
                      className="lg:hidden inline-flex items-center gap-1 text-[11px] font-semibold text-sky-100 hover:text-white"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      Hub
                    </button>
                    <span className="px-2.5 py-0.5 rounded-lg bg-white/15 border border-white/20 text-[11px] font-semibold text-white">
                      Last checked: {HUB_LAST_CHECKED}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    {config.seo.h1}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-200">
                    {config.presets.length} {config.presets.length === 1 ? 'preset' : 'presets'} · 7 tools · Runs locally on your device
                  </p>
                </div>
              </div>

              {/* Internal dashboard search */}
              <div ref={searchBoxRef} className="relative w-full md:w-72 shrink-0">
                <div className="flex items-center gap-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-slate-900 dark:text-white shadow-lg">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    aria-label="Search tools and presets inside dashboard"
                    placeholder="Jump to preset or tool..."
                    value={searchQuery}
                    onFocus={() => setSearchOpen(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchOpen(true);
                    }}
                    className="w-full bg-transparent text-xs sm:text-sm placeholder:text-slate-400 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear dashboard search"
                      onClick={() => setSearchQuery('')}
                      className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {searchOpen && (
                  <div
                    role="listbox"
                    aria-label="Dashboard quick jump"
                    className="absolute left-0 right-0 mt-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden z-50 max-h-72 overflow-y-auto studio-scroll"
                  >
                    {filteredSearch.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        No matching tool or preset.
                      </div>
                    ) : (
                      <div className="p-1.5">
                        {filteredSearch.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            onClick={() => handleJump(item)}
                            className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {item.label}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {item.subtitle}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Active tool panel */}
          <section className="relative z-10">
            {activeTool === 'photo' && (
              <HubPhotoCheckerTool
                config={config}
                selectedPresetId={selectedPresetId}
                onSelectPresetId={setSelectedPresetId}
              />
            )}

            {activeTool === 'background' && (
              <HubBackgroundTool config={config} onOpenStudio={onOpenStudio} />
            )}

            {activeTool === 'signature' && <HubSignatureTool config={config} />}

            {activeTool === 'compress' && <HubCompressTool config={config} />}

            {activeTool === 'pdf' && <HubPdfTools config={config} />}

            {activeTool === 'student-id' && <HubStudentIdTool config={config} />}

            {activeTool === 'guide' && (
              <div className="hub-fade-in space-y-6">
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      {config.guideTitle}
                    </h2>
                    <span className={`px-3 py-1 rounded-xl border text-[11px] font-semibold ${config.theme.accentBadgeClass}`}>
                      Last checked: {HUB_LAST_CHECKED}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {config.guideIntro}
                  </p>
                  <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 pt-1">
                    {config.guideSteps.map((step, i) => (
                      <li key={step} className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Preset summary table with source links */}
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4">
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {config.name} Preset Summary &amp; Source Links
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2.5 pr-4 font-semibold">Preset</th>
                          <th className="py-2.5 pr-4 font-semibold">Specification</th>
                          <th className="py-2.5 pr-4 font-semibold">Last checked</th>
                          <th className="py-2.5 font-semibold">Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {config.presets.map((preset) => (
                          <tr key={preset.id}>
                            <td className="py-3 pr-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                              {preset.label}
                            </td>
                            <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                              {preset.shortSpec}
                            </td>
                            <td className="py-3 pr-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {preset.lastChecked}
                            </td>
                            <td className="py-3 whitespace-nowrap">
                              <a
                                href={preset.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1 font-semibold hover:underline ${config.theme.accentTextClass}`}
                              >
                                {preset.sourceLabel}
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 5 FAQs Accordion */}
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {config.name} Student FAQs ({config.faqs.length})
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {config.faqs.map((faq, idx) => {
                      const open = openFaqIdx === idx;
                      return (
                        <div key={faq.question}>
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => setOpenFaqIdx(open ? null : idx)}
                            className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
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
                            <div className="px-6 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {faq.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Mobile fixed bottom navigation bar for all 7 tools */}
      <nav
        aria-label={`${config.name} mobile dashboard tools`}
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-1.5 py-1.5 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar"
      >
        {HUB_TOOL_NAV.map((item) => {
          const Icon = TOOL_ICONS[item.id];
          const active = activeTool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setActiveTool(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[10px] font-semibold min-w-[48px] shrink-0 transition-colors ${
                active
                  ? config.theme.activeNavClass
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default SharedStudentDashboard;
