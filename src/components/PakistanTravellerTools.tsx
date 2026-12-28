import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Download,
  FileImage,
  FileText,
  Plus,
  Printer,
  Shield,
  Trash2,
  Upload
} from 'lucide-react';
import { loadImageWithExifFix } from '../utils/imageUtils';
import {
  cleanSignatureImage,
  generateCnicA4Canvas,
  buildPakistanCombinedPdf,
  type BundleDocumentItem
} from '../utils/pakistanDocumentTools';

type PakistanToolTab = 'kb_slider' | 'sig_cleaner' | 'cnic_a4' | 'pdf_bundle' | 'name_date_strip';

interface PakistanTravellerToolsProps {
  activeStudioCanvas: HTMLCanvasElement | null;
  onOpenPrintStudio: () => void;
}

export const PakistanTravellerTools: React.FC<PakistanTravellerToolsProps> = ({
  activeStudioCanvas,
  onOpenPrintStudio
}) => {
  const [activeTab, setActiveTab] = useState<PakistanToolTab>('kb_slider');

  // 1. KB slider state
  const [kbImg, setKbImg] = useState<HTMLImageElement | null>(null);
  const [targetKb, setTargetKb] = useState(28);
  const [kbOutput, setKbOutput] = useState<{ dataUrl: string; sizeBytes: number; width: number; height: number } | null>(null);
  const [kbBusy, setKbBusy] = useState(false);

  // 2. Signature cleaner state
  const [sigImg, setSigImg] = useState<HTMLImageElement | null>(null);
  const [sigThreshold, setSigThreshold] = useState(180);
  const [sigCleanCanvas, setSigCleanCanvas] = useState<HTMLCanvasElement | null>(null);

  // 3. CNIC A4 sheet state
  const [cnicFrontImg, setCnicFrontImg] = useState<HTMLImageElement | null>(null);
  const [cnicBackImg, setCnicBackImg] = useState<HTMLImageElement | null>(null);
  const [cnicFrontName, setCnicFrontName] = useState<string>('');
  const [cnicBackName, setCnicBackName] = useState<string>('');

  // 4. PDF bundle state
  const [bundleDocs, setBundleDocs] = useState<BundleDocumentItem[]>([]);
  const [bundleDocType, setBundleDocType] = useState<BundleDocumentItem['typeTag']>('Passport Scan');

  // 5. Name & date strip state
  const [stripImg, setStripImg] = useState<HTMLImageElement | null>(null);
  const [stripName, setStripName] = useState('Candidate Name');
  const [stripDate, setStripDate] = useState(() => new Date().toISOString().slice(0, 10));

  const handleUploadKbImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImageWithExifFix(file);
      setKbImg(img);
      compressToKbAsync(img, targetKb);
    } catch {
      // ignore
    }
  };

  const compressToKbAsync = async (img: HTMLImageElement, kb: number) => {
    setKbBusy(true);
    const canvas = document.createElement('canvas');
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (w > 1200 || h > 1200) {
      const scale = Math.min(1200 / w, 1200 / h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setKbBusy(false);
      return;
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    let low = 0.05;
    let high = 0.95;
    let bestUrl = canvas.toDataURL('image/jpeg', 0.8);
    let bestSize = Math.round(bestUrl.length * 0.75);

    for (let iter = 0; iter < 6; iter++) {
      const mid = (low + high) / 2;
      const url = canvas.toDataURL('image/jpeg', mid);
      const size = Math.round(url.length * 0.75);
      bestUrl = url;
      bestSize = size;
      const targetBytes = kb * 1024;
      if (size === targetBytes) break;
      if (size > targetBytes) {
        high = mid;
      } else {
        low = mid;
      }
    }

    setKbOutput({ dataUrl: bestUrl, sizeBytes: bestSize, width: w, height: h });
    setKbBusy(false);
  };

  const handleUploadSigImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImageWithExifFix(file);
      setSigImg(img);
      setSigCleanCanvas(cleanSignatureImage(img, sigThreshold));
    } catch {
      // ignore
    }
  };

  const handleThresholdChange = (val: number) => {
    setSigThreshold(val);
    if (sigImg) {
      setSigCleanCanvas(cleanSignatureImage(sigImg, val));
    }
  };

  const handleUploadCnicCard = async (side: 'front' | 'back', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImageWithExifFix(file);
      if (side === 'front') {
        setCnicFrontImg(img);
        setCnicFrontName(file.name);
      } else {
        setCnicBackImg(img);
        setCnicBackName(file.name);
      }
    } catch {
      // ignore
    }
  };

  const handleAddBundleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    for (const file of files) {
      try {
        const img = await loadImageWithExifFix(file);
        const w = Math.min(1600, img.naturalWidth || img.width);
        const h = Math.round(((img.naturalHeight || img.height) * w) / Math.max(1, img.naturalWidth || img.width));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
        }
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setBundleDocs((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            label: `${file.name.replace(/\.[^.]+$/, '')}`,
            typeTag: bundleDocType,
            dataUrl,
            width: w,
            height: h
          }
        ]);
      } catch {
        // skip
      }
    }
  };

  const handleUploadStripImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImageWithExifFix(file);
      setStripImg(img);
    } catch {
      // ignore
    }
  };

  const renderNameDateStripCanvas = (): HTMLCanvasElement | null => {
    if (!stripImg) return null;
    const w = stripImg.naturalWidth || stripImg.width;
    const h = stripImg.naturalHeight || stripImg.height;
    const stripH = Math.max(90, Math.round(h * 0.12));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h + stripH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Draw photo
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h + stripH);
    ctx.drawImage(stripImg, 0, 0, w, h);

    // Draw bottom strip background
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, h, w, stripH);

    // Draw text
    ctx.fillStyle = '#FFFFFF';
    const fontSize = Math.max(16, Math.round(stripH * 0.38));
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`Name: ${stripName}`, 24, h + stripH * 0.62);

    ctx.textAlign = 'right';
    ctx.fillText(`Date: ${stripDate}`, w - 24, h + stripH * 0.62);

    return canvas;
  };

  const tabs: { id: PakistanToolTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'kb_slider', label: 'KB Limit & Compressor', icon: FileImage },
    { id: 'sig_cleaner', label: 'Signature Cleaner', icon: FileText },
    { id: 'cnic_a4', label: 'CNIC Front & Back on A4', icon: Printer },
    { id: 'pdf_bundle', label: 'Documents to PDF', icon: FileText },
    { id: 'name_date_strip', label: 'Name & Date Strip', icon: CheckSquare }
  ];

  return (
    <section
      data-testid="pakistan-traveller-tools"
      className="max-w-[1180px] mx-auto px-4 sm:px-6 pb-10"
    >
      <div className="rounded-2xl border border-sky-200 dark:border-sky-900/60 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-sky-100 dark:border-sky-900/60 bg-sky-50/50 dark:bg-sky-950/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-sky-400 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Pakistan On-Device Candidate Utilities
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Strictly on-device processing: KB slider, signature cleaner, CNIC A4 sheet, multi-doc PDF bundle, and name/date strip.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPrintStudio}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-400/40 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-sky-400" />
            <span>Print Studio (35×45 mm / 4×6)</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`pak-tool-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-sky-300'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {/* TAB 1: KB Slider & Compressor */}
          {activeTab === 'kb_slider' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-5 items-start">
              <div className="space-y-3">
                <label className="block border-2 border-dashed border-sky-300 dark:border-sky-800 rounded-xl p-5 text-center cursor-pointer hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleUploadKbImage}
                    className="hidden"
                  />
                  <Upload className="w-6 h-6 text-sky-600 dark:text-sky-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Choose Photo for KB Compression
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    FPSC / PPSC under 25–30 KB or custom limit
                  </p>
                </label>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span>Target Max File Size</span>
                    <span className="font-mono text-sky-700 dark:text-sky-300">{targetKb} KB</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={500}
                    step={5}
                    value={targetKb}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTargetKb(val);
                      if (kbImg) compressToKbAsync(kbImg, val);
                    }}
                    className="studio-slider w-full"
                  />
                  <div className="flex gap-2 pt-1">
                    {[20, 25, 30, 50, 100, 250].map((kbVal) => (
                      <button
                        key={kbVal}
                        type="button"
                        onClick={() => {
                          setTargetKb(kbVal);
                          if (kbImg) compressToKbAsync(kbImg, kbVal);
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                          targetKb === kbVal
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {kbVal} KB
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3">
                {kbOutput ? (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        Compressed Output Preview
                      </span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-300 font-bold">
                        {(kbOutput.sizeBytes / 1024).toFixed(1)} KB (Target: ≤{targetKb} KB)
                      </span>
                    </div>
                    <img
                      src={kbOutput.dataUrl}
                      alt="Compressed preview"
                      className="max-h-48 mx-auto rounded-lg border border-slate-200 dark:border-slate-700 object-contain"
                    />
                    <button
                      type="button"
                      disabled={kbBusy}
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = kbOutput.dataUrl;
                        link.download = `pakistan-compressed-${Math.round(kbOutput.sizeBytes / 1024)}kb.jpg`;
                        link.click();
                      }}
                      className="w-full py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-sky-400" />
                      <span>Download Compressed JPG ({(kbOutput.sizeBytes / 1024).toFixed(1)} KB)</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-10 text-center">
                    Upload an image above to preview live KB compression strictly on-device.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Signature Cleaner */}
          {activeTab === 'sig_cleaner' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-5 items-start">
              <div className="space-y-3">
                <label className="block border-2 border-dashed border-sky-300 dark:border-sky-800 rounded-xl p-5 text-center cursor-pointer hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleUploadSigImage}
                    className="hidden"
                  />
                  <Upload className="w-6 h-6 text-sky-600 dark:text-sky-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Upload Signature Scan or Photo
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Whitens background and sharpens dark ink for exam portals
                  </p>
                </label>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span>Background Whiten Threshold</span>
                    <span className="font-mono text-sky-700 dark:text-sky-300">{sigThreshold}</span>
                  </div>
                  <input
                    type="range"
                    min={120}
                    max={230}
                    step={2}
                    value={sigThreshold}
                    onChange={(e) => handleThresholdChange(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Higher threshold turns off-white paper pure white while keeping pen ink dark.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3">
                {sigCleanCanvas ? (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">Cleaned Signature Output</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-300">
                        {sigCleanCanvas.width}×{sigCleanCanvas.height} px
                      </span>
                    </div>
                    <img
                      src={sigCleanCanvas.toDataURL('image/jpeg', 0.95)}
                      alt="Cleaned signature preview"
                      className="max-h-40 mx-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white object-contain p-2"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = sigCleanCanvas.toDataURL('image/jpeg', 0.95);
                        link.download = `pakistan-cleaned-signature-${Date.now()}.jpg`;
                        link.click();
                      }}
                      className="w-full py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-sky-400" />
                      <span>Download Cleaned Signature (JPG)</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-10 text-center">
                    Upload a signature photo taken with phone light to clean up paper shadows instantly.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: CNIC Front & Back on A4 */}
          {activeTab === 'cnic_a4' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block border-2 border-dashed border-sky-300 dark:border-sky-800 rounded-xl p-4 text-center cursor-pointer hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={(e) => handleUploadCnicCard('front', e)}
                    className="hidden"
                  />
                  <Upload className="w-5 h-5 text-sky-600 dark:text-sky-400 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {cnicFrontImg ? `Front: ${cnicFrontName}` : 'Upload CNIC Front Side'}
                  </p>
                  <p className="text-[10px] text-slate-500">Computer National Identity Card front</p>
                </label>

                <label className="block border-2 border-dashed border-sky-300 dark:border-sky-800 rounded-xl p-4 text-center cursor-pointer hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={(e) => handleUploadCnicCard('back', e)}
                    className="hidden"
                  />
                  <Upload className="w-5 h-5 text-sky-600 dark:text-sky-400 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {cnicBackImg ? `Back: ${cnicBackName}` : 'Upload CNIC Back Side'}
                  </p>
                  <p className="text-[10px] text-slate-500">Computer National Identity Card back</p>
                </label>
              </div>

              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Arranges front and back cards onto an A4 300 DPI layout for clean verification printing.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const canvas = generateCnicA4Canvas(cnicFrontImg, cnicBackImg);
                    const link = document.createElement('a');
                    link.href = canvas.toDataURL('image/jpeg', 0.95);
                    link.download = `cnic-front-back-a4-${Date.now()}.jpg`;
                    link.click();
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" />
                  <span>Download CNIC A4 Sheet (JPG)</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: Documents to PDF */}
          {activeTab === 'pdf_bundle' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Document type tag"
                  value={bundleDocType}
                  onChange={(e) => setBundleDocType(e.target.value as BundleDocumentItem['typeTag'])}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                >
                  <option value="Passport Scan">Passport Scan</option>
                  <option value="CNIC Front">CNIC Front</option>
                  <option value="CNIC Back">CNIC Back</option>
                  <option value="Portrait Photo">Portrait Photo</option>
                  <option value="Certificate / Record">Certificate / Record</option>
                </select>

                <label className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-3.5 h-3.5 text-sky-400" />
                  <span>Add Document Image(s)</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleAddBundleFile}
                    className="hidden"
                  />
                </label>

                {activeStudioCanvas && (
                  <button
                    type="button"
                    onClick={() => {
                      const dataUrl = activeStudioCanvas.toDataURL('image/jpeg', 0.92);
                      setBundleDocs((prev) => [
                        ...prev,
                        {
                          id: `studio-${Date.now()}`,
                          label: 'Current Studio Portrait',
                          typeTag: 'Portrait Photo',
                          dataUrl,
                          width: activeStudioCanvas.width,
                          height: activeStudioCanvas.height
                        }
                      ]);
                    }}
                    className="px-3 py-2 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200 text-xs font-semibold"
                  >
                    + Add Current Studio Photo
                  </button>
                )}

                <button
                  type="button"
                  disabled={bundleDocs.length === 0}
                  onClick={() => buildPakistanCombinedPdf(bundleDocs, 'Pakistan Application Document Bundle')}
                  className="ms-auto px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Download Combined PDF ({bundleDocs.length} Pages)</span>
                </button>
              </div>

              {bundleDocs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  Add passport scans, portrait photos, CNIC cards, and certificates to bundle them into a single A4 PDF.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {bundleDocs.map((doc, idx) => (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 flex items-center gap-3"
                    >
                      <img
                        src={doc.dataUrl}
                        alt={doc.label}
                        className="w-14 h-16 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 mb-1">
                          {doc.typeTag}
                        </span>
                        <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                          {idx + 1}. {doc.label}
                        </p>
                        <div className="flex items-center gap-1 mt-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const target = idx - 1;
                              setBundleDocs((prev) => {
                                const next = [...prev];
                                [next[idx], next[target]] = [next[target], next[idx]];
                                return next;
                              });
                            }}
                            className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                            aria-label="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === bundleDocs.length - 1}
                            onClick={() => {
                              const target = idx + 1;
                              setBundleDocs((prev) => {
                                const next = [...prev];
                                [next[idx], next[target]] = [next[target], next[idx]];
                                return next;
                              });
                            }}
                            className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                            aria-label="Move down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setBundleDocs((prev) => prev.filter((d) => d.id !== doc.id))}
                            className="p-1 rounded border border-red-200 dark:border-red-900 text-red-600 ms-auto"
                            aria-label="Remove page"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Name & Date Strip */}
          {activeTab === 'name_date_strip' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-5 items-start">
              <div className="space-y-3">
                <label className="block border-2 border-dashed border-sky-300 dark:border-sky-800 rounded-xl p-5 text-center cursor-pointer hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-colors">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleUploadStripImage}
                    className="hidden"
                  />
                  <Upload className="w-6 h-6 text-sky-600 dark:text-sky-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Upload Photo for Name & Date Strip
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Adds professional bottom banner with candidate name and date
                  </p>
                </label>

                <div className="space-y-2.5">
                  <label className="block text-xs">
                    <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">Candidate Full Name</span>
                    <input
                      type="text"
                      value={stripName}
                      onChange={(e) => setStripName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">Date Stamp</span>
                    <input
                      type="date"
                      value={stripDate}
                      onChange={(e) => setStripDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3">
                {stripImg ? (() => {
                  const canvas = renderNameDateStripCanvas();
                  const dataUrl = canvas ? canvas.toDataURL('image/jpeg', 0.95) : '';
                  return (
                    <>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">Name & Date Strip Preview</span>
                        <span className="font-mono text-emerald-700 dark:text-emerald-300">
                          {canvas?.width}×{canvas?.height} px
                        </span>
                      </div>
                      {dataUrl && (
                        <img
                          src={dataUrl}
                          alt="Name and date strip preview"
                          className="max-h-48 mx-auto rounded-lg border border-slate-200 dark:border-slate-700 object-contain"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!canvas) return;
                          const link = document.createElement('a');
                          link.href = canvas.toDataURL('image/jpeg', 0.95);
                          link.download = `pakistan-photo-named-${Date.now()}.jpg`;
                          link.click();
                        }}
                        className="w-full py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-sky-400" />
                        <span>Download Named Photo (JPG)</span>
                      </button>
                    </>
                  );
                })() : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-10 text-center">
                    Upload a candidate photo to attach a professional name and date strip at the bottom.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
