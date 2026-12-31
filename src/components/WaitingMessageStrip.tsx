import React from 'react';
import { X } from 'lucide-react';
import type { StudioProgress } from '../types';
import { computeProgressMeterState, getWaitingMessage } from '../utils/waitingUi';

export interface WaitingMessageStripProps {
  progress: StudioProgress | null;
  elapsedMs: number;
  isRunningMaxQuality: boolean;
  onCancel?: () => void;
}

const WaitingMessageStrip: React.FC<WaitingMessageStripProps> = ({
  progress,
  elapsedMs,
  isRunningMaxQuality,
  onCancel
}) => {
  const state = computeProgressMeterState(progress, elapsedMs, isRunningMaxQuality);
  const message = getWaitingMessage(elapsedMs, state.percent);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="waiting-message-strip"
      className="shrink-0 px-2.5 sm:px-4 py-1.5 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 transition-colors"
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full shrink-0 bg-gradient-to-tr from-[#00c6ff] via-[#3b3bff] to-[#ff3d9a] cz-dot-pulse"
        />
        <p
          key={message}
          data-testid="waiting-message-text"
          className="text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-100 truncate cz-wait-msg-in"
        >
          {message}
        </p>
      </div>

      {onCancel && (
        <button
          type="button"
          data-testid="cancel-processing-btn"
          onClick={onCancel}
          className="shrink-0 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-100 inline-flex items-center gap-1 transition-colors active:scale-95"
        >
          <X className="w-3 h-3" />
          <span>Cancel</span>
        </button>
      )}
    </div>
  );
};

export default WaitingMessageStrip;
