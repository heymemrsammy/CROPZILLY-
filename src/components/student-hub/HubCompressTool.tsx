import React, { useEffect, useRef, useState } from 'react';
import { Download, Gauge, Upload } from 'lucide-react';
import type { StudentCountryConfig } from '../../utils/studentHubConfigs';

interface HubCompressToolProps {
  config: StudentCountryConfig;
}

export const HubCompressTool: React.FC<HubCompressToolProps> = ({ config }) => {
  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [origKb, setOrigKb] = useState<number | null>(null);
  const [targetKb, setTargetKb] = useState(config.defaultCompressKb);
  const [maxSide, setMaxSide] = useState('');
  const [finalKb, setFinalKb] = useState<number | null>(null);
  const [qualityUsed, setQualityUsed] = useState<number | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (file: File) => {
    if (srcUrl) URL.revokeObjectURL(srcUrl);
    setOrigKb(Number((file.size / 1024).toFixed(1)));
    setSrcUrl(URL.createObjectURL(file));
  };

  useEffect(() => {
    if (!srcUrl) return;
    const img = new window.Image();
    img.onload = async () => {
      const cap = maxSide.trim() ? Number(maxSide) : null;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (cap && Number.isFinite(cap) && cap >= 100 && Math.max(w, h) > cap) {
        const s = cap / Math.max(w, h);
        w = Math.round(w * s);
        h = Math.round(h * s);
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      let low = 0.08;
      let high = 0.96;
      let bestBlob: Blob | null = null;
      let bestQ = 0.9;
      for (let i = 0; i < 8; i += 1) {
        const q = (low + high) / 2;
        const candidate = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', q));
        if (!candidate) break;
        if (candidate.size / 1024 <= targetKb) {
          bestBlob = candidate;
          bestQ = q;
          low = q;
        } else {
          high = q;
        }
      }
      if (!bestBlob) {
        bestBlob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.08));
        bestQ = 0.08;
      }
      if (bestBlob) {
        setFinalKb(Number((bestBlob.size / 1024).toFixed(1)));
        setQualityUsed(Math.round(bestQ * 100));
        setDownloadUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(bestBlob!);
        });
      }
    };
    img.src = srcUrl;
  }, [srcUrl, targetKb, maxSide]);

  const hitTarget = finalKb !== null && finalKb <= targetKb;

  return (
    <div className="hub-fade-in rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Gauge className={`w-5 h-5 ${config.theme.accentTextClass}`} />
            Compress to KB (On-Device)
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            Shrink JPG file size locally inside your browser and verify the exact final KB.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${config.theme.primaryBtnClass}`}
        >
          <Upload className="w-3.5 h-3.5" />
          Choose image
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
        <div className="sm:col-span-8 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Target maximum KB: <strong>{targetKb} KB</strong>
            </span>
            <div className="flex gap-1.5">
              {[25, 50, 100, 240].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTargetKb(val)}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                    targetKb === val
                      ? config.theme.accentBadgeClass
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {val} KB
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            min={10}
            max={1000}
            step={5}
            value={Math.min(1000, targetKb)}
            onChange={(e) => setTargetKb(Number(e.target.value))}
            className="studio-slider w-full"
          />
        </div>
        <label className="sm:col-span-4 block text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            Max side px (optional)
          </span>
          <input
            type="number"
            min={100}
            placeholder="Keep original"
            value={maxSide}
            onChange={(e) => setMaxSide(e.target.value)}
            className="w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold"
          />
        </label>
      </div>

      {srcUrl && finalKb !== null ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 flex flex-col sm:flex-row items-center gap-5">
          <img
            src={downloadUrl ?? srcUrl}
            alt="Compressed preview"
            className="w-32 h-32 rounded-xl object-contain border border-slate-200 dark:border-slate-700 bg-white"
          />
          <div className="flex-1 space-y-2 text-xs text-center sm:text-left">
            <div className="flex flex-wrap justify-center sm:justify-start gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold">
                Original: {origKb} KB
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg border font-bold ${
                  hitTarget
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                    : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                }`}
              >
                Final: {finalKb} KB {hitTarget ? '✓' : '(reduce px)'}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                JPG Quality: {qualityUsed}%
              </span>
            </div>
            {downloadUrl && (
              <a
                href={downloadUrl}
                download={`compressed-${targetKb}kb.jpg`}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold ${config.theme.primaryBtnClass}`}
              >
                <Download className="w-3.5 h-3.5" />
                Download JPG ({finalKb} KB)
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Choose an image above to compress it to your target KB limit on your device.
        </div>
      )}
    </div>
  );
};
