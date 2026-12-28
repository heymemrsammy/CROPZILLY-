import React, { useEffect, useRef, useState } from 'react';
import { Download, PenTool, Upload } from 'lucide-react';
import type { StudentCountryConfig } from '../../utils/studentHubConfigs';

interface HubSignatureToolProps {
  config: StudentCountryConfig;
}

export const HubSignatureTool: React.FC<HubSignatureToolProps> = ({ config }) => {
  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [widthPx, setWidthPx] = useState(
    config.signatureDefaults.widthPx !== null ? String(config.signatureDefaults.widthPx) : '300'
  );
  const [heightPx, setHeightPx] = useState(
    config.signatureDefaults.heightPx !== null ? String(config.signatureDefaults.heightPx) : '120'
  );
  const [maxKb, setMaxKb] = useState(
    config.signatureDefaults.maxKb !== null ? String(config.signatureDefaults.maxKb) : ''
  );
  const [threshold, setThreshold] = useState(195);
  const [cleanPaper, setCleanPaper] = useState(true);
  const [format, setFormat] = useState<'jpg' | 'png'>('jpg');
  const [finalKb, setFinalKb] = useState<number | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (file: File) => {
    if (srcUrl) URL.revokeObjectURL(srcUrl);
    setSrcUrl(URL.createObjectURL(file));
  };

  useEffect(() => {
    if (!srcUrl || !canvasRef.current) return;
    const img = new window.Image();
    img.onload = async () => {
      const w = Math.max(40, Math.min(2000, Math.round(Number(widthPx) || img.naturalWidth)));
      const h = Math.max(20, Math.min(2000, Math.round(Number(heightPx) || img.naturalHeight)));
      const canvas = canvasRef.current!;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      // Fit signature preserving aspect ratio
      const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);

      if (cleanPaper) {
        const data = ctx.getImageData(0, 0, w, h);
        const px = data.data;
        for (let i = 0; i < px.length; i += 4) {
          const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
          if (lum >= threshold) {
            px[i] = 255;
            px[i + 1] = 255;
            px[i + 2] = 255;
          } else {
            // Slightly deepen ink for crisp readability
            px[i] = Math.max(0, px[i] * 0.72);
            px[i + 1] = Math.max(0, px[i + 1] * 0.72);
            px[i + 2] = Math.max(0, px[i + 2] * 0.72);
          }
        }
        ctx.putImageData(data, 0, 0);
      }

      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const targetKb = maxKb.trim() ? Number(maxKb) : null;

      let blob: Blob | null = null;
      if (format === 'jpg' && targetKb && Number.isFinite(targetKb) && targetKb > 0) {
        let low = 0.1;
        let high = 0.95;
        for (let step = 0; step < 7; step += 1) {
          const q = (low + high) / 2;
          const candidate = await new Promise<Blob | null>((r) => canvas.toBlob(r, mime, q));
          if (!candidate) break;
          if (candidate.size / 1024 <= targetKb) {
            blob = candidate;
            low = q;
          } else {
            high = q;
          }
        }
      }
      if (!blob) {
        blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, mime, 0.9));
      }
      if (blob) {
        setFinalKb(Number((blob.size / 1024).toFixed(1)));
        setDownloadUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob!);
        });
      }
    };
    img.src = srcUrl;
  }, [srcUrl, widthPx, heightPx, threshold, cleanPaper, format, maxKb]);

  return (
    <div className="hub-fade-in rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <PenTool className={`w-5 h-5 ${config.theme.accentTextClass}`} />
            Signature Resize (On-Device)
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            {config.signatureDefaults.note}
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${config.theme.primaryBtnClass}`}
        >
          <Upload className="w-3.5 h-3.5" />
          Upload signature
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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <label className="block text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Width (px)</span>
          <input
            type="number"
            min={40}
            max={2000}
            value={widthPx}
            onChange={(e) => setWidthPx(e.target.value)}
            className="w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold"
          />
        </label>
        <label className="block text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Height (px)</span>
          <input
            type="number"
            min={20}
            max={2000}
            value={heightPx}
            onChange={(e) => setHeightPx(e.target.value)}
            className="w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold"
          />
        </label>
        <label className="block text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Max KB (optional)</span>
          <input
            type="number"
            min={1}
            placeholder="Custom"
            value={maxKb}
            onChange={(e) => setMaxKb(e.target.value)}
            className="w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold"
          />
        </label>
        <label className="block text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Format</span>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as 'jpg' | 'png')}
            className="w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold"
          >
            <option value="jpg">JPG</option>
            <option value="png">PNG</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-5 text-xs">
        <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={cleanPaper}
            onChange={(e) => setCleanPaper(e.target.checked)}
          />
          Clean paper tint to white
        </label>
        {cleanPaper && (
          <label className="flex items-center gap-3 flex-1 min-w-[200px]">
            <span className="text-slate-500 dark:text-slate-400">Threshold: {threshold}</span>
            <input
              type="range"
              min={100}
              max={245}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="studio-slider flex-1"
            />
          </label>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 flex flex-col items-center gap-4">
        {srcUrl ? (
          <>
            <canvas
              ref={canvasRef}
              className="max-w-full h-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white shadow-xs"
            />
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              {finalKb !== null && (
                <span className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold tabular-nums">
                  Final size: {finalKb} KB
                </span>
              )}
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  download={`signature-${widthPx}x${heightPx}.${format}`}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold ${config.theme.primaryBtnClass}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {format.toUpperCase()}
                </a>
              )}
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-8">
            Upload a scan or phone photo of your signature on white paper. Processed strictly on
            your device.
          </p>
        )}
      </div>
    </div>
  );
};
