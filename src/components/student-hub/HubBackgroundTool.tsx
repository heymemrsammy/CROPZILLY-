import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Palette } from 'lucide-react';
import type { StudentCountryConfig } from '../../utils/studentHubConfigs';

interface HubBackgroundToolProps {
  config: StudentCountryConfig;
  onOpenStudio: () => void;
}

export const HubBackgroundTool: React.FC<HubBackgroundToolProps> = ({
  config,
  onOpenStudio
}) => {
  const [confirmedNonTest, setConfirmedNonTest] = useState(false);

  return (
    <div className="hub-fade-in rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
          <Palette className={`w-5 h-5 ${config.theme.accentTextClass}`} />
        </span>
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Background Changer
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Opens the existing StampSizePhoto editor (same models, engines, fallbacks, and mask
            tools — zero duplicate copy).
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">Not for test, visa, or passport photos</p>
          <p className="text-xs leading-relaxed">
            Do not use background removal or AI edits for SAT, ACT, DS-160, student visas, or
            passports — altered photos may be rejected. Use this tool only for LinkedIn, resumes,
            campus profiles, or personal photos.
          </p>
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
        <input
          type="checkbox"
          checked={confirmedNonTest}
          onChange={(e) => setConfirmedNonTest(e.target.checked)}
          className="rounded border-slate-400"
        />
        <span>I confirm this photo is NOT for a test, visa, or passport submission.</span>
      </label>

      <div>
        <button
          type="button"
          disabled={!confirmedNonTest}
          onClick={onOpenStudio}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${config.theme.primaryBtnClass}`}
        >
          Open StampSizePhoto Editor
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
