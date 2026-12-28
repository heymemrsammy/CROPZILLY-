import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  Upload,
  Wand2,
  X
} from 'lucide-react';
import type { FullPhotoReport } from '../utils/faceAnalysis';

export interface PhotoReportPanelProps {
  report: FullPhotoReport;
  isSensitivePreset: boolean;
  earsConfirmed: boolean;
  onEarsConfirmedChange: (checked: boolean) => void;
  onAutoFix: () => void;
  onRetake: () => void;
  onUploadReplacement?: () => void;
  onClose?: () => void;
  compact?: boolean;
}

export const PhotoReportPanel: React.FC<PhotoReportPanelProps> = ({
  report,
  isSensitivePreset,
  earsConfirmed,
  onEarsConfirmedChange,
  onAutoFix,
  onRetake,
  onUploadReplacement,
  onClose,
  compact = false
}) => {
  const scoreTone =
    report.failCount > 0 || report.score < 65
      ? 'text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40'
      : report.warningCount > 0 || report.score < 88
      ? 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40'
      : 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40';

  const canRunAutoFix = report.canAutoFixCrop || report.canAutoFixLight;

  return (
    <div
      data-testid="photo-report-panel"
      className={`rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden ${
        compact ? 'text-xs' : 'shadow-xl'
      }`}
    >
      {/* Header with Score */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            data-testid="photo-report-score"
            className={`w-12 h-12 rounded-xl border-2 flex flex-col items-center justify-center shrink-0 ${scoreTone}`}
          >
            <span className="text-base font-black leading-none tabular-nums">{report.score}</span>
            <span className="text-[9px] font-bold uppercase tracking-wide opacity-80">/100</span>
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
              Photo Report
            </h3>
            <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
              {report.summaryTitle}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
              {report.summaryNote}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Photo Report"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Model status note if loading or unavailable */}
      {report.modelStatus === 'loading' && (
        <div className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/40 border-b border-blue-200/70 dark:border-blue-900 text-[11px] text-blue-800 dark:text-blue-200 flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>Running on-device face checks…</span>
        </div>
      )}
      {report.modelStatus === 'unavailable' && (
        <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/70 dark:border-amber-900 text-[11px] text-amber-800 dark:text-amber-200">
          On-device face model could not load. Sharpness, lighting, background evenness, resolution, and manual tools still work.
        </div>
      )}

      {/* Action buttons */}
      <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onAutoFix}
          disabled={!canRunAutoFix}
          className="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Wand2 className="w-3.5 h-3.5" />
          Fix automatically
        </button>
        <button
          type="button"
          onClick={onRetake}
          className="flex-1 min-w-[110px] py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Camera className="w-3.5 h-3.5" />
          Retake
        </button>
        {onUploadReplacement && (
          <button
            type="button"
            onClick={onUploadReplacement}
            className="py-2 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
            title="Upload a different photo"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isSensitivePreset && report.canAutoFixLight && (
        <div className="px-3.5 py-2 bg-amber-50/90 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/70 text-[10px] text-amber-900 dark:text-amber-200 leading-snug">
          For visa, passport, and test presets, <strong>Fix automatically</strong> adjusts framing only and keeps Soft Light Fix off by default because edited photos may be rejected.
        </div>
      )}

      {/* Checklist */}
      <ul className={`divide-y divide-slate-100 dark:divide-slate-800 ${compact ? 'max-h-72' : 'max-h-[420px]'} overflow-y-auto studio-scroll`}>
        {report.items.map((item) => {
          const Icon =
            item.severity === 'pass'
              ? CheckCircle2
              : item.severity === 'warning'
              ? AlertTriangle
              : AlertCircle;
          const iconColor =
            item.severity === 'pass'
              ? 'text-emerald-600 dark:text-emerald-400'
              : item.severity === 'warning'
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-red-600 dark:text-red-400';

          return (
            <li key={item.id} className="px-3.5 py-2.5 flex items-start gap-2.5">
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {item.label}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide shrink-0 ${iconColor}`}
                  >
                    {item.severity}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  {item.detail}
                </p>
                {item.severity !== 'pass' && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    Fix: {item.fix}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {/* Ears confirmation checkbox when preset requires it */}
      {report.earsRequired && (
        <div className="px-3.5 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30">
          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              data-testid="ears-confirm-checkbox"
              checked={earsConfirmed}
              onChange={(e) => onEarsConfirmedChange(e.target.checked)}
              className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-[11px] text-slate-700 dark:text-slate-200 leading-snug">
              I confirm both ears are clearly visible (or follow the current exception rule for religious head coverings).
            </span>
          </label>
        </div>
      )}

      {/* Disclaimer */}
      <div className="px-3.5 py-2 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
         Automated checks are a helpful guide only — always verify with the latest instructions from your portal.
      </div>
    </div>
  );
};
