import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsPDF from 'jspdf';
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileImage,
  FileText,
  Grid3X3,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  SlidersHorizontal,
  Trash2,
  Undo2,
  UserPlus,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import type { PresetSizeId } from '../types';
import { loadImageWithExifFix } from '../utils/imageUtils';
import {
  CALIBRATION_SQUARE_MM,
  DEFAULT_NAME_DATE_STRIP_MM,
  DEFAULT_SHEET_GAP_MM,
  DEFAULT_SHEET_MARGIN_MM,
  PRINT_PAPER_SPECS,
  PRINT_PHOTO_PRESETS,
  clampCellToSheet,
  computeCalibrationSquareRect,
  computeCoverCropRect,
  computeMultiPageAutoLayout,
  computeNameDateStripHeightPx,
  loadPrintTemplates,
  mmToPx,
  resolvePaperDimensions,
  resolvePrintItemSizePx,
  rotateCell90,
  savePrintTemplates,
  snapValueToGrid,
  type PlacedPrintCell,
  type PrintCopyMode,
  type PrintLayoutPage,
  type PrintOrientation,
  type PrintPaperConfig,
  type PrintPaperId,
  type PrintPhotoBorderStyle,
  type PrintSizePresetId,
  type PrintStudioTemplate
} from '../utils/printStudioLayout';

interface PrintQueueItem {
  id: string;
  label: string;
  dateText: string;
  imageSource: HTMLCanvasElement | HTMLImageElement;
  thumbUrl: string;
  presetId: PrintSizePresetId;
  customWidthMm: number;
  customHeightMm: number;
  copyMode: PrintCopyMode;
  customCopies: number;
}

interface PrintSheetModalProps {
  open: boolean;
  photoCanvas: HTMLCanvasElement | null;
  initialPresetId?: PresetSizeId;
  initialPrintPresetId?: PrintSizePresetId;
  onClose: () => void;
}

interface RenderOptions {
  showCutLines: boolean;
  showCropMarks: boolean;
  borderStyle: PrintPhotoBorderStyle;
  borderWidthMm: number;
  showNameDate: boolean;
  defaultDateText: string;
}

type SidebarTab = 'layout' | 'marks' | 'save';
type MobilePane = 'controls' | 'preview';

const MAX_LAYOUT_HISTORY = 30;

function todayShortDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function mapInitialPreset(presetId?: PresetSizeId): PrintSizePresetId {
  if (presetId === 'stamp' || presetId === 'passport' || presetId === 'us_visa') {
    return presetId;
  }
  return 'passport';
}

function createCanvasThumb(source: HTMLCanvasElement | HTMLImageElement): string {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const srcW = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const rect = computeCoverCropRect(srcW, srcH, 96, 96);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 96, 96);
  ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, 96, 96);
  return c.toDataURL('image/jpeg', 0.8);
}

function clonePages(pages: PrintLayoutPage[]): PrintLayoutPage[] {
  return pages.map((p) => ({
    pageIndex: p.pageIndex,
    cells: p.cells.map((c) => ({ ...c }))
  }));
}

function drawCropMarks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  markLen: number,
  offset: number
) {
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();

  // Top-left
  ctx.moveTo(x - offset - markLen, y);
  ctx.lineTo(x - offset, y);
  ctx.moveTo(x, y - offset - markLen);
  ctx.lineTo(x, y - offset);

  // Top-right
  ctx.moveTo(x + w + offset, y);
  ctx.lineTo(x + w + offset + markLen, y);
  ctx.moveTo(x + w, y - offset - markLen);
  ctx.lineTo(x + w, y - offset);

  // Bottom-left
  ctx.moveTo(x - offset - markLen, y + h);
  ctx.lineTo(x - offset, y + h);
  ctx.moveTo(x, y + h + offset);
  ctx.lineTo(x, y + h + offset + markLen);

  // Bottom-right
  ctx.moveTo(x + w + offset, y + h);
  ctx.lineTo(x + w + offset + markLen, y + h);
  ctx.moveTo(x + w, y + h + offset);
  ctx.lineTo(x + w, y + h + offset + markLen);

  ctx.stroke();
  ctx.restore();
}

function renderPageToCanvas(
  page: PrintLayoutPage,
  sheetWidth: number,
  sheetHeight: number,
  itemsById: Map<string, PrintQueueItem>,
  opts: RenderOptions
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = sheetWidth;
  canvas.height = sheetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetWidth, sheetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const borderPx =
    opts.borderStyle === 'none' || opts.borderWidthMm <= 0
      ? 0
      : Math.max(1, mmToPx(opts.borderWidthMm));
  const markLen = mmToPx(2.2);
  const markOffset = mmToPx(0.8);

  for (const cell of page.cells) {
    const item = itemsById.get(cell.itemId);
    if (!item) continue;
    const src = item.imageSource;
    const srcW = src instanceof HTMLImageElement ? src.naturalWidth || src.width : src.width;
    const srcH = src instanceof HTMLImageElement ? src.naturalHeight || src.height : src.height;

    const photoAreaW = cell.width;
    const photoAreaH = Math.max(1, cell.height - cell.stripHeight);

    // Draw photo at exact 300 DPI dimensions rotated around its own center (NEVER stretched or shrunk)
    ctx.save();
    ctx.translate(cell.x + photoAreaW / 2, cell.y + photoAreaH / 2);
    if (cell.rotation !== 0) {
      ctx.rotate((cell.rotation * Math.PI) / 180);
    }
    const drawW = cell.photoWidth;
    const drawH = cell.photoHeight;
    const crop = computeCoverCropRect(srcW, srcH, drawW, drawH);
    ctx.drawImage(src, crop.sx, crop.sy, crop.sw, crop.sh, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    // Photo border drawn cleanly around the photo frame
    if (borderPx > 0) {
      ctx.save();
      ctx.strokeStyle = opts.borderStyle === 'white' ? '#FFFFFF' : '#0F172A';
      ctx.lineWidth = borderPx;
      const half = borderPx / 2;
      ctx.strokeRect(cell.x + half, cell.y + half, photoAreaW - borderPx, photoAreaH - borderPx);
      ctx.restore();
    }

    // Optional name & date strip strictly BELOW the photo (photo size stays exact)
    if (cell.stripHeight > 0 && opts.showNameDate) {
      const stripY = cell.y + photoAreaH;
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cell.x, stripY, cell.width, cell.stripHeight);

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cell.x, stripY);
      ctx.lineTo(cell.x + cell.width, stripY);
      ctx.stroke();

      const labelText = (item.label || cell.label || '').trim();
      const dateVal = (item.dateText || cell.dateText || opts.defaultDateText || '').trim();
      const caption = dateVal ? `${labelText} • ${dateVal}` : labelText;
      const maxFontPx = Math.max(14, Math.min(26, Math.floor(cell.stripHeight * 0.44)));

      ctx.fillStyle = '#0F172A';
      ctx.font = `600 ${maxFontPx}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(caption, cell.x + cell.width / 2, stripY + cell.stripHeight / 2, cell.width - 12);
      ctx.restore();
    }

    if (opts.showCutLines) {
      ctx.save();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(cell.x, cell.y, cell.width, cell.height);
      ctx.restore();
    }

    if (opts.showCropMarks) {
      drawCropMarks(ctx, cell.x, cell.y, cell.width, cell.height, markLen, markOffset);
    }
  }

  return canvas;
}

function renderCalibrationCanvas(
  sheetWidth: number,
  sheetHeight: number,
  widthMm: number,
  heightMm: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = sheetWidth;
  canvas.height = sheetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetWidth, sheetHeight);

  const sq = computeCalibrationSquareRect(sheetWidth, sheetHeight);
  const tick10 = mmToPx(10);

  // Title header
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.font = '700 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('Printer Calibration Test (50 mm Square)', sheetWidth / 2, Math.max(110, sq.y - 165));

  ctx.fillStyle = '#475569';
  ctx.font = '500 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    'Print at 100% scale ("Actual Size" — do NOT select "Fit to page").',
    sheetWidth / 2,
    Math.max(165, sq.y - 105)
  );
  ctx.font = '400 22px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(
    `Sheet: ${widthMm.toFixed(1)} × ${heightMm.toFixed(1)} mm (${sheetWidth} × ${sheetHeight} px @ 300 DPI)`,
    sheetWidth / 2,
    Math.max(210, sq.y - 60)
  );

  // Crisp 50 × 50 mm square
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(sq.x, sq.y, sq.sizePx, sq.sizePx);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4;
  ctx.strokeRect(sq.x, sq.y, sq.sizePx, sq.sizePx);

  // 10 mm ruler ticks along top and left edge
  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 3;
  for (let i = 1; i < 5; i++) {
    const tx = sq.x + tick10 * i;
    const ty = sq.y + tick10 * i;
    ctx.beginPath();
    ctx.moveTo(tx, sq.y);
    ctx.lineTo(tx, sq.y + 26);
    ctx.moveTo(tx, sq.y + sq.sizePx);
    ctx.lineTo(tx, sq.y + sq.sizePx - 26);
    ctx.moveTo(sq.x, ty);
    ctx.lineTo(sq.x + 26, ty);
    ctx.moveTo(sq.x + sq.sizePx, ty);
    ctx.lineTo(sq.x + sq.sizePx - 26, ty);
    ctx.stroke();
  }

  // Center crosshairs
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(sq.x, sq.y + sq.sizePx / 2);
  ctx.lineTo(sq.x + sq.sizePx, sq.y + sq.sizePx / 2);
  ctx.moveTo(sq.x + sq.sizePx / 2, sq.y);
  ctx.lineTo(sq.x + sq.sizePx / 2, sq.y + sq.sizePx);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inside labels
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${CALIBRATION_SQUARE_MM} mm × ${CALIBRATION_SQUARE_MM} mm`, sheetWidth / 2, sq.y + sq.sizePx / 2 - 20);
  ctx.fillStyle = '#2563EB';
  ctx.font = '600 24px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`${sq.sizePx} × ${sq.sizePx} px @ 300 DPI`, sheetWidth / 2, sq.y + sq.sizePx / 2 + 34);

  // Measure instructions below
  ctx.fillStyle = '#334155';
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  const belowY = Math.min(sheetHeight - 90, sq.y + sq.sizePx + 72);
  ctx.fillText('Measure each side with a physical ruler: it should read exactly 50 mm (5.0 cm).', sheetWidth / 2, belowY);
  ctx.fillStyle = '#64748B';
  ctx.font = '400 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Blue ticks mark every 10 mm (1 cm).', sheetWidth / 2, belowY + 38);

  return canvas;
}

export const PrintSheetModal: React.FC<PrintSheetModalProps> = ({
  open,
  photoCanvas,
  initialPresetId,
  initialPrintPresetId,
  onClose
}) => {
  const addPersonInputRef = useRef<HTMLInputElement | null>(null);
  const sheetStageRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(1);
  const nextCellUidRef = useRef(1);

  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('layout');
  const [mobilePane, setMobilePane] = useState<MobilePane>('preview');

  const [paper, setPaper] = useState<PrintPaperConfig>({
    id: '4x6',
    orientation: 'portrait',
    customWidth: 101.6,
    customHeight: 152.4,
    customUnit: 'mm'
  });
  const [marginMm, setMarginMm] = useState(DEFAULT_SHEET_MARGIN_MM);
  const [gapMm, setGapMm] = useState(DEFAULT_SHEET_GAP_MM);
  const [showCutLines, setShowCutLines] = useState(true);
  const [showCropMarks, setShowCropMarks] = useState(false);
  const [borderStyle, setBorderStyle] = useState<PrintPhotoBorderStyle>('none');
  const [borderWidthMm, setBorderWidthMm] = useState(1);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [snapGridMm, setSnapGridMm] = useState(2);
  const [showNameDate, setShowNameDate] = useState(false);
  const [defaultDateText, setDefaultDateText] = useState<string>(todayShortDate);
  const [includeCalibrationPage, setIncludeCalibrationPage] = useState(false);

  const [templates, setTemplates] = useState<PrintStudioTemplate[]>(() => loadPrintTemplates());
  const [templateName, setTemplateName] = useState('');
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);

  const [queue, setQueue] = useState<PrintQueueItem[]>([]);
  const [manualPages, setManualPages] = useState<PrintLayoutPage[] | null>(null);
  const [undoStack, setUndoStack] = useState<PrintLayoutPage[][]>([]);
  const [redoStack, setRedoStack] = useState<PrintLayoutPage[][]>([]);
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null);

  const [activePageIndex, setActivePageIndex] = useState(0);
  const [viewingCalibration, setViewingCalibration] = useState(false);
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);

  const [dragState, setDragState] = useState<{
    cellId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    dxPx: number;
    dyPx: number;
    sheetRectW: number;
    sheetRectH: number;
  } | null>(null);

  // Seed or update Person 1 whenever modal opens with a studio photo
  useEffect(() => {
    if (!open) return;
    setAddError(null);
    setTemplateNotice(null);
    if (!photoCanvas) return;

    const presetId = initialPrintPresetId ?? mapInitialPreset(initialPresetId);
    const thumb = createCanvasThumb(photoCanvas);
    setQueue((prev) => {
      const existingIdx = prev.findIndex((item) => item.id === 'studio-primary');
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          imageSource: photoCanvas,
          thumbUrl: thumb,
          ...(initialPrintPresetId ? { presetId: initialPrintPresetId } : {})
        };
        return updated;
      }
      nextIdRef.current = Math.max(nextIdRef.current, 2);
      return [
        {
          id: 'studio-primary',
          label: 'Person 1',
          dateText: '',
          imageSource: photoCanvas,
          thumbUrl: thumb,
          presetId,
          customWidthMm: 35,
          customHeightMm: 45,
          copyMode: '12',
          customCopies: 10
        },
        ...prev
      ];
    });
  }, [open, photoCanvas, initialPresetId, initialPrintPresetId]);

  const paperDims = useMemo(() => resolvePaperDimensions(paper), [paper]);
  const marginPx = useMemo(() => mmToPx(marginMm), [marginMm]);
  const gapPx = useMemo(() => mmToPx(gapMm), [gapMm]);
  const gridStepPx = useMemo(() => mmToPx(snapGridMm), [snapGridMm]);
  const stripHeightPx = useMemo(
    () => computeNameDateStripHeightPx(showNameDate, DEFAULT_NAME_DATE_STRIP_MM),
    [showNameDate]
  );

  const autoLayout = useMemo(() => {
    const specs = queue.map((item) => {
      const sz = resolvePrintItemSizePx(item.presetId, item.customWidthMm, item.customHeightMm);
      return {
        id: item.id,
        label: item.label,
        dateText: item.dateText || defaultDateText,
        widthPx: sz.widthPx,
        heightPx: sz.heightPx,
        copyMode: item.copyMode,
        customCopies: item.customCopies
      };
    });
    return computeMultiPageAutoLayout(paper, specs, marginPx, gapPx, stripHeightPx);
  }, [paper, queue, marginPx, gapPx, stripHeightPx, defaultDateText]);

  const pages = manualPages ?? autoLayout.pages;
  const totalPlaced = useMemo(() => pages.reduce((acc, p) => acc + p.cells.length, 0), [pages]);

  const clearManualEdits = useCallback(() => {
    setManualPages(null);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedCellId(null);
  }, []);

  const commitPagesChange = useCallback(
    (updater: (prev: PrintLayoutPage[]) => PrintLayoutPage[]) => {
      const base = clonePages(manualPages ?? autoLayout.pages);
      const next = updater(base);
      setUndoStack((prev) => {
        const stack = [...prev, base];
        return stack.length > MAX_LAYOUT_HISTORY ? stack.slice(stack.length - MAX_LAYOUT_HISTORY) : stack;
      });
      setRedoStack([]);
      setManualPages(next);
    },
    [manualPages, autoLayout.pages]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    const currentSnapshot = clonePages(manualPages ?? autoLayout.pages);
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, currentSnapshot]);
    setManualPages(prevSnapshot);
  }, [undoStack, manualPages, autoLayout.pages]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    const currentSnapshot = clonePages(manualPages ?? autoLayout.pages);
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, currentSnapshot]);
    setManualPages(nextSnapshot);
  }, [redoStack, manualPages, autoLayout.pages]);

  const handleRotateSelected = useCallback(() => {
    if (!selectedCellId || viewingCalibration) return;
    commitPagesChange((prev) =>
      prev.map((page) =>
        page.pageIndex !== activePageIndex
          ? page
          : {
              ...page,
              cells: page.cells.map((cell) =>
                cell.cellId === selectedCellId
                  ? rotateCell90(cell, autoLayout.sheetWidth, autoLayout.sheetHeight)
                  : cell
              )
            }
      )
    );
  }, [selectedCellId, viewingCalibration, commitPagesChange, activePageIndex, autoLayout.sheetWidth, autoLayout.sheetHeight]);

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedCellId || viewingCalibration) return;
    let newCellId: string | null = null;
    commitPagesChange((prev) =>
      prev.map((page) => {
        if (page.pageIndex !== activePageIndex) return page;
        const target = page.cells.find((c) => c.cellId === selectedCellId);
        if (!target) return page;
        const uid = nextCellUidRef.current++;
        newCellId = `manual-dup-${uid}-${Date.now()}`;
        const offset = Math.max(mmToPx(3), gridStepPx);
        const dup: PlacedPrintCell = clampCellToSheet(
          {
            ...target,
            cellId: newCellId,
            x: snapValueToGrid(target.x + offset, gridStepPx, snapEnabled),
            y: snapValueToGrid(target.y + offset, gridStepPx, snapEnabled)
          },
          autoLayout.sheetWidth,
          autoLayout.sheetHeight,
          0
        );
        return { ...page, cells: [...page.cells, dup] };
      })
    );
    if (newCellId) setSelectedCellId(newCellId);
  }, [selectedCellId, viewingCalibration, commitPagesChange, activePageIndex, gridStepPx, snapEnabled, autoLayout.sheetWidth, autoLayout.sheetHeight]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedCellId || viewingCalibration) return;
    commitPagesChange((prev) =>
      prev.map((page) =>
        page.pageIndex !== activePageIndex
          ? page
          : { ...page, cells: page.cells.filter((c) => c.cellId !== selectedCellId) }
      )
    );
    setSelectedCellId(null);
  }, [selectedCellId, viewingCalibration, commitPagesChange, activePageIndex]);

  useEffect(() => {
    if (activePageIndex >= pages.length) {
      setActivePageIndex(Math.max(0, pages.length - 1));
    }
  }, [pages.length, activePageIndex]);

  // Keyboard shortcuts inside modal (ignored when typing in form fields)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (e.key === 'Escape' && selectedCellId) {
        setSelectedCellId(null);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedCellId) {
        e.preventDefault();
        handleDeleteSelected();
      } else if (e.key.toLowerCase() === 'r' && selectedCellId) {
        e.preventDefault();
        handleRotateSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, selectedCellId, handleUndo, handleRedo, handleDeleteSelected, handleRotateSelected]);

  const itemsById = useMemo(() => {
    const m = new Map<string, PrintQueueItem>();
    for (const item of queue) m.set(item.id, item);
    return m;
  }, [queue]);

  const renderOpts = useMemo<RenderOptions>(
    () => ({
      showCutLines,
      showCropMarks,
      borderStyle,
      borderWidthMm,
      showNameDate,
      defaultDateText
    }),
    [showCutLines, showCropMarks, borderStyle, borderWidthMm, showNameDate, defaultDateText]
  );

  // Render active page preview canvas
  useEffect(() => {
    if (!open) return;
    if (viewingCalibration) {
      const calCanvas = renderCalibrationCanvas(
        autoLayout.sheetWidth,
        autoLayout.sheetHeight,
        autoLayout.widthMm,
        autoLayout.heightMm
      );
      setPreviewUrl(calCanvas.toDataURL('image/png'));
      return;
    }
    const page = pages[activePageIndex] ?? { pageIndex: 0, cells: [] };
    const fullCanvas = renderPageToCanvas(
      page,
      autoLayout.sheetWidth,
      autoLayout.sheetHeight,
      itemsById,
      renderOpts
    );
    setPreviewUrl(fullCanvas.toDataURL('image/jpeg', 0.88));
  }, [open, viewingCalibration, pages, activePageIndex, autoLayout.sheetWidth, autoLayout.sheetHeight, autoLayout.widthMm, autoLayout.heightMm, itemsById, renderOpts]);

  // Pointer drag lifecycle for smooth 60 FPS cell dragging with grid snap
  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      const scaleX = autoLayout.sheetWidth / Math.max(1, dragState.sheetRectW);
      const scaleY = autoLayout.sheetHeight / Math.max(1, dragState.sheetRectH);
      const dxPx = (e.clientX - dragState.startClientX) * scaleX;
      const dyPx = (e.clientY - dragState.startClientY) * scaleY;
      setDragState((prev) => (prev ? { ...prev, dxPx, dyPx } : null));
    };

    const onUp = (e: PointerEvent) => {
      const scaleX = autoLayout.sheetWidth / Math.max(1, dragState.sheetRectW);
      const scaleY = autoLayout.sheetHeight / Math.max(1, dragState.sheetRectH);
      const dxPx = (e.clientX - dragState.startClientX) * scaleX;
      const dyPx = (e.clientY - dragState.startClientY) * scaleY;
      if (Math.abs(dxPx) > 2 || Math.abs(dyPx) > 2) {
        commitPagesChange((prev) =>
          prev.map((page) => {
            if (page.pageIndex !== activePageIndex) return page;
            return {
              ...page,
              cells: page.cells.map((cell) => {
                if (cell.cellId !== dragState.cellId) return cell;
                const snappedX = snapValueToGrid(dragState.origX + dxPx, gridStepPx, snapEnabled);
                const snappedY = snapValueToGrid(dragState.origY + dyPx, gridStepPx, snapEnabled);
                return clampCellToSheet(
                  { ...cell, x: snappedX, y: snappedY },
                  autoLayout.sheetWidth,
                  autoLayout.sheetHeight,
                  0
                );
              })
            };
          })
        );
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragState, autoLayout.sheetWidth, autoLayout.sheetHeight, commitPagesChange, activePageIndex, gridStepPx, snapEnabled]);

  if (!open) return null;

  const handleAddPersonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setAddError(null);

    try {
      const added: PrintQueueItem[] = [];
      for (const file of files) {
        const img = await loadImageWithExifFix(file);
        const idNum = nextIdRef.current++;
        added.push({
          id: `person-${idNum}-${Date.now()}`,
          label: `Person ${idNum}`,
          dateText: '',
          imageSource: img,
          thumbUrl: createCanvasThumb(img),
          presetId: initialPrintPresetId ?? mapInitialPreset(initialPresetId),
          customWidthMm: 35,
          customHeightMm: 45,
          copyMode: '6',
          customCopies: 6
        });
      }
      clearManualEdits();
      setQueue((prev) => [...prev, ...added]);
    } catch {
      setAddError('Could not load one of the selected photos. Try a JPG, PNG, or WebP file.');
    }
  };

  const handleDuplicateItem = (item: PrintQueueItem) => {
    const idNum = nextIdRef.current++;
    const nextPreset: PrintSizePresetId = item.presetId === 'passport' ? 'stamp' : 'passport';
    clearManualEdits();
    setQueue((prev) => [
      ...prev,
      {
        ...item,
        id: `dup-${idNum}-${Date.now()}`,
        label: `${item.label} (${nextPreset === 'stamp' ? 'Stamp' : 'Passport'})`,
        presetId: nextPreset,
        copyMode: '6',
        customCopies: 6
      }
    ]);
  };

  const updateItem = (id: string, patch: Partial<PrintQueueItem>) => {
    const layoutChanging =
      'presetId' in patch ||
      'customWidthMm' in patch ||
      'customHeightMm' in patch ||
      'copyMode' in patch ||
      'customCopies' in patch;
    if (layoutChanging) clearManualEdits();
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id: string) => {
    clearManualEdits();
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveTemplate = () => {
    const name = templateName.trim() || `${paperDims.label} ${paper.orientation}`;
    const nextTpl: PrintStudioTemplate = {
      id: `tpl-${Date.now()}`,
      name,
      createdAt: Date.now(),
      paper: { ...paper },
      marginMm,
      gapMm,
      showCutLines,
      showCropMarks,
      borderStyle,
      borderWidthMm,
      snapEnabled,
      snapGridMm,
      showNameDate,
      defaultDateText,
      includeCalibrationPage
    };
    const nextList = [nextTpl, ...templates].slice(0, 25);
    setTemplates(nextList);
    savePrintTemplates(nextList);
    setTemplateName('');
    setTemplateNotice(`Saved "${name}" (no photos stored).`);
  };

  const handleLoadTemplate = (tpl: PrintStudioTemplate) => {
    clearManualEdits();
    setPaper({ ...tpl.paper });
    setMarginMm(tpl.marginMm);
    setGapMm(tpl.gapMm);
    setShowCutLines(tpl.showCutLines);
    setShowCropMarks(tpl.showCropMarks);
    setBorderStyle(tpl.borderStyle);
    setBorderWidthMm(tpl.borderWidthMm);
    setSnapEnabled(tpl.snapEnabled);
    setSnapGridMm(tpl.snapGridMm);
    setShowNameDate(tpl.showNameDate);
    setDefaultDateText(tpl.defaultDateText || todayShortDate());
    setIncludeCalibrationPage(tpl.includeCalibrationPage);
    setViewingCalibration(false);
    setTemplateNotice(`Loaded "${tpl.name}".`);
  };

  const handleDeleteTemplate = (id: string) => {
    const nextList = templates.filter((t) => t.id !== id);
    setTemplates(nextList);
    savePrintTemplates(nextList);
  };

  const handleDownloadActivePageImage = (format: 'jpg' | 'png') => {
    if (viewingCalibration) {
      const cal = renderCalibrationCanvas(
        autoLayout.sheetWidth,
        autoLayout.sheetHeight,
        autoLayout.widthMm,
        autoLayout.heightMm
      );
      const a = document.createElement('a');
      a.href = format === 'png' ? cal.toDataURL('image/png') : cal.toDataURL('image/jpeg', 0.96);
      a.download = `cropzilly-calibration-50mm-${paper.id}-${paper.orientation}.${format}`;
      a.click();
      return;
    }
    const page = pages[activePageIndex];
    if (!page || page.cells.length === 0) return;
    const canvas = renderPageToCanvas(
      page,
      autoLayout.sheetWidth,
      autoLayout.sheetHeight,
      itemsById,
      renderOpts
    );
    const a = document.createElement('a');
    a.href = format === 'png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.96);
    a.download = `cropzilly-print-${paper.id}-${paper.orientation}-p${activePageIndex + 1}of${pages.length}.${format}`;
    a.click();
  };

  const handleDownloadAllPagesPdf = () => {
    const exportHasPhotos = totalPlaced > 0;
    if (!exportHasPhotos && !includeCalibrationPage) return;

    const pdf = new jsPDF({
      orientation: autoLayout.orientation,
      unit: 'mm',
      format: [autoLayout.widthMm, autoLayout.heightMm]
    });

    let addedFirst = false;

    if (exportHasPhotos) {
      pages.forEach((page) => {
        if (addedFirst) {
          pdf.addPage([autoLayout.widthMm, autoLayout.heightMm], autoLayout.orientation);
        }
        const canvas = renderPageToCanvas(
          page,
          autoLayout.sheetWidth,
          autoLayout.sheetHeight,
          itemsById,
          renderOpts
        );
        pdf.addImage(
          canvas.toDataURL('image/jpeg', 0.96),
          'JPEG',
          0,
          0,
          autoLayout.widthMm,
          autoLayout.heightMm
        );
        addedFirst = true;
      });
    }

    if (includeCalibrationPage) {
      if (addedFirst) {
        pdf.addPage([autoLayout.widthMm, autoLayout.heightMm], autoLayout.orientation);
      }
      const calCanvas = renderCalibrationCanvas(
        autoLayout.sheetWidth,
        autoLayout.sheetHeight,
        autoLayout.widthMm,
        autoLayout.heightMm
      );
      pdf.addImage(
        calCanvas.toDataURL('image/png'),
        'PNG',
        0,
        0,
        autoLayout.widthMm,
        autoLayout.heightMm
      );
    }

    const totalPdfPages = (exportHasPhotos ? pages.length : 0) + (includeCalibrationPage ? 1 : 0);
    pdf.save(`cropzilly-print-${paper.id}-${autoLayout.orientation}-${totalPdfPages}p.pdf`);
  };

  const handleZoomStep = (delta: number) => {
    setZoomMode((prev) => {
      const base = prev === 'fit' ? 100 : prev;
      return Math.max(25, Math.min(300, base + delta));
    });
  };

  const currentPage = pages[activePageIndex];
  const pdfPageCount = (totalPlaced > 0 ? pages.length : 0) + (includeCalibrationPage ? 1 : 0);
  const canExportPdf = pdfPageCount > 0;
  const canExportImage = viewingCalibration || Boolean(currentPage && currentPage.cells.length > 0);

  const stageAspect = autoLayout.sheetWidth / Math.max(1, autoLayout.sheetHeight);
  const stageStyle: React.CSSProperties =
    zoomMode === 'fit'
      ? {
          width: stageAspect >= 1 ? 'min(100%, 720px)' : 'auto',
          height: stageAspect >= 1 ? 'auto' : 'min(100%, 62vh)',
          aspectRatio: `${autoLayout.sheetWidth} / ${autoLayout.sheetHeight}`
        }
      : {
          width: `${Math.round((720 * zoomMode) / 100)}px`,
          maxWidth: 'none',
          aspectRatio: `${autoLayout.sheetWidth} / ${autoLayout.sheetHeight}`
        };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 bg-slate-900/65 backdrop-blur-xs">
      <input
        ref={addPersonInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/jpg"
        multiple
        onChange={handleAddPersonFile}
        className="hidden"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Print Studio (300 DPI)"
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-[1320px] w-full h-[94vh] max-h-[94vh] overflow-hidden flex flex-col animate-studio-fade"
      >
        {/* Header */}
        <div className="shrink-0 px-3 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Printer className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                Print Studio (300 DPI)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                {paperDims.label} • {paper.orientation} • {autoLayout.sheetWidth} × {autoLayout.sheetHeight} px • {totalPlaced} photo{totalPlaced === 1 ? '' : 's'} / {pages.length} page{pages.length === 1 ? '' : 's'}
                {manualPages ? ' • custom layout' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Print Studio"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile pane switcher */}
        <div className="lg:hidden shrink-0 grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`py-2.5 border-b-2 transition-colors ${
              mobilePane === 'preview'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-500 dark:text-slate-400'
            }`}
          >
            Sheet Preview ({pages.length})
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('controls')}
            className={`py-2.5 border-b-2 transition-colors ${
              mobilePane === 'controls'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-500 dark:text-slate-400'
            }`}
          >
            Controls ({queue.length})
          </button>
        </div>

        {/* Main Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[368px_1fr] flex-1 min-h-0 overflow-hidden">
          {/* Left Controls Sidebar */}
          <div
            className={`${
              mobilePane === 'controls' ? 'flex' : 'hidden'
            } lg:flex flex-col min-h-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900`}
          >
            {/* Sidebar Tabs */}
            <div className="shrink-0 grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] font-bold">
              {([
                { id: 'layout', label: 'Layout', icon: Grid3X3 },
                { id: 'marks', label: 'Marks', icon: SlidersHorizontal },
                { id: 'save', label: 'Templates', icon: Bookmark }
              ] as { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[]).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSidebarTab(t.id)}
                    className={`py-2.5 px-2 inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                      sidebarTab === t.id
                        ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Tab Body */}
            <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-4 space-y-5">
              {sidebarTab === 'layout' && (
                <>
                  {/* A1: Paper Size & Orientation */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Paper Size (300 DPI)
                      </p>
                      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-[10px] font-semibold">
                        {(['portrait', 'landscape'] as PrintOrientation[]).map((ori) => (
                          <button
                            key={ori}
                            type="button"
                            onClick={() => {
                              clearManualEdits();
                              setPaper((p) => ({ ...p, orientation: ori }));
                            }}
                            className={`px-2 py-0.5 rounded capitalize transition-colors ${
                              paper.orientation === ori
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {ori}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {PRINT_PAPER_SPECS.map((sheet) => (
                        <button
                          key={sheet.id}
                          type="button"
                          onClick={() => {
                            clearManualEdits();
                            setPaper((p) => ({ ...p, id: sheet.id as PrintPaperId }));
                          }}
                          className={`py-2 px-2 rounded-lg border text-center transition-colors ${
                            paper.id === sheet.id
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-bold'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="text-xs font-bold leading-tight">{sheet.shortLabel}</div>
                          <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                            {Math.round(sheet.widthMm)}×{Math.round(sheet.heightMm)}
                          </div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          clearManualEdits();
                          setPaper((p) => ({ ...p, id: 'custom' }));
                        }}
                        className={`col-span-2 py-2 px-2 rounded-lg border text-center transition-colors ${
                          paper.id === 'custom'
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-bold'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="text-xs font-bold leading-tight">Custom Sheet</div>
                        <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">mm or inch</div>
                      </button>
                    </div>

                    {paper.id === 'custom' && (
                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">Width</label>
                          <input
                            type="number"
                            min={40}
                            max={600}
                            value={paper.customWidth}
                            onChange={(e) => {
                              clearManualEdits();
                              setPaper((p) => ({ ...p, customWidth: Number(e.target.value) }));
                            }}
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">Height</label>
                          <input
                            type="number"
                            min={40}
                            max={600}
                            value={paper.customHeight}
                            onChange={(e) => {
                              clearManualEdits();
                              setPaper((p) => ({ ...p, customHeight: Number(e.target.value) }));
                            }}
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">Unit</label>
                          <select
                            value={paper.customUnit}
                            onChange={(e) => {
                              clearManualEdits();
                              setPaper((p) => ({ ...p, customUnit: e.target.value as 'mm' | 'inch' }));
                            }}
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                          >
                            <option value="mm">mm</option>
                            <option value="inch">inch</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* A2–A3: Photos & Mixed Sizes Queue */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Photos & Copies ({queue.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => addPersonInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Add Person
                      </button>
                    </div>

                    {addError && (
                      <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-[11px] text-red-700 dark:text-red-300">
                        {addError}
                      </div>
                    )}

                    {queue.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-center space-y-2">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Add one or more photos to build a 300 DPI print sheet locally (no AI call).
                        </p>
                        <button
                          type="button"
                          onClick={() => addPersonInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" /> Choose Photo
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {queue.map((item) => {
                          const sz = resolvePrintItemSizePx(item.presetId, item.customWidthMm, item.customHeightMm);
                          return (
                            <div
                              key={item.id}
                              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <img
                                  src={item.thumbUrl}
                                  alt={item.label}
                                  className="w-9 h-9 rounded-md object-cover border border-slate-200 dark:border-slate-600 shrink-0 bg-white"
                                />
                                <input
                                  type="text"
                                  value={item.label}
                                  aria-label="Person label"
                                  maxLength={32}
                                  onChange={(e) => updateItem(item.id, { label: e.target.value })}
                                  className="flex-1 min-w-0 px-2 py-1 rounded border border-transparent hover:border-slate-200 dark:hover:border-slate-600 focus:border-blue-500 bg-transparent text-xs font-semibold text-slate-900 dark:text-white outline-none"
                                />
                                <button
                                  type="button"
                                  title="Duplicate this photo with a different size"
                                  onClick={() => handleDuplicateItem(item)}
                                  className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Remove from print sheet"
                                  onClick={() => removeItem(item.id)}
                                  className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                <select
                                  value={item.presetId}
                                  onChange={(e) => updateItem(item.id, { presetId: e.target.value as PrintSizePresetId })}
                                  className="flex-1 min-w-0 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-[11px] font-medium text-slate-800 dark:text-slate-100"
                                >
                                  {PRINT_PHOTO_PRESETS.map((p) => (
                                    <option key={p.id} value={p.id}>{p.label}</option>
                                  ))}
                                  <option value="custom">Custom (mm)</option>
                                </select>
                                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {sz.widthPx}×{sz.heightPx}
                                </span>
                              </div>

                              {item.presetId === 'custom' && (
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input
                                    type="number"
                                    min={10}
                                    max={300}
                                    value={item.customWidthMm}
                                    onChange={(e) => updateItem(item.id, { customWidthMm: Number(e.target.value) })}
                                    placeholder="Width mm"
                                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-900 dark:text-white"
                                  />
                                  <input
                                    type="number"
                                    min={10}
                                    max={300}
                                    value={item.customHeightMm}
                                    onChange={(e) => updateItem(item.id, { customHeightMm: Number(e.target.value) })}
                                    placeholder="Height mm"
                                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-900 dark:text-white"
                                  />
                                </div>
                              )}

                              {showNameDate && (
                                <input
                                  type="text"
                                  value={item.dateText}
                                  maxLength={24}
                                  onChange={(e) => updateItem(item.id, { dateText: e.target.value })}
                                  placeholder={`Date (${defaultDateText || 'optional'})`}
                                  aria-label="Per-photo date"
                                  className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-800 dark:text-slate-100"
                                />
                              )}

                              <div className="space-y-1">
                                <div className="grid grid-cols-5 gap-1">
                                  {([
                                    { id: '6', label: '6' },
                                    { id: '8', label: '8' },
                                    { id: '12', label: '12' },
                                    { id: 'custom', label: 'Qty' },
                                    { id: 'fill', label: 'Fill' }
                                  ] as { id: PrintCopyMode; label: string }[]).map((opt) => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => updateItem(item.id, { copyMode: opt.id })}
                                      className={`py-1 rounded border text-[10px] font-bold transition-colors ${
                                        item.copyMode === opt.id
                                          ? 'border-blue-600 bg-blue-600 text-white'
                                          : 'border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                                {item.copyMode === 'custom' && (
                                  <div className="flex items-center justify-between gap-2 pt-0.5">
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Custom copies</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={200}
                                      value={item.customCopies}
                                      onChange={(e) =>
                                        updateItem(item.id, {
                                          customCopies: Math.max(1, Math.min(200, Number(e.target.value) || 1))
                                        })
                                      }
                                      className="w-20 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-right text-slate-900 dark:text-white"
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {sidebarTab === 'marks' && (
                <div className="space-y-4">
                  {/* A6: Margins & Gaps */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 space-y-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Margins & Gaps
                    </p>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-200 font-medium">Sheet margin</span>
                        <span className="font-mono text-slate-500 dark:text-slate-400">{marginMm.toFixed(1)} mm</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={20}
                        step={0.5}
                        value={marginMm}
                        onChange={(e) => {
                          clearManualEdits();
                          setMarginMm(Number(e.target.value));
                        }}
                        className="w-full studio-slider"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-200 font-medium">Photo gap</span>
                        <span className="font-mono text-slate-500 dark:text-slate-400">{gapMm.toFixed(1)} mm</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={15}
                        step={0.5}
                        value={gapMm}
                        onChange={(e) => {
                          clearManualEdits();
                          setGapMm(Number(e.target.value));
                        }}
                        className="w-full studio-slider"
                      />
                    </label>
                  </div>

                  {/* A6: Cut Lines, Crop Marks & Photo Border */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Cut Lines & Marks
                    </p>
                    <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showCutLines}
                        onChange={(e) => setShowCutLines(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                      />
                      Thin light-grey cut lines
                    </label>
                    <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showCropMarks}
                        onChange={(e) => setShowCropMarks(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                      />
                      Outer corner crop marks
                    </label>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                      <span className="block text-xs font-medium text-slate-700 dark:text-slate-200">Photo border</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['none', 'white', 'black'] as PrintPhotoBorderStyle[]).map((style) => (
                          <button
                            key={style}
                            type="button"
                            onClick={() => setBorderStyle(style)}
                            className={`py-1.5 rounded-lg border text-[11px] font-semibold capitalize transition-colors ${
                              borderStyle === style
                                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                                : 'border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {style}
                          </button>
                        ))}
                      </div>
                      {borderStyle !== 'none' && (
                        <label className="block space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600 dark:text-slate-300">Border width</span>
                            <span className="font-mono text-slate-500 dark:text-slate-400">{borderWidthMm.toFixed(1)} mm</span>
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={3}
                            step={0.5}
                            value={borderWidthMm}
                            onChange={(e) => setBorderWidthMm(Number(e.target.value))}
                            className="w-full studio-slider"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* A7: Optional Name & Date Strip */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 space-y-2.5">
                    <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showNameDate}
                        onChange={(e) => {
                          clearManualEdits();
                          setShowNameDate(e.target.checked);
                        }}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                      />
                      Name & date under photos
                    </label>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Adds a {DEFAULT_NAME_DATE_STRIP_MM} mm label strip strictly below each photo so the photo itself is never shrunk.
                    </p>
                    {showNameDate && (
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                          Default date (optional)
                        </label>
                        <input
                          type="text"
                          value={defaultDateText}
                          maxLength={24}
                          onChange={(e) => setDefaultDateText(e.target.value)}
                          placeholder="e.g. 2026-12-26"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* A5: Snap to Grid */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 space-y-2.5">
                    <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={snapEnabled}
                        onChange={(e) => setSnapEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                      />
                      Snap dragged photos to grid
                    </label>
                    {snapEnabled && (
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 5, 10].map((mm) => (
                          <button
                            key={mm}
                            type="button"
                            onClick={() => setSnapGridMm(mm)}
                            className={`flex-1 py-1 rounded-md border text-[11px] font-mono font-semibold transition-colors ${
                              snapGridMm === mm
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {mm}mm
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* A8: Printer Calibration 50 mm Square */}
                  <div className="p-3 rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/60 dark:bg-blue-950/30 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-200">
                      <Ruler className="w-4 h-4" />
                      Printer Calibration (50 mm)
                    </div>
                    <p className="text-[11px] text-blue-800/80 dark:text-blue-200/80">
                      Verify your printer outputs exact 100% scale by printing a 50 × 50 mm square and measuring it with a ruler.
                    </p>
                    <label className="flex items-center gap-2 text-xs font-medium text-blue-900 dark:text-blue-100 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeCalibrationPage}
                        onChange={(e) => setIncludeCalibrationPage(e.target.checked)}
                        className="w-4 h-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                      />
                      Add 50 mm calibration page to PDF
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setViewingCalibration(true);
                        setMobilePane('preview');
                      }}
                      className="w-full py-1.5 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100/60 dark:hover:bg-blue-950/60 transition-colors"
                    >
                      Preview 50 mm Calibration Sheet
                    </button>
                  </div>
                </div>
              )}

              {sidebarTab === 'save' && (
                <div className="space-y-4">
                  {/* A9: Save & Load Layout Templates */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Save Layout Template
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Saves paper, orientation, margins, gaps, borders, crop marks, snap grid, and strip options locally. Never saves photos.
                    </p>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={templateName}
                        maxLength={48}
                        onChange={(e) => setTemplateName(e.target.value)}
                        placeholder="e.g. A4 Passport Sheet"
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleSaveTemplate}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shrink-0"
                      >
                        Save
                      </button>
                    </div>
                    {templateNotice && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">{templateNotice}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Saved Templates ({templates.length})
                    </p>
                    {templates.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                        No templates saved yet.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {templates.map((tpl) => (
                          <div
                            key={tpl.id}
                            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{tpl.name}</p>
                              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                                {tpl.paper.id.toUpperCase()} {tpl.paper.orientation} • M:{tpl.marginMm}mm G:{tpl.gapMm}mm
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleLoadTemplate(tpl)}
                                className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-semibold hover:bg-blue-100"
                              >
                                Load
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete template ${tpl.name}`}
                                onClick={() => handleDeleteTemplate(tpl.id)}
                                className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/60"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Always-Visible Export Footer (A9) */}
            <div className="shrink-0 p-3 sm:p-4 space-y-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <button
                type="button"
                disabled={!canExportPdf}
                onClick={handleDownloadAllPagesPdf}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <FileText className="w-4 h-4" />
                Download PDF ({pdfPageCount} page{pdfPageCount === 1 ? '' : 's'})
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!canExportImage}
                  onClick={() => handleDownloadActivePageImage('jpg')}
                  className="py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  {viewingCalibration ? 'Calib JPG' : `Page ${activePageIndex + 1} JPG`}
                </button>
                <button
                  type="button"
                  disabled={!canExportImage}
                  onClick={() => handleDownloadActivePageImage('png')}
                  className="py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <FileImage className="w-3.5 h-3.5" />
                  {viewingCalibration ? 'Calib PNG' : `Page ${activePageIndex + 1} PNG`}
                </button>
              </div>
            </div>
          </div>

          {/* Right Interactive Preview Area */}
          <div
            className={`${
              mobilePane === 'preview' ? 'flex' : 'hidden'
            } lg:flex flex-col min-h-0 bg-slate-200/80 dark:bg-slate-950 overflow-hidden`}
          >
            {/* Preview Action Toolbar (A5 & A10) */}
            <div className="shrink-0 px-3 py-2 border-b border-slate-300/70 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo layout edit"
                  disabled={undoStack.length === 0}
                  onClick={handleUndo}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 disabled:opacity-35"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Redo (Ctrl+Shift+Z)"
                  aria-label="Redo layout edit"
                  disabled={redoStack.length === 0}
                  onClick={handleRedo}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 disabled:opacity-35"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Toggle snap to grid"
                  onClick={() => setSnapEnabled((s) => !s)}
                  className={`px-2 py-1.5 rounded-lg border inline-flex items-center gap-1 font-semibold transition-colors ${
                    snapEnabled
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Snap {snapGridMm}mm</span>
                </button>

                {selectedCellId && !viewingCalibration && (
                  <>
                    <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5" />
                    <button
                      type="button"
                      title="Rotate selected 90° (R)"
                      aria-label="Rotate selected photo"
                      onClick={handleRotateSelected}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 inline-flex items-center gap-1 font-semibold"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Rotate</span>
                    </button>
                    <button
                      type="button"
                      title="Duplicate selected photo"
                      aria-label="Duplicate selected photo"
                      onClick={handleDuplicateSelected}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 inline-flex items-center gap-1 font-semibold"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Copy</span>
                    </button>
                    <button
                      type="button"
                      title="Delete selected photo (Delete)"
                      aria-label="Delete selected photo"
                      onClick={handleDeleteSelected}
                      className="px-2 py-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 hover:bg-red-100 inline-flex items-center gap-1 font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </>
                )}

                {manualPages && (
                  <button
                    type="button"
                    onClick={clearManualEdits}
                    title="Reset back to automatic shelf layout"
                    className="px-2 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 inline-flex items-center gap-1 font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span className="hidden sm:inline">Auto Layout</span>
                  </button>
                )}
              </div>

              {/* Zoom controls */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => handleZoomStep(-25)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomMode((z) => (z === 'fit' ? 100 : 'fit'))}
                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-semibold text-slate-700 dark:text-slate-200 min-w-[52px]"
                  title="Toggle Fit / 100% zoom"
                >
                  {zoomMode === 'fit' ? 'Fit' : `${zoomMode}%`}
                </button>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => handleZoomStep(25)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {autoLayout.oversizedItems.length > 0 && !viewingCalibration && (
              <div className="shrink-0 mx-3 mt-2.5 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {autoLayout.oversizedItems.map((i) => i.label).join(', ')} is larger than the printable area of this sheet and was NOT silently shrunk. Choose a larger sheet (e.g., A4) or smaller photo size.
                </span>
              </div>
            )}

            {/* Zoomable Interactive Sheet Viewport */}
            <div
              className="flex-1 min-h-0 overflow-auto p-4 sm:p-6 flex items-center justify-center"
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) setSelectedCellId(null);
              }}
            >
              <div
                ref={sheetStageRef}
                style={stageStyle}
                className="relative shrink-0 rounded-lg shadow-xl border border-slate-300 dark:border-slate-700 bg-white select-none overflow-hidden"
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedCellId(null);
                }}
              >
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt={
                      viewingCalibration
                        ? '50 mm printer calibration sheet'
                        : `Print Studio page ${activePageIndex + 1} preview`
                    }
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none block"
                  />
                )}

                {/* Interactive snap grid hint */}
                {!viewingCalibration && snapEnabled && dragState && (
                  <div
                    className="absolute inset-0 pointer-events-none opacity-45"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(37,99,235,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(37,99,235,0.28) 1px, transparent 1px)',
                      backgroundSize: `${(gridStepPx / autoLayout.sheetWidth) * 100}% ${(gridStepPx / autoLayout.sheetHeight) * 100}%`
                    }}
                  />
                )}

                {/* Interactive draggable photo cell hit-boxes */}
                {!viewingCalibration &&
                  currentPage?.cells.map((cell) => {
                    const isSelected = selectedCellId === cell.cellId;
                    const isDragging = dragState?.cellId === cell.cellId;
                    const displayX = isDragging
                      ? snapValueToGrid(dragState.origX + dragState.dxPx, gridStepPx, snapEnabled)
                      : cell.x;
                    const displayY = isDragging
                      ? snapValueToGrid(dragState.origY + dragState.dyPx, gridStepPx, snapEnabled)
                      : cell.y;
                    return (
                      <div
                        key={cell.cellId}
                        role="button"
                        tabIndex={0}
                        aria-label={`${cell.label} print copy`}
                        style={{
                          left: `${(displayX / autoLayout.sheetWidth) * 100}%`,
                          top: `${(displayY / autoLayout.sheetHeight) * 100}%`,
                          width: `${(cell.width / autoLayout.sheetWidth) * 100}%`,
                          height: `${(cell.height / autoLayout.sheetHeight) * 100}%`,
                          touchAction: 'none'
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedCellId(cell.cellId);
                          const rect = sheetStageRef.current?.getBoundingClientRect();
                          if (!rect) return;
                          setDragState({
                            cellId: cell.cellId,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origX: cell.x,
                            origY: cell.y,
                            dxPx: 0,
                            dyPx: 0,
                            sheetRectW: rect.width,
                            sheetRectH: rect.height
                          });
                        }}
                        className={`absolute cursor-grab active:cursor-grabbing rounded-[2px] transition-shadow ${
                          isDragging
                            ? 'ring-2 ring-blue-600 bg-blue-500/15 shadow-lg z-20'
                            : isSelected
                            ? 'ring-2 ring-blue-600 bg-blue-500/10 z-10'
                            : 'hover:ring-1 hover:ring-blue-400/80'
                        }`}
                      />
                    );
                  })}
              </div>
            </div>

            {/* Page Navigation + Calibration Switcher */}
            <div className="shrink-0 px-3 sm:px-4 py-2 border-t border-slate-300/60 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-slate-600 dark:text-slate-300 truncate">
                  {viewingCalibration
                    ? `Calibration Sheet • 50 × 50 mm (591 × 591 px)`
                    : `Page ${activePageIndex + 1} of ${pages.length} • ${currentPage?.cells.length ?? 0} photo${(currentPage?.cells.length ?? 0) === 1 ? '' : 's'} • Drag any photo to move`}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewingCalibration((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                    viewingCalibration
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Ruler className="w-3.5 h-3.5" />
                  50 mm
                </button>
                {!viewingCalibration && pages.length > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={activePageIndex === 0}
                      onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-0.5 disabled:opacity-35"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Prev
                    </button>
                    <button
                      type="button"
                      disabled={activePageIndex >= pages.length - 1}
                      onClick={() => setActivePageIndex((i) => Math.min(pages.length - 1, i + 1))}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-0.5 disabled:opacity-35"
                    >
                      Next <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
