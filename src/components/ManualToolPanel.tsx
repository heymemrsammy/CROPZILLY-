import React from 'react';
import {
  AlertTriangle,
  Check,
  Eraser,
  Highlighter,
  Minus,
  Paintbrush,
  PenTool,
  Plus,
  Redo2,
  RotateCcw,
  Slash,
  Trash2,
  Undo2,
  X
} from 'lucide-react';
import type { HairBrushSettings } from '../types';
import {
  PEN_COLOR_SWATCHES,
  type PenSettings,
  type PenToolStyle
} from '../utils/penLayer';

import type { ManualToolTab } from '../utils/manualToolFlow';

export type { ManualToolTab };

interface ManualToolPanelProps {
  activeTool: ManualToolTab;
  onSelectTool: (tool: ManualToolTab) => void;
  hasCutout: boolean;
  hairBrushSettings: HairBrushSettings;
  onHairBrushSettingsChange: (next: HairBrushSettings) => void;
  penSettings: PenSettings;
  onPenSettingsChange: (next: PenSettings) => void;
  onClearPen: () => void;
  hasPenStrokes: boolean;
  zoom: number;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onZoomReset: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  showVisaWarning: boolean;
  onChoose: () => void;
  onDismissX: () => void;
  variant: 'mobile-sheet' | 'desktop-panel' | 'mobile-inline';
}

const PEN_STYLES: { id: PenToolStyle; label: string; icon: React.ReactNode }[] = [
  { id: 'pen', label: 'Pen', icon: <PenTool className="w-3 h-3 shrink-0" /> },
  { id: 'marker', label: 'Marker', icon: <Paintbrush className="w-3 h-3 shrink-0" /> },
  { id: 'highlighter', label: 'Highlt', icon: <Highlighter className="w-3 h-3 shrink-0" /> }
];

export const ManualToolPanel: React.FC<ManualToolPanelProps> = ({
  activeTool,
  onSelectTool,
  hasCutout,
  hairBrushSettings,
  onHairBrushSettingsChange,
  penSettings,
  onPenSettingsChange,
  onClearPen,
  hasPenStrokes,
  zoom,
  onZoomOut,
  onZoomIn,
  onZoomReset,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  showVisaWarning,
  onChoose,
  onDismissX,
  variant
}) => {
  const isMobile = variant === 'mobile-sheet';
  const isInline = variant === 'mobile-inline';
  const softnessPct = Math.max(0, Math.min(100, 100 - hairBrushSettings.hardnessPct));
  const brushOpacityPct = Math.max(10, Math.min(100, hairBrushSettings.opacityPct ?? 100));

  return (
    <div
      data-testid={
        isInline
          ? 'mobile-inline-tool-panel'
          : isMobile
          ? 'mobile-manual-tool-panel'
          : 'desktop-manual-tool-panel'
      }
      className={`flex flex-col bg-white dark:bg-slate-900 ${
        isInline
          ? 'w-full min-h-full'
          : isMobile
          ? 'w-full max-h-[326px] border-t border-slate-200 dark:border-slate-700 shadow-[0_-8px_28px_rgba(15,23,42,0.16)] rounded-t-2xl animate-studio-sheet'
          : 'h-full min-h-0'
      }`}
    >
      {/* Top mode switcher + compact common bar (Zoom / Undo / Redo / Reset) */}
      <div className={`shrink-0 border-b border-slate-200 dark:border-slate-800 space-y-1.5 ${isInline ? 'px-3 py-2' : 'px-2.5 pt-2 pb-1.5'}`}>
        {!isInline && (
        <div className="flex items-center justify-between gap-1.5">
          <div className="grid grid-cols-3 gap-1 flex-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
            <button
              type="button"
              disabled={!hasCutout}
              data-testid="tool-tab-erase"
              onClick={() => onSelectTool('erase')}
              className={`h-8 px-1.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-40 whitespace-nowrap ${
                activeTool === 'erase'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-700/70'
              }`}
            >
              <Eraser className="w-3.5 h-3.5 shrink-0" />
              <span>Erase</span>
            </button>
            <button
              type="button"
              disabled={!hasCutout}
              data-testid="tool-tab-restore"
              onClick={() => onSelectTool('restore')}
              className={`h-8 px-1.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors disabled:opacity-40 whitespace-nowrap ${
                activeTool === 'restore'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-700/70'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5 shrink-0" />
              <span>Restore</span>
            </button>
            <button
              type="button"
              data-testid="tool-tab-pen"
              onClick={() => onSelectTool('pen')}
              className={`h-8 px-1.5 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                activeTool === 'pen'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-700/70'
              }`}
            >
              <PenTool className="w-3.5 h-3.5 shrink-0" />
              <span>Pen</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="tool-panel-close-x"
            onClick={onDismissX}
            aria-label="Close settings and leave tool"
            title="Close without changing settings"
            className="shrink-0 h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors active:scale-95"
          >
            <X className="w-4 h-4 stroke-[2.25]" />
          </button>
        </div>
        )}

        <div className="flex items-center justify-between gap-1.5">
          {/* Zoom while editing */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden shrink-0">
            <button
              type="button"
              aria-label="Zoom out while editing"
              onClick={onZoomOut}
              className="h-7 w-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomReset}
              title="Reset zoom"
              className="px-1.5 h-7 text-[11px] font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200 min-w-[42px] text-center"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              aria-label="Zoom in while editing"
              onClick={onZoomIn}
              className="h-7 w-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Undo / Redo / Reset */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="tool-undo-btn"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo"
              title="Undo"
              className="h-7 w-7 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center disabled:opacity-35"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              data-testid="tool-redo-btn"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo"
              title="Redo"
              className="h-7 w-7 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center disabled:opacity-35"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              data-testid="tool-reset-btn"
              onClick={onReset}
              aria-label="Reset tool layer"
              title={activeTool === 'pen' ? 'Reset pen layer' : 'Reset mask edits'}
              className="h-7 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tool controls body */}
      <div className={isInline ? 'px-3 py-2.5 space-y-2.5' : 'flex-1 min-h-0 overflow-y-auto studio-scroll px-2.5 py-1.5 space-y-1.5'}>
        {showVisaWarning && (
          <div
            data-testid="tool-visa-warning"
            className="flex items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-2 py-1 text-[10px] leading-tight text-amber-900 dark:text-amber-200"
          >
            <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Visa/passport warning: drawn or edited photos may be rejected.</span>
          </div>
        )}

        {activeTool === 'pen' ? (
          <div className="space-y-1.5">
            {/* Pen style selector + straight line toggle */}
            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 flex-1 min-w-0">
                {PEN_STYLES.map((st) => {
                  const selected = penSettings.style === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      data-testid={`pen-style-${st.id}`}
                      onClick={() => onPenSettingsChange({ ...penSettings, style: st.id })}
                      className={`flex-1 h-7 px-1 rounded-md text-[10px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                        selected
                          ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs ring-1 ring-slate-200 dark:ring-slate-700'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {st.icon}
                      <span>{st.id === 'highlighter' && !isMobile && !isInline ? 'Highlighter' : st.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-testid="pen-straight-line-toggle"
                onClick={() => onPenSettingsChange({ ...penSettings, straightLine: !penSettings.straightLine })}
                title="Draw straight line"
                className={`h-8 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  penSettings.straightLine
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Slash className="w-3.5 h-3.5" />
                <span>Line</span>
              </button>
            </div>

            {/* Colour swatches + picker + Clear pen */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {PEN_COLOR_SWATCHES.map((sw) => {
                  const selected = penSettings.color.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      aria-label={`Pen colour ${sw.label}`}
                      onClick={() => onPenSettingsChange({ ...penSettings, color: sw.hex })}
                      className={`w-5.5 h-5.5 rounded-full border transition-transform active:scale-90 ${
                        selected
                          ? 'ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-slate-900 scale-105 border-slate-400'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
                <label
                  title="Pick custom pen colour"
                  className="w-5.5 h-5.5 rounded-full border border-dashed border-slate-400 dark:border-slate-500 overflow-hidden inline-flex items-center justify-center relative cursor-pointer"
                  style={{ backgroundColor: penSettings.color }}
                >
                  <input
                    type="color"
                    aria-label="Custom pen colour picker"
                    value={penSettings.color}
                    onChange={(e) => onPenSettingsChange({ ...penSettings, color: e.target.value })}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  />
                </label>
              </div>

              <button
                type="button"
                data-testid="pen-clear-btn"
                disabled={!hasPenStrokes}
                onClick={onClearPen}
                className="shrink-0 h-7 px-2 rounded-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-35 whitespace-nowrap"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear pen</span>
              </button>
            </div>

            {/* Pen Size & Opacity */}
            <div className={`grid gap-x-3 gap-y-2 ${isMobile || isInline ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <span>Size</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{penSettings.sizePx}px</span>
                </div>
                <input
                  type="range"
                  data-testid="pen-size-slider"
                  min={1}
                  max={60}
                  step={1}
                  value={penSettings.sizePx}
                  onChange={(e) => onPenSettingsChange({ ...penSettings, sizePx: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <span>Opacity</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{penSettings.opacityPct}%</span>
                </div>
                <input
                  type="range"
                  data-testid="pen-opacity-slider"
                  min={10}
                  max={100}
                  step={5}
                  value={penSettings.opacityPct}
                  onChange={(e) => onPenSettingsChange({ ...penSettings, opacityPct: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>
            </div>
          </div>
        ) : (
          <div className={`grid gap-x-2.5 gap-y-2 ${isMobile || isInline ? 'grid-cols-3' : 'grid-cols-1'}`}>
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[10.5px] sm:text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <span>Size</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{hairBrushSettings.sizePx}px</span>
              </div>
              <input
                type="range"
                data-testid="brush-size-slider"
                min={1}
                max={60}
                step={1}
                value={hairBrushSettings.sizePx}
                onChange={(e) =>
                  onHairBrushSettingsChange({ ...hairBrushSettings, sizePx: Number(e.target.value) })
                }
                className="studio-slider w-full"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[10.5px] sm:text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <span>Softness</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{softnessPct}%</span>
              </div>
              <input
                type="range"
                data-testid="brush-softness-slider"
                min={0}
                max={100}
                step={5}
                value={softnessPct}
                onChange={(e) =>
                  onHairBrushSettingsChange({ ...hairBrushSettings, hardnessPct: 100 - Number(e.target.value) })
                }
                className="studio-slider w-full"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[10.5px] sm:text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <span>Opacity</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{brushOpacityPct}%</span>
              </div>
              <input
                type="range"
                data-testid="brush-opacity-slider"
                min={10}
                max={100}
                step={5}
                value={brushOpacityPct}
                onChange={(e) =>
                  onHairBrushSettingsChange({ ...hairBrushSettings, opacityPct: Number(e.target.value) })
                }
                className="studio-slider w-full"
              />
            </label>
          </div>
        )}
      </div>

      {/* Footer: Choose (keeps settings, closes panel, tool stays active) */}
      {!isInline && (
        <div className="shrink-0 px-2.5 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
          <button
            type="button"
            data-testid="tool-panel-choose-btn"
            onClick={onChoose}
            className="w-full h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-md transition-colors active:scale-95 whitespace-nowrap"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>Choose</span>
          </button>
        </div>
      )}
    </div>
  );
};
