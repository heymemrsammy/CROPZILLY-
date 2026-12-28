import React from 'react';
import {
  Crop,
  Download,
  Palette,
  SlidersHorizontal,
  Upload
} from 'lucide-react';
import type { StudioStepId } from '../types';

export const STUDIO_STEP_ITEMS: {
  id: StudioStepId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'background', label: 'Background', icon: Palette },
  { id: 'crop', label: 'Crop', icon: Crop },
  { id: 'refine', label: 'Refine', icon: SlidersHorizontal },
  { id: 'download', label: 'Download', icon: Download }
];

interface StudioStepBarProps {
  hasPhoto: boolean;
  activeStep: StudioStepId;
  onStepChange: (step: StudioStepId) => void;
  onUploadClick?: () => void;
  isProcessing?: boolean;
  /** 'hero' sits under the main heading on the upload screen; 'sticky' sits directly below the header while editing */
  variant?: 'hero' | 'sticky';
}

export const StudioStepBar: React.FC<StudioStepBarProps> = ({
  hasPhoto,
  activeStep,
  onStepChange,
  onUploadClick,
  isProcessing = false,
  variant = 'sticky'
}) => {
  const activeIdx = STUDIO_STEP_ITEMS.findIndex((s) => s.id === activeStep);

  const wrapperClass =
    variant === 'sticky'
      ? 'sticky top-12 sm:top-14 z-30 shrink-0 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-1 sm:px-4 py-1 sm:py-1.5 transition-colors'
      : 'w-[calc(100%+16px)] -mx-2 sm:w-full sm:mx-auto max-w-2xl px-0 sm:px-2 mt-4';

  return (
    <nav
      aria-label="Studio steps"
      data-testid="studio-step-bar"
      className={wrapperClass}
    >
      <div
        className={`grid grid-cols-5 gap-0.5 sm:gap-1.5 ${
          variant === 'hero'
            ? 'p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs'
            : 'max-w-[920px] mx-auto'
        }`}
      >
        {STUDIO_STEP_ITEMS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = activeStep === step.id;
          const isPast = hasPhoto && idx < activeIdx;
          const isLocked = !hasPhoto && step.id !== 'upload';
          const isAnimating = isActive && isProcessing;

          return (
            <button
              key={step.id}
              type="button"
              disabled={isLocked}
              data-step-id={step.id}
              data-processing={isAnimating ? 'true' : 'false'}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => {
                if (step.id === 'upload' && !hasPhoto && onUploadClick) {
                  onUploadClick();
                } else {
                  onStepChange(step.id);
                }
              }}
              title={isLocked ? `Upload a photo to access ${step.label}` : step.label}
              className={`relative overflow-hidden min-w-0 rounded-lg py-1.5 sm:py-2 px-0.5 sm:px-2 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors duration-200 active:scale-[0.97] disabled:opacity-45 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : isPast
                  ? 'text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100/80 dark:hover:bg-blue-950/70'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              } ${isAnimating ? 'step-btn-pulse' : ''}`}
            >
              {/* Moving ring while active step is processing */}
              {isAnimating && (
                <span
                  aria-hidden="true"
                  data-testid="step-processing-ring"
                  className="pointer-events-none absolute inset-0 rounded-lg overflow-hidden"
                >
                  <span className="step-btn-ring-spinner" />
                  <span className="absolute inset-[2px] rounded-[6px] bg-blue-600" />
                </span>
              )}

              <Icon className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="relative z-10 text-[9px] sm:text-xs font-semibold leading-none tracking-[-0.025em] sm:tracking-normal whitespace-nowrap">
                {step.label}
              </span>

              {/* Bottom progress line while active step is processing */}
              {isAnimating && (
                <span
                  aria-hidden="true"
                  data-testid="step-processing-line"
                  className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] z-20 bg-white/25 overflow-hidden"
                >
                  <span className="block h-full w-1/2 rounded-full bg-cyan-200 step-btn-progress-bar" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
