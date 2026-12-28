import React, { useEffect, useRef, useState } from 'react';
import { Download, IdCard, ShieldAlert, Upload } from 'lucide-react';
import { formatKbOrMb, type StudentCountryConfig } from '../../utils/studentHubConfigs';

interface HubStudentIdToolProps {
  config: StudentCountryConfig;
}

const CARD_WIDTH = 856;
const CARD_HEIGHT = 540;

const ACCENT_OPTIONS = [
  { id: 'blue', label: 'Navy Blue', header: '#0f2a57', bar: '#2563eb' },
  { id: 'teal', label: 'Deep Teal', header: '#0b3d3a', bar: '#0d9488' },
  { id: 'slate', label: 'Slate', header: '#1e293b', bar: '#475569' },
  { id: 'indigo', label: 'Indigo', header: '#1e1b4b', bar: '#4f46e5' }
] as const;

type AccentId = (typeof ACCENT_OPTIONS)[number]['id'];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export const HubStudentIdTool: React.FC<HubStudentIdToolProps> = ({ config }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [portraitImg, setPortraitImg] = useState<HTMLImageElement | null>(null);
  const [studentName, setStudentName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [idLabel, setIdLabel] = useState('');
  const [termText, setTermText] = useState('');
  const [accentId, setAccentId] = useState<AccentId>('blue');
  const [outputInfo, setOutputInfo] = useState<string | null>(null);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setPortraitImg(img);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const accent = ACCENT_OPTIONS.find((a) => a.id === accentId) ?? ACCENT_OPTIONS[0];

    ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Base card background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Subtle top header band
    ctx.fillStyle = accent.header;
    ctx.fillRect(0, 0, CARD_WIDTH, 118);

    // Accent strip under header
    ctx.fillStyle = accent.bar;
    ctx.fillRect(0, 118, CARD_WIDTH, 10);

    // School title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    const title = schoolName.trim() || 'Student Card Mockup';
    ctx.fillText(title.slice(0, 32), 40, 56);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${config.shortName} · Personal Layout Preview`, 40, 92);

    // Non-removable UNOFFICIAL header badge
    drawRoundedRect(ctx, CARD_WIDTH - 222, 34, 182, 48, 12);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#d97706';
    ctx.stroke();

    ctx.fillStyle = '#92400e';
    ctx.font = '900 20px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UNOFFICIAL', CARD_WIDTH - 131, 59);
    ctx.textAlign = 'left';

    // Portrait frame (left side)
    const px = 44;
    const py = 166;
    const pw = 236;
    const ph = 294;
    ctx.save();
    drawRoundedRect(ctx, px, py, pw, ph, 16);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.clip();

    if (portraitImg) {
      const iw = portraitImg.naturalWidth || portraitImg.width;
      const ih = portraitImg.naturalHeight || portraitImg.height;
      const scale = Math.max(pw / iw, ph / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(portraitImg, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Upload Portrait', px + pw / 2, py + ph / 2 - 12);
      ctx.font = '400 15px system-ui, -apple-system, sans-serif';
      ctx.fillText('Centered preview', px + pw / 2, py + ph / 2 + 16);
      ctx.textAlign = 'left';
    }
    ctx.restore();

    drawRoundedRect(ctx, px, py, pw, ph, 16);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    // Right side text fields
    const tx = 318;
    ctx.fillStyle = '#64748b';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('STUDENT NAME', tx, 198);
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.fillText((studentName.trim() || 'Your Name').slice(0, 26), tx, 236);

    ctx.fillStyle = '#64748b';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('PROGRAM / ID NOTE', tx, 304);
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 24px system-ui, -apple-system, sans-serif';
    ctx.fillText((idLabel.trim() || 'Student ID Style Layout').slice(0, 32), tx, 338);

    if (termText.trim()) {
      ctx.fillStyle = '#64748b';
      ctx.font = '700 15px system-ui, -apple-system, sans-serif';
      ctx.fillText('TERM / YEAR', tx, 400);
      ctx.fillStyle = '#1e293b';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(termText.trim().slice(0, 28), tx, 434);
    }

    // Bottom disclaimer strip
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, CARD_HEIGHT - 48, CARD_WIDTH, 48);
    ctx.fillStyle = '#334155';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'UNOFFICIAL SAMPLE LAYOUT — NOT FOR EXAMS, GOVERNMENT, OR CAMPUS ENTRY',
      CARD_WIDTH / 2,
      CARD_HEIGHT - 23
    );
    ctx.textAlign = 'left';

    // Permanent diagonal watermark across card
    ctx.save();
    ctx.translate(CARD_WIDTH / 2, CARD_HEIGHT / 2 + 12);
    ctx.rotate(-0.34);
    ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
    ctx.font = '900 76px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UNOFFICIAL', 0, 0);
    ctx.restore();
  }, [portraitImg, studentName, schoolName, idLabel, termText, accentId, config.shortName]);

  const handleDownload = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const ext = format === 'png' ? 'png' : 'jpg';
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${config.slug}-unofficial-student-id.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setOutputInfo(`Downloaded ${ext.toUpperCase()} · ${formatKbOrMb(blob.size)}`);
      },
      mime,
      format === 'jpeg' ? 0.92 : undefined
    );
  };

  return (
    <div className="hub-fade-in rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
            <IdCard className={`w-5 h-5 ${config.theme.accentTextClass}`} />
          </span>
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Student ID Style Card
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Build a personal mockup card on your device. Every exported card includes a permanent
              &ldquo;UNOFFICIAL&rdquo; badge and watermark.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300 text-xs font-bold shrink-0 self-start">
          <ShieldAlert className="w-3.5 h-3.5" />
          Unofficial
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Live canvas preview */}
        <div className="xl:col-span-7 space-y-3">
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shadow-sm">
            <canvas
              ref={canvasRef}
              width={CARD_WIDTH}
              height={CARD_HEIGHT}
              aria-label="Unofficial student ID style card preview"
              className="w-full h-auto block"
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            The &ldquo;UNOFFICIAL&rdquo; label cannot be removed. Do not submit this mockup for
            exams, travel, or school verification.
          </p>
        </div>

        {/* Form controls */}
        <div className="xl:col-span-5 space-y-4">
          <label className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{portraitImg ? 'Replace portrait photo' : 'Upload portrait photo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelect}
              className="hidden"
            />
          </label>

          <label className="block space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <span>Student name</span>
            <input
              type="text"
              placeholder="e.g. Alex Rivera"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </label>

          <label className="block space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <span>School / college name</span>
            <input
              type="text"
              placeholder="e.g. State College"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>Program / ID label (optional)</span>
              <input
                type="text"
                placeholder="e.g. Study Group"
                value={idLabel}
                onChange={(e) => setIdLabel(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>Term / year (optional)</span>
              <input
                type="text"
                placeholder="Leave blank or enter"
                value={termText}
                onChange={(e) => setTermText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Card colour
            </span>
            <div className="flex flex-wrap gap-2">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAccentId(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                    accentId === opt.id
                      ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-cyan-300 dark:border-cyan-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: opt.header }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => handleDownload('png')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${config.theme.primaryBtnClass}`}
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={() => handleDownload('jpeg')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100"
            >
              <Download className="w-4 h-4" />
              Download JPG
            </button>
          </div>
          {outputInfo && (
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{outputInfo}</p>
          )}
        </div>
      </div>
    </div>
  );
};
