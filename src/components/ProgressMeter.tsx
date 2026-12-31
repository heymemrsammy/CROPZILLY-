import React, { useId } from 'react';
import type { StudioProgress } from '../types';
import { computeProgressMeterState } from '../utils/waitingUi';

export interface ProgressMeterProps {
  progress: StudioProgress | null;
  elapsedMs: number;
  isRunningMaxQuality: boolean;
  variant: 'desktop' | 'mobile';
}

const ProgressMeter: React.FC<ProgressMeterProps> = ({
  progress,
  elapsedMs,
  isRunningMaxQuality,
  variant
}) => {
  const gradId = useId().replace(/:/g, '');
  const state = computeProgressMeterState(progress, elapsedMs, isRunningMaxQuality);

  const isDesktop = variant === 'desktop';
  const size = isDesktop ? 56 : 44;
  const stroke = isDesktop ? 4.5 : 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - state.percent / 100);

  const ringSvg = (
    <div
      className="relative shrink-0 flex items-center justify-center cz-ring-glow"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        className="-rotate-90"
      >
        <defs>
          <linearGradient id={`cz-pm-grad-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00c6ff" />
            <stop offset="45%" stopColor="#3b3bff" />
            <stop offset="78%" stopColor="#8b2cf5" />
            <stop offset="100%" stopColor="#ff3d9a" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-slate-200 dark:text-slate-700/80"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#cz-pm-grad-${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms ease-out' }}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span
          className={`${isDesktop ? 'text-[13px]' : 'text-[11px]'} font-extrabold tabular-nums text-slate-900 dark:text-white`}
        >
          {state.percent}%
        </span>
        {state.isApprox && isDesktop && (
          <span className="text-[8px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300 mt-0.5">
            approx.
          </span>
        )}
      </div>
    </div>
  );

  if (isDesktop) {
    return (
      <div
        role="progressbar"
        aria-label={state.isApprox ? `${state.stageName}, approximately ${state.percent} percent` : `${state.stageName}, ${state.percent} percent`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={state.percent}
        data-testid="progress-meter-desktop"
        data-approx={state.isApprox ? 'true' : 'false'}
        className="hidden md:flex pointer-events-none absolute right-3 bottom-3 z-20 items-center gap-2.5 rounded-2xl bg-white/92 dark:bg-slate-900/92 border border-slate-200/90 dark:border-slate-700/90 backdrop-blur-md px-3 py-2 shadow-xl"
      >
        {ringSvg}
        <div className="min-w-0 max-w-[148px]">
          <p
            data-testid="progress-meter-stage"
            className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate"
          >
            {state.stageName}
          </p>
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
            {state.isApprox ? 'approx. progress' : 'Live progress'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="progressbar"
      aria-label={state.isApprox ? `${state.stageName}, approximately ${state.percent} percent` : `${state.stageName}, ${state.percent} percent`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={state.percent}
      data-testid="progress-meter-mobile"
      data-approx={state.isApprox ? 'true' : 'false'}
      className="flex md:hidden shrink-0 items-center justify-between gap-2.5 px-3 py-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {ringSvg}
        <div className="min-w-0">
          <p
            data-testid="progress-meter-stage-mobile"
            className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate"
          >
            {state.stageName}
          </p>
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
            {state.isApprox ? `${state.percent}% approx.` : `${state.percent}%`}
          </p>
        </div>
      </div>
      {state.isApprox && (
        <span className="shrink-0 text-[10px] font-semibold text-blue-700 dark:text-cyan-300 tabular-nums">
          approx.
        </span>
      )}
    </div>
  );
};

export default ProgressMeter;
