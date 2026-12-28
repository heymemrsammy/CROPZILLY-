import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FilePlus2,
  FileStack,
  FileText,
  Minimize2,
  Trash2,
  Upload
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { PDFDocument } from 'pdf-lib';
import { formatKbOrMb, type StudentCountryConfig } from '../../utils/studentHubConfigs';

interface HubPdfToolsProps {
  config: StudentCountryConfig;
}

type PdfMode = 'img-to-pdf' | 'merge' | 'compress';
type PageSizeOption = 'a4' | 'letter' | 'fit';

interface QueuedFile {
  id: string;
  file: File;
}

let nextQueueId = 1;

function makeId(): string {
  nextQueueId += 1;
  return `pdf-q-${Date.now()}-${nextQueueId}`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read image "${file.name}".`));
    };
    img.src = url;
  });
}

function imageToJpegDataUrl(img: HTMLImageElement): { dataUrl: string; width: number; height: number } {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.9),
    width: canvas.width,
    height: canvas.height
  };
}

export const HubPdfTools: React.FC<HubPdfToolsProps> = ({ config }) => {
  const [mode, setMode] = useState<PdfMode>('img-to-pdf');

  // Image to PDF state
  const [imgQueue, setImgQueue] = useState<QueuedFile[]>([]);
  const [pageSize, setPageSize] = useState<PageSizeOption>('a4');
  const [imgStatus, setImgStatus] = useState<string | null>(null);
  const [imgBusy, setImgBusy] = useState(false);

  // Merge PDF state
  const [mergeQueue, setMergeQueue] = useState<QueuedFile[]>([]);
  const [mergeStatus, setMergeStatus] = useState<string | null>(null);
  const [mergeBusy, setMergeBusy] = useState(false);

  // Compress PDF state
  const [compressFile, setCompressFile] = useState<File | null>(null);
  const [compressBusy, setCompressBusy] = useState(false);
  const [compressResult, setCompressResult] = useState<{
    originalBytes: number;
    compressedBytes: number;
    pageCount: number;
    note: string;
  } | null>(null);
  const [compressError, setCompressError] = useState<string | null>(null);

  const moveItem = (
    list: QueuedFile[],
    setter: React.Dispatch<React.SetStateAction<QueuedFile[]>>,
    index: number,
    dir: -1 | 1
  ) => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setter(copy);
  };

  const handleAddImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setImgQueue((prev) => [...prev, ...files.map((file) => ({ id: makeId(), file }))]);
    setImgStatus(null);
    e.target.value = '';
  };

  const handleExportImagesToPdf = async () => {
    if (imgQueue.length === 0) return;
    setImgBusy(true);
    setImgStatus(null);
    try {
      let doc: jsPDF | null = null;
      for (let i = 0; i < imgQueue.length; i += 1) {
        const img = await loadImageElement(imgQueue[i].file);
        const { dataUrl, width, height } = imageToJpegDataUrl(img);

        if (pageSize === 'fit') {
          const mmW = (width * 25.4) / 96;
          const mmH = (height * 25.4) / 96;
          const orientation = mmW > mmH ? 'landscape' : 'portrait';
          if (!doc) {
            doc = new jsPDF({ orientation, unit: 'mm', format: [mmW, mmH] });
          } else {
            doc.addPage([mmW, mmH], orientation);
          }
          doc.addImage(dataUrl, 'JPEG', 0, 0, mmW, mmH);
        } else {
          const isLandscape = width > height;
          const format = pageSize === 'letter' ? 'letter' : 'a4';
          if (!doc) {
            doc = new jsPDF({ orientation: isLandscape ? 'landscape' : 'portrait', unit: 'mm', format });
          } else {
            doc.addPage(format, isLandscape ? 'landscape' : 'portrait');
          }
          const pageW = doc.internal.pageSize.getWidth();
          const pageH = doc.internal.pageSize.getHeight();
          const margin = 10;
          const maxW = pageW - margin * 2;
          const maxH = pageH - margin * 2;
          const scale = Math.min(maxW / width, maxH / height);
          const drawW = width * scale;
          const drawH = height * scale;
          const offsetX = (pageW - drawW) / 2;
          const offsetY = (pageH - drawH) / 2;
          doc.addImage(dataUrl, 'JPEG', offsetX, offsetY, drawW, drawH);
        }
      }

      if (doc) {
        const blob = doc.output('blob');
        triggerBlobDownload(blob, `${config.slug}-images.pdf`);
        setImgStatus(`Saved ${imgQueue.length} page(s) · ${formatKbOrMb(blob.size)}`);
      }
    } catch (err) {
      setImgStatus(err instanceof Error ? err.message : 'Failed to build PDF.');
    } finally {
      setImgBusy(false);
    }
  };

  const handleAddMergePdfs = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setMergeQueue((prev) => [...prev, ...files.map((file) => ({ id: makeId(), file }))]);
    setMergeStatus(null);
    e.target.value = '';
  };

  const handleMergePdfs = async () => {
    if (mergeQueue.length < 2) return;
    setMergeBusy(true);
    setMergeStatus(null);
    try {
      const merged = await PDFDocument.create();
      let totalPages = 0;

      for (const item of mergeQueue) {
        const bytes = await item.file.arrayBuffer();
        const src = await PDFDocument.load(bytes);
        const indices = src.getPageIndices();
        const copiedPages = await merged.copyPages(src, indices);
        copiedPages.forEach((p) => merged.addPage(p));
        totalPages += copiedPages.length;
      }

      const mergedBytes = await merged.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(mergedBytes)], { type: 'application/pdf' });
      triggerBlobDownload(blob, `${config.slug}-merged.pdf`);
      setMergeStatus(`Merged ${mergeQueue.length} files (${totalPages} pages) · ${formatKbOrMb(blob.size)}`);
    } catch (err) {
      setMergeStatus(
        err instanceof Error
          ? `Could not merge PDF: ${err.message}`
          : 'Could not merge one of the PDF files (it may be password-protected).'
      );
    } finally {
      setMergeBusy(false);
    }
  };

  const handleCompressPdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setCompressFile(file);
    setCompressResult(null);
    setCompressError(null);
    e.target.value = '';
  };

  const handleCompressPdfRun = async () => {
    if (!compressFile) return;
    setCompressBusy(true);
    setCompressError(null);
    setCompressResult(null);
    try {
      const bytes = await compressFile.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      const pageCount = doc.getPageCount();
      const outBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
      const originalBytes = compressFile.size;
      const compressedBytes = outBytes.byteLength;
      const savedBytes = originalBytes - compressedBytes;
      const pct = originalBytes > 0 ? Math.round((savedBytes / originalBytes) * 100) : 0;

      const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
      const baseName = compressFile.name.replace(/\.pdf$/i, '') || 'document';
      triggerBlobDownload(blob, `${baseName}-repacked.pdf`);

      const note =
        savedBytes > 0
          ? `Reduced by ${pct}% (${formatKbOrMb(savedBytes)} saved) using on-device object-stream compression.`
          : 'This PDF is already tightly compressed or image-heavy. Browser-only stream compression preserves sharpness without re-encoding embedded scans.';

      setCompressResult({ originalBytes, compressedBytes, pageCount, note });
    } catch (err) {
      setCompressError(
        err instanceof Error
          ? `Could not read PDF: ${err.message}`
          : 'Could not compress this PDF (it may be password-protected or damaged).'
      );
    } finally {
      setCompressBusy(false);
    }
  };

  return (
    <div className="hub-fade-in rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
            <FileText className={`w-5 h-5 ${config.theme.accentTextClass}`} />
          </span>
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              PDF Tools
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Convert images to PDF, merge multiple PDFs, or repack a PDF using object streams.
              All files stay on your device.
            </p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-xl border text-[11px] font-semibold shrink-0 self-start ${config.theme.accentBadgeClass}`}>
          On-device only
        </span>
      </div>

      {/* Sub-mode switcher */}
      <div
        role="tablist"
        aria-label="PDF tool mode"
        className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-4"
      >
        {(
          [
            { id: 'img-to-pdf', label: 'Image to PDF', icon: FilePlus2 },
            { id: 'merge', label: 'Merge PDFs', icon: FileStack },
            { id: 'compress', label: 'Compress PDF', icon: Minimize2 }
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                active
                  ? `${config.theme.activeNavClass} border-transparent`
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Mode 1: Image to PDF */}
      {mode === 'img-to-pdf' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Add Images (JPG, PNG, WebP)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/bmp"
                multiple
                onChange={handleAddImages}
                className="hidden"
              />
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Page size</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as PageSizeOption)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                <option value="fit">Fit to image</option>
              </select>
            </label>
          </div>

          {imgQueue.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Select one or more images to combine them into a single PDF file.
            </div>
          ) : (
            <ul className="space-y-2">
              {imgQueue.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {idx + 1}. {item.file.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatKbOrMb(item.file.size)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(imgQueue, setImgQueue, idx, -1)}
                      aria-label={`Move ${item.file.name} up`}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === imgQueue.length - 1}
                      onClick={() => moveItem(imgQueue, setImgQueue, idx, 1)}
                      aria-label={`Move ${item.file.name} down`}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setImgQueue((prev) => prev.filter((x) => x.id !== item.id))}
                      aria-label={`Remove ${item.file.name}`}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={imgQueue.length === 0 || imgBusy}
              onClick={handleExportImagesToPdf}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${config.theme.primaryBtnClass}`}
            >
              <Download className="w-4 h-4" />
              {imgBusy ? 'Creating PDF...' : 'Download PDF'}
            </button>
            {imgStatus && (
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {imgStatus}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Mode 2: Merge PDFs */}
      {mode === 'merge' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Add PDF Files</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                onChange={handleAddMergePdfs}
                className="hidden"
              />
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Select at least 2 PDF files and arrange them in the order you want.
            </span>
          </div>

          {mergeQueue.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No PDFs added yet. All merging runs locally using your browser memory.
            </div>
          ) : (
            <ul className="space-y-2">
              {mergeQueue.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {idx + 1}. {item.file.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatKbOrMb(item.file.size)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(mergeQueue, setMergeQueue, idx, -1)}
                      aria-label={`Move ${item.file.name} up`}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === mergeQueue.length - 1}
                      onClick={() => moveItem(mergeQueue, setMergeQueue, idx, 1)}
                      aria-label={`Move ${item.file.name} down`}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMergeQueue((prev) => prev.filter((x) => x.id !== item.id))}
                      aria-label={`Remove ${item.file.name}`}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={mergeQueue.length < 2 || mergeBusy}
              onClick={handleMergePdfs}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${config.theme.primaryBtnClass}`}
            >
              <Download className="w-4 h-4" />
              {mergeBusy ? 'Merging PDFs...' : 'Merge & Download PDF'}
            </button>
            {mergeStatus && (
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {mergeStatus}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Mode 3: Compress PDF */}
      {mode === 'compress' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{compressFile ? 'Choose another PDF' : 'Choose PDF to compress'}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleCompressPdfSelect}
                className="hidden"
              />
            </label>
            {compressFile && (
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {compressFile.name} · {formatKbOrMb(compressFile.size)}
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Re-saves PDF object streams directly inside your browser without uploading files or
            blurring text. Best for text-heavy or unoptimized PDFs.
          </p>

          <div>
            <button
              type="button"
              disabled={!compressFile || compressBusy}
              onClick={handleCompressPdfRun}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${config.theme.primaryBtnClass}`}
            >
              <Download className="w-4 h-4" />
              {compressBusy ? 'Compressing...' : 'Compress & Download PDF'}
            </button>
          </div>

          {compressError && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-800 dark:text-rose-200">
              {compressError}
            </div>
          )}

          {compressResult && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-4 font-semibold text-slate-900 dark:text-white">
                <span>Pages: {compressResult.pageCount}</span>
                <span>Before: {formatKbOrMb(compressResult.originalBytes)}</span>
                <span>After: {formatKbOrMb(compressResult.compressedBytes)}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {compressResult.note}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
