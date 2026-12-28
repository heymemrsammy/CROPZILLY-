import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Upload,
  XCircle
} from 'lucide-react';
import {
  evaluateHubPresetPhoto,
  formatKbOrMb,
  type StudentCountryConfig
} from '../../utils/studentHubConfigs';

interface HubPhotoCheckerToolProps {
  config: StudentCountryConfig;
  selectedPresetId: string;
  onSelectPresetId: (id: string) => void;
}

interface LoadedPhotoMeta {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  previewUrl: string;
}

export const HubPhotoCheckerTool: React.FC<HubPhotoCheckerToolProps> = ({
  config,
  selectedPresetId,
  onSelectPresetId
}) => {
  const activePreset = useMemo(
    () => config.presets.find((p) => p.id === selectedPresetId) ?? config.presets[0],
    [config.presets, selectedPresetId]
  );

  // Editable overrides so unknown numbers stay custom and users can update changed portal specs
  const [customMinW, setCustomMinW] = useState('');
  const [customMaxW, setCustomMaxW] = useState('');
  const [customMaxKb, setCustomMaxKb] = useState('');
  const [editingAllowed, setEditingAllowed] = useState(false);
  const [photo, setPhoto] = useState<LoadedPhotoMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handlePresetSwitch = (id: string) => {
    onSelectPresetId(id);
    setCustomMinW('');
    setCustomMaxW('');
    setCustomMaxKb('');
    const next = config.presets.find((p) => p.id === id);
    setEditingAllowed(next ? !next.editingOffByDefault : false);
  };

  const effectivePreset = useMemo(() => {
    const parsedMin = customMinW.trim() ? Number(customMinW) : null;
    const parsedMax = customMaxW.trim() ? Number(customMaxW) : null;
    const parsedMaxKb = customMaxKb.trim() ? Number(customMaxKb) : null;
    return {
      ...activePreset,
      minLongSidePx:
        parsedMin !== null && Number.isFinite(parsedMin) && parsedMin > 0
          ? parsedMin
          : activePreset.minLongSidePx,
      minShortSidePx:
        parsedMin !== null && Number.isFinite(parsedMin) && parsedMin > 0
          ? Math.min(parsedMin, activePreset.minShortSidePx ?? parsedMin)
          : activePreset.minShortSidePx,
      maxSidePx:
        parsedMax !== null && Number.isFinite(parsedMax) && parsedMax > 0
          ? parsedMax
          : activePreset.maxSidePx,
      maxKb:
        parsedMaxKb !== null && Number.isFinite(parsedMaxKb) && parsedMaxKb > 0
          ? parsedMaxKb
          : activePreset.maxKb
    };
  }, [activePreset, customMinW, customMaxW, customMaxKb]);

  const checkResult = useMemo(() => {
    if (!photo) return null;
    return evaluateHubPresetPhoto(effectivePreset, photo);
  }, [effectivePreset, photo]);

  const loadLocalFile = (file: File) => {
    setError(null);
    if (photo?.previewUrl) URL.revokeObjectURL(photo.previewUrl);
    const previewUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      setPhoto({
        fileName: file.name,
        mimeType: file.type || '',
        sizeBytes: file.size,
        width: img.naturalWidth,
        height: img.naturalHeight,
        previewUrl
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      setPhoto(null);
      setError('Could not read that file as an image. Please pick JPG, PNG, BMP, or GIF.');
    };
    img.src = previewUrl;
  };

  return (
    <div className="space-y-5 hub-fade-in">
      {/* Editable Preset Cards */}
      <div
        className={`grid grid-cols-1 gap-3.5 ${
          config.presets.length === 4
            ? 'sm:grid-cols-2 xl:grid-cols-4'
            : config.presets.length === 2
            ? 'sm:grid-cols-2'
            : 'md:grid-cols-3'
        }`}
      >
        {config.presets.map((preset) => {
          const active = preset.id === activePreset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => handlePresetSwitch(preset.id)}
              className={`text-left rounded-2xl border p-4 transition-all ${
                active
                  ? 'bg-white dark:bg-slate-900 border-blue-500 dark:border-cyan-400 ring-2 ring-blue-500/20 shadow-sm'
                  : 'bg-white/80 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${config.theme.accentBadgeClass}`}>
                  {preset.category}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  Checked {preset.lastChecked}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-2">
                {preset.label}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {preset.shortSpec}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Preset Rule & Editing Guard */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {activePreset.label} Checker
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Read-only check runs on your device. Last checked: {activePreset.lastChecked}
            </p>
          </div>
          <a
            href={activePreset.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${config.theme.accentTextClass}`}
          >
            {activePreset.sourceLabel}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Editing OFF by default warning */}
        {activePreset.editingOffByDefault && (
          <div className="rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-bold">
                  Editing is {editingAllowed ? 'enabled (at your own risk)' : 'OFF by default'} for {activePreset.label}
                </p>
                <p className="mt-0.5 leading-relaxed">{activePreset.rejectionWarning}</p>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200 shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={editingAllowed}
                onChange={(e) => setEditingAllowed(e.target.checked)}
                className="rounded border-amber-400"
              />
              <span>Unlock editing</span>
            </label>
          </div>
        )}

        {/* Preset Notes */}
        <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          {activePreset.notes.map((n) => (
            <li key={n} className="flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-blue-500 dark:text-cyan-400 shrink-0 mt-0.5" />
              <span>{n}</span>
            </li>
          ))}
        </ul>

        {/* Editable custom override inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 p-3.5">
          <label className="block text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Min px override (optional)
            </span>
            <input
              type="number"
              min={1}
              placeholder={
                activePreset.minLongSidePx !== null
                  ? String(activePreset.minLongSidePx)
                  : 'Custom'
              }
              value={customMinW}
              onChange={(e) => setCustomMinW(e.target.value)}
              className="w-full mt-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white"
            />
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Max px override (optional)
            </span>
            <input
              type="number"
              min={1}
              placeholder={
                activePreset.maxSidePx !== null ? String(activePreset.maxSidePx) : 'Custom'
              }
              value={customMaxW}
              onChange={(e) => setCustomMaxW(e.target.value)}
              className="w-full mt-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white"
            />
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Max KB override (optional)
            </span>
            <input
              type="number"
              min={1}
              placeholder={
                activePreset.maxKb !== null ? String(activePreset.maxKb) : 'Custom'
              }
              value={customMaxKb}
              onChange={(e) => setCustomMaxKb(e.target.value)}
              className="w-full mt-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white"
            />
          </label>
        </div>

        {/* Upload + Pass/Fail Table */}
        <input
          ref={fileRef}
          type="file"
          accept=".jpg,.jpeg,.png,.bmp,.gif,.webp,image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) loadLocalFile(file);
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5">
            <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-5 min-h-[220px] flex flex-col items-center justify-center text-center gap-3">
              {photo ? (
                <>
                  <div className="w-32 h-40 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-900 flex items-center justify-center">
                    <img
                      src={photo.previewUrl}
                      alt="Unedited photo preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5 max-w-full">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {photo.fileName}
                    </p>
                    <p>
                      {photo.width} × {photo.height} px · {formatKbOrMb(photo.sizeBytes)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${config.theme.primaryBtnClass}`}
                    >
                      Check another
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(photo.previewUrl);
                        setPhoto(null);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                    >
                      Clear
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-11 h-11 rounded-2xl bg-slate-200/70 dark:bg-slate-700/60 flex items-center justify-center text-slate-600 dark:text-slate-200">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Select a photo to check
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Never uploaded or altered. Original file inspected locally.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${config.theme.primaryBtnClass}`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Choose photo
                  </button>
                </>
              )}
              {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-3">
            {checkResult ? (
              <>
                <div
                  className={`rounded-2xl border px-4 py-3 flex items-center gap-2.5 text-sm font-bold ${
                    checkResult.overallPass
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                  }`}
                >
                  {checkResult.overallPass ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                  <span>
                    {checkResult.overallPass
                      ? `No technical failures for ${activePreset.label}`
                      : `Fix highlighted items for ${activePreset.label}`}
                  </span>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {checkResult.rows.map((row) => (
                    <div
                      key={row.id}
                      className="px-4 py-3 flex items-start justify-between gap-3 bg-white dark:bg-slate-900"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {row.label}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Rule: {row.expected}
                          </span>
                        </div>
                        {row.hint && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                            {row.hint}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                          {row.actual}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            row.status === 'pass'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : row.status === 'fail'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {row.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-5 text-xs text-slate-600 dark:text-slate-300 space-y-2">
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  Upload any photo on the left to inspect:
                </p>
                <p>• File format, portrait/square ratio, pixel bounds, and file size.</p>
                <p>• Any limit marked <strong>Custom</strong> has no invented number — verify it on the source link above.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
