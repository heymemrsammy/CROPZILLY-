export const PRINT_DPI = 300;
export const DEFAULT_SHEET_MARGIN_MM = 4;
export const DEFAULT_SHEET_GAP_MM = 2.5;

export type PrintPaperId = '4x6' | '5x7' | 'a4' | 'letter' | 'custom';
export type PrintOrientation = 'portrait' | 'landscape';
export type PrintCopyMode = '6' | '8' | '12' | 'custom' | 'fill';
export type PrintSizePresetId = 'stamp' | 'passport' | 'us_visa' | 'saudi_iqama' | 'custom';

export interface PrintPaperConfig {
  id: PrintPaperId;
  orientation: PrintOrientation;
  customWidth: number;
  customHeight: number;
  customUnit: 'mm' | 'inch';
}

export interface PrintPaperSpec {
  id: PrintPaperId;
  label: string;
  shortLabel: string;
  widthMm: number;
  heightMm: number;
}

export const PRINT_PAPER_SPECS: PrintPaperSpec[] = [
  { id: '4x6', label: '4 × 6 inch', shortLabel: '4 × 6', widthMm: 101.6, heightMm: 152.4 },
  { id: '5x7', label: '5 × 7 inch', shortLabel: '5 × 7', widthMm: 127, heightMm: 177.8 },
  { id: 'a4', label: 'A4 Sheet', shortLabel: 'A4', widthMm: 210, heightMm: 297 },
  { id: 'letter', label: 'US Letter', shortLabel: 'Letter', widthMm: 215.9, heightMm: 279.4 }
];

export interface PrintPhotoPreset {
  id: Exclude<PrintSizePresetId, 'custom'>;
  label: string;
  dimensionsLabel: string;
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
}

export function mmToPx(mm: number, dpi: number = PRINT_DPI): number {
  return Math.max(1, Math.round((mm / 25.4) * dpi));
}

export function inchToPx(inch: number, dpi: number = PRINT_DPI): number {
  return Math.max(1, Math.round(inch * dpi));
}

export function pxToMm(px: number, dpi: number = PRINT_DPI): number {
  return (px / dpi) * 25.4;
}

export const PRINT_PHOTO_PRESETS: PrintPhotoPreset[] = [
  {
    id: 'stamp',
    label: 'Stamp (20×25 mm)',
    dimensionsLabel: '20 × 25 mm',
    widthMm: 20,
    heightMm: 25,
    widthPx: mmToPx(20), // 236
    heightPx: mmToPx(25) // 295
  },
  {
    id: 'passport',
    label: 'Passport (35×45 mm)',
    dimensionsLabel: '35 × 45 mm',
    widthMm: 35,
    heightMm: 45,
    widthPx: mmToPx(35), // 413
    heightPx: mmToPx(45) // 531
  },
  {
    id: 'us_visa',
    label: 'US Visa (2×2 in)',
    dimensionsLabel: '2 × 2 inch',
    widthMm: 50.8,
    heightMm: 50.8,
    widthPx: 600,
    heightPx: 600
  },
  {
    id: 'saudi_iqama',
    label: 'Saudi Iqama (40×60 mm)',
    dimensionsLabel: '40 × 60 mm',
    widthMm: 40,
    heightMm: 60,
    widthPx: mmToPx(40), // 472
    heightPx: mmToPx(60) // 709
  }
];

export function resolvePaperDimensions(config: PrintPaperConfig): {
  widthPx: number;
  heightPx: number;
  widthMm: number;
  heightMm: number;
  label: string;
} {
  let baseWmm = 101.6;
  let baseHmm = 152.4;
  let label = '4 × 6 inch';

  if (config.id === 'custom') {
    const safeW = Number.isFinite(config.customWidth) && config.customWidth > 0 ? config.customWidth : 100;
    const safeH = Number.isFinite(config.customHeight) && config.customHeight > 0 ? config.customHeight : 150;
    if (config.customUnit === 'inch') {
      baseWmm = safeW * 25.4;
      baseHmm = safeH * 25.4;
      label = `Custom (${safeW}×${safeH} in)`;
    } else {
      baseWmm = safeW;
      baseHmm = safeH;
      label = `Custom (${safeW}×${safeH} mm)`;
    }
    baseWmm = Math.max(40, Math.min(600, baseWmm));
    baseHmm = Math.max(40, Math.min(600, baseHmm));
  } else {
    const found = PRINT_PAPER_SPECS.find((s) => s.id === config.id) ?? PRINT_PAPER_SPECS[0];
    baseWmm = found.widthMm;
    baseHmm = found.heightMm;
    label = found.label;
  }

  const shortMm = Math.min(baseWmm, baseHmm);
  const longMm = Math.max(baseWmm, baseHmm);
  const widthMm = config.orientation === 'landscape' ? longMm : shortMm;
  const heightMm = config.orientation === 'landscape' ? shortMm : longMm;

  return {
    widthMm,
    heightMm,
    widthPx: mmToPx(widthMm),
    heightPx: mmToPx(heightMm),
    label
  };
}

export function resolvePrintItemSizePx(
  presetId: PrintSizePresetId,
  customWidthMm: number,
  customHeightMm: number
): { widthPx: number; heightPx: number; widthMm: number; heightMm: number } {
  if (presetId === 'custom') {
    const wMm = Math.max(10, Math.min(300, Number.isFinite(customWidthMm) ? customWidthMm : 35));
    const hMm = Math.max(10, Math.min(300, Number.isFinite(customHeightMm) ? customHeightMm : 45));
    return {
      widthMm: wMm,
      heightMm: hMm,
      widthPx: mmToPx(wMm),
      heightPx: mmToPx(hMm)
    };
  }
  const preset = PRINT_PHOTO_PRESETS.find((p) => p.id === presetId) ?? PRINT_PHOTO_PRESETS[1];
  return {
    widthMm: preset.widthMm,
    heightMm: preset.heightMm,
    widthPx: preset.widthPx,
    heightPx: preset.heightPx
  };
}

export interface PrintQueueItemSpec {
  id: string;
  label: string;
  dateText?: string;
  widthPx: number;
  heightPx: number;
  copyMode: PrintCopyMode;
  customCopies: number;
}

export type PrintCellRotation = 0 | 90 | 180 | 270;

export interface PlacedPrintCell {
  cellId: string;
  itemId: string;
  label: string;
  dateText?: string;
  pageIndex: number;
  x: number;
  y: number;
  /** Placed bounding box width on the sheet (includes rotation swap). */
  width: number;
  /** Placed bounding box height on the sheet (includes rotation swap + optional strip). */
  height: number;
  /** Exact photo width at 300 DPI before rotation. Never stretched or shrunk. */
  photoWidth: number;
  /** Exact photo height at 300 DPI before rotation. Never stretched or shrunk. */
  photoHeight: number;
  /** Optional caption strip height allocated strictly below the photo. */
  stripHeight: number;
  rotation: PrintCellRotation;
}

export interface PrintLayoutPage {
  pageIndex: number;
  cells: PlacedPrintCell[];
}

export interface PrintStudioLayoutResult {
  sheetWidth: number;
  sheetHeight: number;
  widthMm: number;
  heightMm: number;
  orientation: PrintOrientation;
  pages: PrintLayoutPage[];
  totalPlaced: number;
  oversizedItems: { itemId: string; label: string; widthPx: number; heightPx: number }[];
}

export const DEFAULT_NAME_DATE_STRIP_MM = 5;
export const CALIBRATION_SQUARE_MM = 50;
export const PRINT_TEMPLATES_STORAGE_KEY = 'stampsizephoto_print_templates_v1';

export type PrintPhotoBorderStyle = 'none' | 'white' | 'black';

export interface PrintStudioTemplate {
  id: string;
  name: string;
  createdAt: number;
  paper: PrintPaperConfig;
  marginMm: number;
  gapMm: number;
  showCutLines: boolean;
  showCropMarks: boolean;
  borderStyle: PrintPhotoBorderStyle;
  borderWidthMm: number;
  snapEnabled: boolean;
  snapGridMm: number;
  showNameDate: boolean;
  defaultDateText: string;
  includeCalibrationPage: boolean;
}

export function computeNameDateStripHeightPx(enabled: boolean, stripMm: number = DEFAULT_NAME_DATE_STRIP_MM): number {
  if (!enabled) return 0;
  return mmToPx(Math.max(3, Math.min(12, stripMm)));
}

export function snapValueToGrid(valuePx: number, gridStepPx: number, enabled: boolean): number {
  if (!enabled || gridStepPx <= 1) return Math.round(valuePx);
  return Math.round(valuePx / gridStepPx) * gridStepPx;
}

export function clampCellToSheet(
  cell: PlacedPrintCell,
  sheetWidth: number,
  sheetHeight: number,
  marginPx: number = 0
): PlacedPrintCell {
  const safeMargin = Math.max(0, Math.min(marginPx, Math.floor(Math.min(sheetWidth - cell.width, sheetHeight - cell.height) / 2)));
  const minX = safeMargin >= 0 ? safeMargin : 0;
  const minY = safeMargin >= 0 ? safeMargin : 0;
  const maxX = Math.max(minX, sheetWidth - cell.width - minX);
  const maxY = Math.max(minY, sheetHeight - cell.height - minY);
  return {
    ...cell,
    x: Math.round(Math.max(minX, Math.min(maxX, cell.x))),
    y: Math.round(Math.max(minY, Math.min(maxY, cell.y)))
  };
}

export function rotateCell90(
  cell: PlacedPrintCell,
  sheetWidth: number,
  sheetHeight: number
): PlacedPrintCell {
  const nextRot = (((cell.rotation + 90) % 360) as PrintCellRotation);
  const isSideways = nextRot === 90 || nextRot === 270;
  const baseW = isSideways ? cell.photoHeight : cell.photoWidth;
  const baseH = isSideways ? cell.photoWidth : cell.photoHeight;
  const nextW = baseW;
  const nextH = baseH + cell.stripHeight;
  const centerX = cell.x + cell.width / 2;
  const centerY = cell.y + cell.height / 2;
  const updated: PlacedPrintCell = {
    ...cell,
    rotation: nextRot,
    width: nextW,
    height: nextH,
    x: Math.round(centerX - nextW / 2),
    y: Math.round(centerY - nextH / 2)
  };
  return clampCellToSheet(updated, sheetWidth, sheetHeight, 0);
}

export function computeCalibrationSquareRect(
  sheetWidth: number,
  sheetHeight: number
): { x: number; y: number; sizePx: number; sizeMm: number } {
  const sizePx = mmToPx(CALIBRATION_SQUARE_MM); // 591 px at 300 DPI
  return {
    x: Math.round((sheetWidth - sizePx) / 2),
    y: Math.round((sheetHeight - sizePx) / 2),
    sizePx,
    sizeMm: CALIBRATION_SQUARE_MM
  };
}

/**
 * Computes how many exact-size copies fit cleanly on one sheet without
 * overlap or shrinking.
 */
export function computeMaxFillCopies(
  usableWidth: number,
  usableHeight: number,
  itemWidth: number,
  itemHeight: number,
  gapPx: number
): number {
  if (itemWidth <= 0 || itemHeight <= 0 || itemWidth > usableWidth || itemHeight > usableHeight) {
    return 0;
  }
  const cols = Math.floor((usableWidth + gapPx) / (itemWidth + gapPx));
  const rows = Math.floor((usableHeight + gapPx) / (itemHeight + gapPx));
  return Math.max(0, cols * rows);
}

/**
 * Pure First-Fit Decreasing Height (FFDH) shelf packer for mixed photo sizes
 * and multiple people across 1 or more pages at exact 300 DPI.
 * NEVER stretches or silently shrinks any photo. Optional caption strip height
 * is allocated BELOW the photo so photoWidth x photoHeight remains exact.
 */
export function computeMultiPageAutoLayout(
  paper: PrintPaperConfig,
  items: PrintQueueItemSpec[],
  marginPx: number = mmToPx(DEFAULT_SHEET_MARGIN_MM),
  gapPx: number = mmToPx(DEFAULT_SHEET_GAP_MM),
  stripHeightPx: number = 0
): PrintStudioLayoutResult {
  const dims = resolvePaperDimensions(paper);
  const safeMargin = Math.max(0, Math.round(marginPx));
  const safeGap = Math.max(0, Math.round(gapPx));
  const safeStrip = Math.max(0, Math.round(stripHeightPx));
  const usableW = Math.max(1, dims.widthPx - safeMargin * 2);
  const usableH = Math.max(1, dims.heightPx - safeMargin * 2);

  interface ExpandedInstance {
    cellId: string;
    itemId: string;
    label: string;
    dateText?: string;
    photoWidth: number;
    photoHeight: number;
    width: number;
    height: number;
    stripHeight: number;
    order: number;
  }

  const expanded: ExpandedInstance[] = [];
  const oversizedItems: { itemId: string; label: string; widthPx: number; heightPx: number }[] = [];
  let orderCounter = 0;

  for (const item of items) {
    const photoW = Math.max(1, Math.round(item.widthPx));
    const photoH = Math.max(1, Math.round(item.heightPx));
    const cellW = photoW;
    const cellH = photoH + safeStrip;

    if (cellW > usableW || cellH > usableH) {
      oversizedItems.push({ itemId: item.id, label: item.label, widthPx: photoW, heightPx: photoH });
      continue;
    }

    let copies = 0;
    if (item.copyMode === '6') copies = 6;
    else if (item.copyMode === '8') copies = 8;
    else if (item.copyMode === '12') copies = 12;
    else if (item.copyMode === 'fill') copies = computeMaxFillCopies(usableW, usableH, cellW, cellH, safeGap);
    else copies = Math.max(1, Math.min(200, Math.round(item.customCopies || 1)));

    for (let i = 0; i < copies; i++) {
      const order = orderCounter++;
      expanded.push({
        cellId: `${item.id}-c${i + 1}-${order}`,
        itemId: item.id,
        label: item.label,
        dateText: item.dateText,
        photoWidth: photoW,
        photoHeight: photoH,
        width: cellW,
        height: cellH,
        stripHeight: safeStrip,
        order
      });
    }
  }

  // Sort tallest first for tight, clean shelf packing across mixed sizes
  expanded.sort((a, b) => b.height - a.height || b.width - a.width || a.order - b.order);

  interface Shelf {
    y: number;
    height: number;
    nextX: number;
    cells: PlacedPrintCell[];
  }

  const pageShelves: Shelf[][] = [];

  for (const inst of expanded) {
    let placed = false;

    for (let pIdx = 0; pIdx < pageShelves.length; pIdx++) {
      const shelves = pageShelves[pIdx];

      // 1. Try existing shelves on this page
      for (const shelf of shelves) {
        if (inst.height <= shelf.height && shelf.nextX + inst.width <= safeMargin + usableW) {
          shelf.cells.push({
            cellId: inst.cellId,
            itemId: inst.itemId,
            label: inst.label,
            dateText: inst.dateText,
            pageIndex: pIdx,
            x: shelf.nextX,
            y: shelf.y,
            width: inst.width,
            height: inst.height,
            photoWidth: inst.photoWidth,
            photoHeight: inst.photoHeight,
            stripHeight: inst.stripHeight,
            rotation: 0
          });
          shelf.nextX += inst.width + safeGap;
          placed = true;
          break;
        }
      }
      if (placed) break;

      // 2. Try starting a new shelf on this page
      const usedBottom =
        shelves.length === 0
          ? safeMargin
          : shelves[shelves.length - 1].y + shelves[shelves.length - 1].height + safeGap;

      if (usedBottom + inst.height <= safeMargin + usableH) {
        const newShelf: Shelf = {
          y: usedBottom,
          height: inst.height,
          nextX: safeMargin + inst.width + safeGap,
          cells: [
            {
              cellId: inst.cellId,
              itemId: inst.itemId,
              label: inst.label,
              dateText: inst.dateText,
              pageIndex: pIdx,
              x: safeMargin,
              y: usedBottom,
              width: inst.width,
              height: inst.height,
              photoWidth: inst.photoWidth,
              photoHeight: inst.photoHeight,
              stripHeight: inst.stripHeight,
              rotation: 0
            }
          ]
        };
        shelves.push(newShelf);
        placed = true;
        break;
      }
    }

    // 3. Otherwise open a brand new page
    if (!placed) {
      const pIdx = pageShelves.length;
      pageShelves.push([
        {
          y: safeMargin,
          height: inst.height,
          nextX: safeMargin + inst.width + safeGap,
          cells: [
            {
              cellId: inst.cellId,
              itemId: inst.itemId,
              label: inst.label,
              dateText: inst.dateText,
              pageIndex: pIdx,
              x: safeMargin,
              y: safeMargin,
              width: inst.width,
              height: inst.height,
              photoWidth: inst.photoWidth,
              photoHeight: inst.photoHeight,
              stripHeight: inst.stripHeight,
              rotation: 0
            }
          ]
        }
      ]);
    }
  }

  const pages: PrintLayoutPage[] =
    pageShelves.length === 0
      ? [{ pageIndex: 0, cells: [] }]
      : pageShelves.map((shelves, pageIndex) => ({
          pageIndex,
          cells: shelves.flatMap((s) => s.cells)
        }));

  // Center each page's occupied block horizontally & vertically for clean studio aesthetics
  for (const page of pages) {
    if (page.cells.length === 0) continue;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of page.cells) {
      if (c.x < minX) minX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.x + c.width > maxX) maxX = c.x + c.width;
      if (c.y + c.height > maxY) maxY = c.y + c.height;
    }
    const contentW = maxX - minX;
    const contentH = maxY - minY;
    const shiftX = Math.round((dims.widthPx - contentW) / 2 - minX);
    const shiftY = Math.round((dims.heightPx - contentH) / 2 - minY);
    for (const c of page.cells) {
      c.x += shiftX;
      c.y += shiftY;
    }
  }

  const totalPlaced = pages.reduce((acc, p) => acc + p.cells.length, 0);

  return {
    sheetWidth: dims.widthPx,
    sheetHeight: dims.heightPx,
    widthMm: dims.widthMm,
    heightMm: dims.heightMm,
    orientation: paper.orientation,
    pages,
    totalPlaced,
    oversizedItems
  };
}

/**
 * Pure aspect-preserving cover-crop source rect so any person's photo fills
 * any target slot size cleanly with ZERO stretching.
 */
export function computeCoverCropRect(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number
): { sx: number; sy: number; sw: number; sh: number } {
  const sW = Math.max(1, srcWidth);
  const sH = Math.max(1, srcHeight);
  const srcRatio = sW / sH;
  const dstRatio = Math.max(1, dstWidth) / Math.max(1, dstHeight);

  if (srcRatio > dstRatio) {
    const sw = sH * dstRatio;
    return { sx: (sW - sw) / 2, sy: 0, sw, sh: sH };
  }
  const sh = sW / dstRatio;
  return { sx: 0, sy: Math.max(0, (sH - sh) * 0.35), sw: sW, sh };
}

/**
 * Helper to check whether two axis-aligned rectangles overlap strictly.
 */
export function rectsOverlap(a: PlacedPrintCell, b: PlacedPrintCell): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Sanitize & persist layout templates (NEVER stores photos/images/blobs).
 */
export function sanitizeTemplateForStorage(tpl: PrintStudioTemplate): PrintStudioTemplate {
  return {
    id: String(tpl.id).slice(0, 80),
    name: String(tpl.name).trim().slice(0, 48) || 'Untitled Template',
    createdAt: Number.isFinite(tpl.createdAt) ? tpl.createdAt : Date.now(),
    paper: {
      id: tpl.paper.id,
      orientation: tpl.paper.orientation === 'landscape' ? 'landscape' : 'portrait',
      customWidth: Math.max(40, Math.min(600, Number(tpl.paper.customWidth) || 100)),
      customHeight: Math.max(40, Math.min(600, Number(tpl.paper.customHeight) || 150)),
      customUnit: tpl.paper.customUnit === 'inch' ? 'inch' : 'mm'
    },
    marginMm: Math.max(0, Math.min(25, Number(tpl.marginMm) || 0)),
    gapMm: Math.max(0, Math.min(20, Number(tpl.gapMm) || 0)),
    showCutLines: Boolean(tpl.showCutLines),
    showCropMarks: Boolean(tpl.showCropMarks),
    borderStyle: tpl.borderStyle === 'white' || tpl.borderStyle === 'black' ? tpl.borderStyle : 'none',
    borderWidthMm: Math.max(0, Math.min(4, Number(tpl.borderWidthMm) || 0)),
    snapEnabled: Boolean(tpl.snapEnabled),
    snapGridMm: Math.max(1, Math.min(20, Number(tpl.snapGridMm) || 2)),
    showNameDate: Boolean(tpl.showNameDate),
    defaultDateText: String(tpl.defaultDateText || '').slice(0, 24),
    includeCalibrationPage: Boolean(tpl.includeCalibrationPage)
  };
}

export function loadPrintTemplates(): PrintStudioTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PRINT_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 25).map((item) => sanitizeTemplateForStorage(item));
  } catch {
    return [];
  }
}

export function savePrintTemplates(templates: PrintStudioTemplate[]): void {
  if (typeof window === 'undefined') return;
  try {
    const safe = templates.slice(0, 25).map(sanitizeTemplateForStorage);
    window.localStorage.setItem(PRINT_TEMPLATES_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    /* ignore quota errors */
  }
}

