import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Download,
  FileArchive,
  FileImage,
  FileText,
  FolderArchive,
  Plus,
  Printer,
  RotateCcw,
  Shield,
  Square,
  Trash2,
  Upload,
  Users
} from 'lucide-react';
import { loadImageWithExifFix, renderComposedPhoto, exportPhotoWithPreset } from '../utils/imageUtils';
import {
  SAUDI_PHOTO_PRESETS,
  type SaudiPhotoPresetId,
  type SaudiUiLang
} from '../utils/saudiPhotoPresets';
import {
  buildCombinedDocumentsPdf,
  createZipArchive,
  dataUrlToBytes,
  getDefaultSaudiChecklist,
  loadSaudiChecklist,
  resizeScanOnDevice,
  sanitizeArchiveFilename,
  saveSaudiChecklist,
  type BundleDocumentItem,
  type SaudiChecklistItem
} from '../utils/saudiDocumentTools';
import { resolveOutputDimensions } from '../utils/photoSizes';

type TravellerToolTab = 'passport_scan' | 'pdf_bundle' | 'checklist' | 'family_zip';

interface FamilyPilgrimEntry {
  id: string;
  name: string;
  presetId: SaudiPhotoPresetId;
  useLegacyNusuk: boolean;
  imgEl: HTMLImageElement;
  thumbUrl: string;
}

interface SaudiTravellerToolsProps {
  lang: SaudiUiLang;
  activeStudioCanvas: HTMLCanvasElement | null;
  onOpenPrintStudio: () => void;
}

export const SaudiTravellerTools: React.FC<SaudiTravellerToolsProps> = ({
  lang,
  activeStudioCanvas,
  onOpenPrintStudio
}) => {
  const isAr = lang === 'ar';
  const [activeTab, setActiveTab] = useState<TravellerToolTab>('passport_scan');

  // 1. Passport scan resizer state (on-device only)
  const [scanImg, setScanImg] = useState<HTMLImageElement | null>(null);
  const [scanOrigDims, setScanOrigDims] = useState<{ w: number; h: number } | null>(null);
  const [scanW, setScanW] = useState(1200);
  const [scanH, setScanH] = useState(850);
  const [scanKeepRatio, setScanKeepRatio] = useState(true);
  const [scanTargetKb, setScanTargetKb] = useState(250);
  const [scanOutput, setScanOutput] = useState<{ dataUrl: string; sizeBytes: number; width: number; height: number } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // 2. Combine Passport, Photo & Certificates into one PDF state
  const [bundleDocs, setBundleDocs] = useState<BundleDocumentItem[]>([]);
  const [bundleDocType, setBundleDocType] = useState<'Passport Scan' | 'Portrait Photo' | 'Certificate / Record'>('Passport Scan');

  // 3. Editable Document Checklist state (clearly marked not official)
  const [checklist, setChecklist] = useState<SaudiChecklistItem[]>(
    () => loadSaudiChecklist() ?? getDefaultSaudiChecklist(lang)
  );
  const [newChecklistText, setNewChecklistText] = useState('');

  // 4. Family mode: several pilgrims, ZIP with clear file names
  const [pilgrims, setPilgrims] = useState<FamilyPilgrimEntry[]>([]);
  const [nextPilgrimName, setNextPilgrimName] = useState('');
  const [nextPilgrimPreset, setNextPilgrimPreset] = useState<SaudiPhotoPresetId>('nusuk_hajj_umrah');
  const [nextPilgrimLegacyNusuk, setNextPilgrimLegacyNusuk] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipStatus, setZipStatus] = useState<string | null>(null);

  useEffect(() => {
    saveSaudiChecklist(checklist);
  }, [checklist]);

  useEffect(() => {
    if (!scanImg) return;
    let cancelled = false;
    resizeScanOnDevice(scanImg, scanW, scanH, scanTargetKb)
      .then((res) => {
        if (!cancelled) {
          setScanOutput(res);
          setScanError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setScanError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [scanImg, scanW, scanH, scanTargetKb]);

  const handleUploadPassportScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImageWithExifFix(file);
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      setScanImg(img);
      setScanOrigDims({ w, h });
      const scale = w > 1400 ? 1400 / w : 1;
      setScanW(Math.round(w * scale));
      setScanH(Math.round(h * scale));
      setScanError(null);
    } catch {
      setScanError(isAr ? 'تعذرت قراءة ملف الصورة.' : 'Could not read that scan image file.');
    }
  };

  const handleScanWidthChange = (nextW: number) => {
    const safeW = Math.max(100, Math.min(4000, Math.round(nextW || 100)));
    setScanW(safeW);
    if (scanKeepRatio && scanOrigDims && scanOrigDims.w > 0) {
      setScanH(Math.max(100, Math.round((safeW * scanOrigDims.h) / scanOrigDims.w)));
    }
  };

  const handleScanHeightChange = (nextH: number) => {
    const safeH = Math.max(100, Math.min(4000, Math.round(nextH || 100)));
    setScanH(safeH);
    if (scanKeepRatio && scanOrigDims && scanOrigDims.h > 0) {
      setScanW(Math.max(100, Math.round((safeH * scanOrigDims.w) / scanOrigDims.h)));
    }
  };

  const handleDownloadResizedScan = () => {
    if (!scanOutput) return;
    const link = document.createElement('a');
    link.href = scanOutput.dataUrl;
    link.download = `saudi-passport-scan-${scanOutput.width}x${scanOutput.height}-${Math.round(scanOutput.sizeBytes / 1024)}kb.jpg`;
    link.click();
  };

  const handleAddBundleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    for (const file of files) {
      try {
        const img = await loadImageWithExifFix(file);
        const w = Math.min(1800, img.naturalWidth || img.width);
        const h = Math.round(((img.naturalHeight || img.height) * w) / Math.max(1, img.naturalWidth || img.width));
        const res = await resizeScanOnDevice(img, w, h, 700);
        setBundleDocs((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            label: `${bundleDocType}: ${file.name.replace(/\.[^.]+$/, '')}`,
            width: res.width,
            height: res.height,
            dataUrl: res.dataUrl
          }
        ]);
      } catch {
        /* skip unreadable file */
      }
    }
  };

  const handleUseStudioPhotoInBundle = () => {
    if (!activeStudioCanvas) return;
    const dataUrl = activeStudioCanvas.toDataURL('image/jpeg', 0.92);
    setBundleDocs((prev) => [
      ...prev,
      {
        id: `studio-${Date.now()}`,
        label: isAr ? 'الصورة الشخصية (من الاستوديو)' : 'Portrait Photo (from Studio)',
        width: activeStudioCanvas.width,
        height: activeStudioCanvas.height,
        dataUrl
      }
    ]);
  };

  const moveBundleItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= bundleDocs.length) return;
    setBundleDocs((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleAddPilgrimUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    for (const file of files) {
      try {
        const img = await loadImageWithExifFix(file);
        const canvas = document.createElement('canvas');
        canvas.width = 96;
        canvas.height = 96;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 96, 96);
        }
        const defaultName =
          nextPilgrimName.trim() ||
          file.name.replace(/\.[^.]+$/, '') ||
          `pilgrim-${pilgrims.length + 1}`;
        setPilgrims((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: defaultName,
            presetId: nextPilgrimPreset,
            useLegacyNusuk: nextPilgrimLegacyNusuk,
            imgEl: img,
            thumbUrl: canvas.toDataURL('image/jpeg', 0.7)
          }
        ]);
        setNextPilgrimName('');
        setZipStatus(null);
      } catch {
        /* ignore invalid file */
      }
    }
  };

  const handleExportFamilyZip = async () => {
    if (pilgrims.length === 0 || zipBusy) return;
    setZipBusy(true);
    setZipStatus(null);
    try {
      const entries: { filename: string; data: Uint8Array }[] = [];
      for (let i = 0; i < pilgrims.length; i++) {
        const p = pilgrims[i];
        const preset =
          SAUDI_PHOTO_PRESETS.find((item) => item.id === p.presetId) ?? SAUDI_PHOTO_PRESETS[0];

        let targetW = 480;
        let targetH = 640;
        let targetKb = preset.defaultTargetKb;

        if (p.presetId === 'nusuk_hajj_umrah' && p.useLegacyNusuk) {
          targetW = 200;
          targetH = 200;
          targetKb = 16;
        } else {
          const dims = resolveOutputDimensions(
            preset.presetSizeId,
            p.imgEl.naturalWidth || p.imgEl.width,
            p.imgEl.naturalHeight || p.imgEl.height,
            preset.defaultCustomWidth ?? 200,
            preset.defaultCustomHeight ?? 200,
            preset.defaultCustomUnit ?? 'px'
          );
          targetW = dims.widthPx;
          targetH = dims.heightPx;
        }

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = p.imgEl.naturalWidth || p.imgEl.width;
        srcCanvas.height = p.imgEl.naturalHeight || p.imgEl.height;
        const sCtx = srcCanvas.getContext('2d');
        if (sCtx) {
          sCtx.drawImage(p.imgEl, 0, 0);
        }

        const composed = renderComposedPhoto(
          srcCanvas,
          'white',
          '#FFFFFF',
          { centerX: 0.5, centerY: 0.45, zoom: 1.0, rotation: 0 },
          targetW,
          targetH,
          true
        );

        const dlPreset = p.presetId === 'iqama_print' || p.presetId === 'embassy_visa_print' ? 'std_jpg' : 'custom_kb';
        const exported = await exportPhotoWithPreset(composed, dlPreset, targetKb);
        const idxPrefix = String(i + 1).padStart(2, '0');
        const safeName = sanitizeArchiveFilename(p.name, `pilgrim-${i + 1}`);
        const modeSlug = p.presetId === 'nusuk_hajj_umrah' && p.useLegacyNusuk ? 'nusuk-200x200' : p.presetId;
        const filename = `${idxPrefix}_${safeName}_${modeSlug}_${exported.width}x${exported.height}.jpg`;
        entries.push({ filename, data: dataUrlToBytes(exported.dataUrl) });
      }

      const zipBytes = createZipArchive(entries);
      const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `saudi-family-pilgrims-${entries.length}.zip`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setZipStatus(
        isAr
          ? `تم إنشاء ملف ZIP محلي لـ ${entries.length} أفراد بأسماء واضحة.`
          : `Created local ZIP with ${entries.length} named pilgrim JPEG files.`
      );
    } finally {
      setZipBusy(false);
    }
  };

  const tabs: { id: TravellerToolTab; label: string; labelAr: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'passport_scan', label: 'Passport Scan Resizer', labelAr: 'تصغير مسح الجواز', icon: FileImage },
    { id: 'pdf_bundle', label: 'Combine to One PDF', labelAr: 'دمج المستندات في PDF', icon: FileText },
    { id: 'checklist', label: 'Document Checklist', labelAr: 'قائمة المستندات', icon: CheckSquare },
    { id: 'family_zip', label: 'Family Mode (ZIP)', labelAr: 'وضع العائلة (ZIP)', icon: FolderArchive }
  ];

  return (
    <section
      dir={isAr ? 'rtl' : 'ltr'}
      data-testid="saudi-traveller-tools"
      className="max-w-[1180px] mx-auto px-4 sm:px-6 pb-8 saudi-section-fade"
    >
      <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-emerald-100 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0b4631] text-amber-300 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isAr
                  ? 'أدوات المسافر والطالب (تعمل على جهازك فقط — لا رفع سحابي)'
                  : 'Traveller & Student Tools (On-Device Only — Never Cloud)'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isAr
                  ? 'تصغير صفحة الجواز، دمج الجواز والصورة والشهادات في PDF واحد، قائمة مهام شخصية، وتصدير ملف ZIP للعائلة.'
                  : 'Resize passport scans, combine passport + portrait + certificates into one A4 PDF, track your personal checklist, and pack family ZIPs locally.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPrintStudio}
            className="saudi-cta-animated px-3.5 py-2 rounded-xl bg-[#0b4631] hover:bg-[#0f5b40] border border-amber-300/45 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5 text-amber-300" />
            {isAr ? 'فتح استوديو الطباعة (4×6 / A4)' : 'Print Studio (40×60 / 2×2)'}
          </button>
        </div>

        {/* Tool Tabs */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`saudi-tool-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#0b4631] text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isAr ? tab.labelAr : tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {/* TAB 1: Passport Scan Resizer */}
          {activeTab === 'passport_scan' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-5 items-start">
              <div className="space-y-3">
                <label className="block border-2 border-dashed border-emerald-300 dark:border-emerald-800 rounded-xl p-5 text-center cursor-pointer hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-colors">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleUploadPassportScan}
                    className="hidden"
                  />
                  <Upload className="w-6 h-6 text-[#0b4631] dark:text-emerald-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {isAr ? 'اختر مسح صفحة الجواز من جهازك' : 'Choose Passport Bio-Page Scan'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {isAr ? 'يُعالج داخل المتصفح فقط' : 'Processed locally inside browser canvas'}
                  </p>
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="text-xs">
                    <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      {isAr ? 'العرض (بكسل)' : 'Width (px)'}
                    </span>
                    <input
                      type="number"
                      min={100}
                      max={4000}
                      value={scanW}
                      onChange={(e) => handleScanWidthChange(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      {isAr ? 'الارتفاع (بكسل)' : 'Height (px)'}
                    </span>
                    <input
                      type="number"
                      min={100}
                      max={4000}
                      value={scanH}
                      onChange={(e) => handleScanHeightChange(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={scanKeepRatio}
                    onChange={(e) => setScanKeepRatio(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700"
                  />
                  <span>{isAr ? 'حفظ نسبة العرض للارتفاع' : 'Keep original aspect ratio'}</span>
                </label>

                <label className="block text-xs">
                  <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    <span>{isAr ? 'الحد الأقصى للحجم (ك.ب)' : 'Target Max KB'}</span>
                    <span className="font-mono text-emerald-700 dark:text-emerald-300">{scanTargetKb} KB</span>
                  </span>
                  <input
                    type="range"
                    min={30}
                    max={2000}
                    step={10}
                    value={scanTargetKb}
                    onChange={(e) => setScanTargetKb(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3">
                {scanError && (
                  <p className="text-xs text-red-600 dark:text-red-400 font-medium">{scanError}</p>
                )}
                {scanOutput ? (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {isAr ? 'معاينة النتيجة المحلية' : 'Local Scan Output'}
                      </span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-300">
                        {scanOutput.width}×{scanOutput.height} px • {(scanOutput.sizeBytes / 1024).toFixed(1)} KB
                      </span>
                    </div>
                    <img
                      src={scanOutput.dataUrl}
                      alt="Resized passport scan preview"
                      className="max-h-48 mx-auto rounded-lg border border-slate-200 dark:border-slate-700 object-contain"
                    />
                    <button
                      type="button"
                      onClick={handleDownloadResizedScan}
                      className="w-full py-2 px-4 rounded-xl bg-[#0b4631] hover:bg-[#0f5b40] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-300" />
                      {isAr ? 'تنزيل صفحة الجواز المصغّرة (JPG)' : 'Download Resized Passport Scan (JPG)'}
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                    {isAr
                      ? 'ارفع صورة مسح الجواز لضبط الأبعاد بالبكسل والكيلوبايت فوراً دون رفع سحابي.'
                      : 'Upload a passport scan image to resize pixels and compress under a custom KB limit strictly inside your browser.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Combine Passport, Photo & Certificates into One PDF */}
          {activeTab === 'pdf_bundle' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Document label type"
                  value={bundleDocType}
                  onChange={(e) => setBundleDocType(e.target.value as typeof bundleDocType)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                >
                  <option value="Passport Scan">{isAr ? 'صفحة الجواز' : 'Passport Scan'}</option>
                  <option value="Portrait Photo">{isAr ? 'الصورة الشخصية' : 'Portrait Photo'}</option>
                  <option value="Certificate / Record">{isAr ? 'شهادة / مستند' : 'Certificate / Record'}</option>
                </select>

                <label className="px-3.5 py-2 rounded-lg bg-[#0b4631] hover:bg-[#0f5b40] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isAr ? 'إضافة صور مستندات' : 'Add Document Images'}</span>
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
                    onClick={handleUseStudioPhotoInBundle}
                    className="px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 text-xs font-semibold"
                  >
                    {isAr ? '+ إدراج صورة الاستوديو الحالية' : '+ Add Current Studio Portrait'}
                  </button>
                )}

                <button
                  type="button"
                  disabled={bundleDocs.length === 0}
                  onClick={() => buildCombinedDocumentsPdf(bundleDocs, 'saudi-application-bundle.pdf')}
                  className="ms-auto px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? `تصدير ملف PDF واحد (${bundleDocs.length} صفحات)`
                      : `Combine & Download PDF (${bundleDocs.length} pages)`}
                  </span>
                </button>
              </div>

              {bundleDocs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'أضف مسح الجواز والصورة الشخصية والشهادات لترتيبها ودمجها في ملف PDF واحد حجم A4 على جهازك.'
                    : 'Add your passport scan, portrait photo, vaccination records, and academic certificates to combine them cleanly onto A4 PDF pages on-device.'}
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
                        <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                          {idx + 1}. {doc.label}
                        </p>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {doc.width}×{doc.height} px
                        </p>
                        <div className="flex items-center gap-1 mt-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveBundleItem(idx, -1)}
                            className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30"
                            aria-label="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === bundleDocs.length - 1}
                            onClick={() => moveBundleItem(idx, 1)}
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

          {/* TAB 3: Editable Document Checklist (Not Official) */}
          {activeTab === 'checklist' && (
            <div className="space-y-3" data-testid="saudi-checklist-panel">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1">
                  {isAr
                    ? 'قائمة شخصية قابلة للتعديل (ليست قائمة رسمية — راجع بوابتك قبل التقديم)'
                    : 'Personal editable checklist (not official — verify rules with your visa, Hajj, or university portal)'}
                </span>
                <button
                  type="button"
                  onClick={() => setChecklist(getDefaultSaudiChecklist(lang))}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'استعادة القائمة الافتراضية' : 'Reset Defaults'}</span>
                </button>
              </div>

              <div className="space-y-2">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setChecklist((prev) =>
                          prev.map((x) => (x.id === item.id ? { ...x, checked: !x.checked } : x))
                        )
                      }
                      aria-label={item.text}
                      className="text-emerald-700 dark:text-emerald-400 shrink-0"
                    >
                      {item.checked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                    </button>
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) =>
                        setChecklist((prev) =>
                          prev.map((x) => (x.id === item.id ? { ...x, text: e.target.value } : x))
                        )
                      }
                      className={`flex-1 bg-transparent text-xs font-medium outline-none ${
                        item.checked ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setChecklist((prev) => prev.filter((x) => x.id !== item.id))}
                      aria-label="Delete item"
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newChecklistText.trim();
                  if (!trimmed) return;
                  setChecklist((prev) => [
                    ...prev,
                    { id: `custom-${Date.now()}`, text: trimmed, checked: false }
                  ]);
                  setNewChecklistText('');
                }}
                className="flex gap-2 pt-1"
              >
                <input
                  type="text"
                  value={newChecklistText}
                  onChange={(e) => setNewChecklistText(e.target.value)}
                  placeholder={isAr ? 'أضف مستنداً أو ملاحظة...' : 'Add document item to checklist...'}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-[#0b4631] hover:bg-[#0f5b40] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة' : 'Add'}</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: Family Mode (Several Pilgrims, Clear Filenames ZIP) */}
          {activeTab === 'family_zip' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 flex flex-wrap items-center gap-2.5">
                <Users className="w-4 h-4 text-[#0b4631] dark:text-emerald-400 shrink-0" />
                <input
                  type="text"
                  value={nextPilgrimName}
                  onChange={(e) => setNextPilgrimName(e.target.value)}
                  placeholder={isAr ? 'اسم الفرد (مثلاً: ahmed-father)' : 'Pilgrim label (e.g. ahmed-father)'}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs w-44 sm:w-52"
                />
                <select
                  aria-label="Family pilgrim preset"
                  value={nextPilgrimPreset}
                  onChange={(e) => setNextPilgrimPreset(e.target.value as SaudiPhotoPresetId)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                >
                  {SAUDI_PHOTO_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {isAr ? p.labelAr : p.label}
                    </option>
                  ))}
                </select>
                {nextPilgrimPreset === 'nusuk_hajj_umrah' && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={nextPilgrimLegacyNusuk}
                      onChange={(e) => setNextPilgrimLegacyNusuk(e.target.checked)}
                    />
                    <span>{isAr ? 'الوضع القديم 200×200 (18 ك.ب)' : 'Old 200×200 ≤18 KB'}</span>
                  </label>
                )}

                <label className="px-3.5 py-1.5 rounded-lg bg-[#0b4631] hover:bg-[#0f5b40] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isAr ? 'رفع صورة معتمر' : 'Add Pilgrim Photo(s)'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleAddPilgrimUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  disabled={pilgrims.length === 0 || zipBusy}
                  onClick={handleExportFamilyZip}
                  className="ms-auto px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <FileArchive className="w-3.5 h-3.5" />
                  <span>
                    {zipBusy
                      ? isAr
                        ? 'جارٍ التجهيز...'
                        : 'Packing ZIP...'
                      : isAr
                      ? `تنزيل ملف ZIP للعائلة (${pilgrims.length})`
                      : `Download Family ZIP (${pilgrims.length})`}
                  </span>
                </button>
              </div>

              {zipStatus && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{zipStatus}</p>
              )}

              {pilgrims.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'أضف صور عدة أفراد أو معتمرين واختر لكل صورة مقاسها، ثم نزّلها معاً في ملف ZIP بأسماء مرتبة محلياً على جهازك.'
                    : 'Add multiple family members or pilgrims with clear names and presets, then download all resized JPEGs together in one on-device ZIP archive.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {pilgrims.map((p, i) => {
                    const preset = SAUDI_PHOTO_PRESETS.find((x) => x.id === p.presetId);
                    const safeSlug = sanitizeArchiveFilename(p.name, `pilgrim-${i + 1}`);
                    return (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 flex items-center gap-3"
                      >
                        <img
                          src={p.thumbUrl}
                          alt={p.name}
                          className="w-12 h-14 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) =>
                              setPilgrims((prev) =>
                                prev.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x))
                              )
                            }
                            className="w-full text-xs font-bold text-slate-900 dark:text-white bg-transparent border-b border-transparent focus:border-emerald-500 outline-none"
                          />
                          <p className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 truncate mt-0.5">
                            {String(i + 1).padStart(2, '0')}_{safeSlug}.jpg •{' '}
                            {isAr ? preset?.shortLabelAr : preset?.shortLabel}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPilgrims((prev) => prev.filter((x) => x.id !== p.id))}
                          aria-label="Remove pilgrim"
                          className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
