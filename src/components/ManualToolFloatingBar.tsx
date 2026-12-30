import React from 'react';
import {
  Check,
  Eraser,
  Paintbrush,
  PenTool,
  Redo2,
  SlidersHorizontal,
  Undo2,
  X
} from 'lucide-react';
import {
  getManualToolDisplayName,
  type ManualToolTab
} from '../utils/manualToolFlow';

interface ManualToolFloatingBarProps {
  activeTool: ManualToolTab;
  canUndo: boolean;
  canRedo: boolean;
  canDone: boolean;
  onOpenSettings: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCancel: () => void;
  onDone: () => void;
}

export const ManualToolFloatingBar: React.FC<ManualToolFloatingBarProps> = ({
  activeTool,
  canUndo,
  canRedo,
  canDone,
  onOpenSettings,
  onUndo,
  onRedo,
  onCancel,
  onDone
}) => {
  const toolLabel = getManualToolDisplayName(activeTool);

  const toolBadgeTone =
    activeTool === 'erase'
      ? 'bg-red-600/90 text-white'
      : activeTool === 'restore'
      ? 'bg-emerald-600/90 text-white'
      : 'bg-blue-600/90 text-white';

  const ToolIcon =
    activeTool === 'erase'
      ? Eraser
      : activeTool === 'restore'
      ? Paintbrush
      : PenTool;

  return (
    <div className="hidden md:flex pointer-events-none fixed bottom-1.5 left-1 right-1 sm:left-2 sm:right-2 lg:bottom-[54px] lg:left-14 lg:right-[332px] xl:right-[356px] z-40 justify-center">
      <div
        role="toolbar"
        aria-label={`${toolLabel} active tool controls`}
        data-testid="manual-tool-floating-bar"
        className="pointer-events-auto max-w-full flex items-center gap-0.5 min-[360px]:gap-1 sm:gap-1.5 rounded-2xl bg-slate-950/92 text-white border border-white/15 backdrop-blur-md shadow-[0_8px_24px_rgba(15,23,42,0.38)] px-1 min-[360px]:px-1.5 sm:px-2.5 py-1 sm:py-1.5"
      >
        {/* Active tool name badge */}
        <span
          data-testid="floating-bar-tool-name"
          className={`shrink-0 h-8 sm:h-9 px-1.5 sm:px-2.5 rounded-xl text-[10px] min-[360px]:text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap ${toolBadgeTone}`}
        >
          <ToolIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span>{toolLabel}</span>
        </span>

        {/* Settings */}
        <button
          type="button"
          data-testid="floating-bar-settings-btn"
          onClick={onOpenSettings}
          aria-label="Tool settings"
          className="shrink-0 h-8 sm:h-9 px-1.5 sm:px-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-[10px] min-[360px]:text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors active:scale-95 whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span>Settings</span>
        </button>

        {/* Undo */}
        <button
          type="button"
          data-testid="floating-bar-undo-btn"
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="Undo"
          title="Undo"
          className="shrink-0 h-8 w-7 sm:w-auto sm:h-9 sm:px-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-35 active:scale-95"
        >
          <Undo2 className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Undo</span>
        </button>

        {/* Redo */}
        <button
          type="button"
          data-testid="floating-bar-redo-btn"
          disabled={!canRedo}
          onClick={onRedo}
          aria-label="Redo"
          title="Redo"
          className="shrink-0 h-8 w-7 sm:w-auto sm:h-9 sm:px-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-35 active:scale-95"
        >
          <Redo2 className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Redo</span>
        </button>

        {/* Cancel */}
        <button
          type="button"
          data-testid="floating-bar-cancel-btn"
          onClick={onCancel}
          aria-label="Cancel edits from this session"
          className="shrink-0 h-8 sm:h-9 px-1.5 sm:px-2.5 rounded-xl bg-white/10 hover:bg-red-500/30 border border-white/15 text-slate-100 text-[10px] min-[360px]:text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-0.5 sm:gap-1 transition-colors active:scale-95 whitespace-nowrap"
        >
          <X className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span>Cancel</span>
        </button>

        {/* Done (active only after at least one stroke) */}
        <button
          type="button"
          data-testid="floating-bar-done-btn"
          disabled={!canDone}
          onClick={onDone}
          aria-label={canDone ? 'Done and save edit' : 'Make a stroke to enable Done'}
          className={`shrink-0 h-8 sm:h-9 px-1.5 sm:px-3 rounded-xl text-[10px] min-[360px]:text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-0.5 sm:gap-1 transition-all whitespace-nowrap ${
            canDone
              ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md active:scale-95'
              : 'bg-white/10 text-white/45 cursor-not-allowed'
          }`}
        >
          <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
          <span>Done</span>
        </button>
      </div>
    </div>
  );
};
