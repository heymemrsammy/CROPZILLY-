import jsPDF from 'jspdf';
import type { BgColorType, CropTransform, DownloadPreset, PrintSheetOptions } from '../types';
import { computeCropSourceRect, computePrintSheetLayout } from './maskProcessing';
import { HIGH_QUALITY_LOSSY_EXPORT, releaseCanvas, resolveExportQuality } from './mobilePerf';
import {
  applyPhotoAdjustmentsToRgba,
  computeNameStripHeight,
  hasActiveAdjustments,
  type BorderSettings,
  type NameDateStripSettings,
  type PhotoAdjustSettings,
  type PhotoTransformSettings
} from './photoEffects';
import {
  applySoftLightFixToRgba,
  type FaceMetrics,
  type SoftLightSettings
} from './faceAnalysis';
import {
  paintBackdropOnContext,
  type BackgroundFillMode,
  type StudioGradientConfig
} from './backgroundStudio';
import {
  applyTemplateLookToRgba,
  hasActiveTemplateLook,
  type TemplateLookState
} from './templateLooks';
import {
  computePersonShadowParams,
  drawCodeBackgroundOnContext,
  hasActiveTemplateBackground,
  type TemplateBackgroundState
} from './templateBackgrounds';
import {
  hasActiveTemplateFrame,
  renderFramedPhotoCanvas,
  type TemplateFrameState
} from './templateFrames';

export interface ComposeExtras {
  photoAdjust?: PhotoAdjustSettings;
  photoTransform?: PhotoTransformSettings;
  softLight?: SoftLightSettings;
  faceMetrics?: FaceMetrics | null;
  border?: BorderSettings;
  nameDateStrip?: NameDateStripSettings;
  backgroundFillMode?: BackgroundFillMode;
  studioGradient?: StudioGradientConfig;
  customBgImage?: HTMLImageElement | null;
  templateLook?: TemplateLookState;
  templateBackgroundState?: TemplateBackgroundState;
  templateFrameState?: TemplateFrameState;
  penLayerCanvas?: HTMLCanvasElement | null;
}

export async function loadImageWithExifFix(file: File | Blob): Promise<HTMLImageElement> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const canvas = document.createElement('canvas');
    let dataUrl = '';
    try {
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');
      ctx.drawImage(bitmap, 0, 0);
      dataUrl = canvas.toDataURL('image/png');
    } finally {
      bitmap.close?.();
      canvas.width = 0;
      canvas.height = 0;
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = dataUrl;
    });
  } catch {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }
}

export function getBackgroundColorHex(bgColor: BgColorType, customColor: string): string | null {
  switch (bgColor) {
    case 'transparent':
      return null;
    case 'white':
      return '#FFFFFF';
    case 'lightblue':
      return '#D6EAF8';
    case 'blue':
      return '#2563EB';
    case 'red':
      return '#DC2626';
    case 'pink':
      return '#F8B4B4';
    case 'custom':
      return customColor || '#FFFFFF';
    default:
      return '#FFFFFF';
  }
}

/**
 * Draw optional border and optional name/date strip onto a composed canvas.
 */
export function drawBorderAndStrip(
  photoCanvas: HTMLCanvasElement,
  border?: BorderSettings,
  nameDateStrip?: NameDateStripSettings
): HTMLCanvasElement {
  const bWidth = border && border.style !== 'none' ? Math.max(0, Math.min(48, Math.round(border.widthPx))) : 0;
  const stripH = nameDateStrip ? computeNameStripHeight(photoCanvas.height, nameDateStrip) : 0;
  if (bWidth === 0 && stripH === 0) return photoCanvas;

  const outW = photoCanvas.width + bWidth * 2;
  const outH = photoCanvas.height + bWidth * 2 + stripH;
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  if (!ctx) return photoCanvas;

  if (bWidth > 0 && border) {
    ctx.fillStyle = border.style === 'black' ? '#000000' : '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);
  } else if (stripH > 0) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);
  }

  ctx.drawImage(photoCanvas, bWidth, bWidth);

  if (stripH > 0 && nameDateStrip) {
    const stripY = bWidth + photoCanvas.height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bWidth, stripY, photoCanvas.width, stripH);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = Math.max(1, Math.round(photoCanvas.width / 350));
    ctx.beginPath();
    ctx.moveTo(bWidth, stripY);
    ctx.lineTo(bWidth + photoCanvas.width, stripY);
    ctx.stroke();

    const nameText = nameDateStrip.name.trim();
    const dateText = nameDateStrip.date.trim();
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const centerX = bWidth + photoCanvas.width / 2;

    if (nameText && dateText) {
      const nameSize = Math.max(10, Math.round(stripH * 0.34));
      const dateSize = Math.max(9, Math.round(stripH * 0.28));
      ctx.font = `700 ${nameSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      ctx.fillText(nameText, centerX, stripY + stripH * 0.34, photoCanvas.width - 12);
      ctx.font = `600 ${dateSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      ctx.fillStyle = '#334155';
      ctx.fillText(dateText, centerX, stripY + stripH * 0.72, photoCanvas.width - 12);
    } else {
      const singleText = nameText || dateText;
      const fontSize = Math.max(11, Math.round(stripH * 0.42));
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      ctx.fillText(singleText, centerX, stripY + stripH * 0.52, photoCanvas.width - 12);
    }
  }

  return out;
}

/**
 * Composite the smooth refined alpha mask onto the untouched, full-resolution
 * original uploaded image (`naturalWidth × naturalHeight`).
 * Upscaling only the alpha mask with high-quality smoothing preserves crisp
 * original face, eye, skin, and clothing pixels while keeping mobile inference fast.
 */
export function buildFullResCutoutCanvas(
  originalImage: HTMLImageElement,
  refinedAlpha: Uint8Array | Uint8ClampedArray,
  maskWidth: number,
  maskHeight: number
): HTMLCanvasElement {
  const fullW = Math.max(1, originalImage.naturalWidth || originalImage.width);
  const fullH = Math.max(1, originalImage.naturalHeight || originalImage.height);
  const safeMaskW = Math.max(1, Math.round(maskWidth));
  const safeMaskH = Math.max(1, Math.round(maskHeight));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = fullW;
  outCanvas.height = fullH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return outCanvas;

  // Draw crisp, untouched original pixels at full native dimensions
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(originalImage, 0, 0, fullW, fullH);

  // Upscale smooth alpha mask cleanly (progressively when ratio > 1.85x) and apply it via destination-in
  const maskCanvas = document.createElement('canvas');
  const stepCanvases: HTMLCanvasElement[] = [];
  try {
    maskCanvas.width = safeMaskW;
    maskCanvas.height = safeMaskH;
    const mCtx = maskCanvas.getContext('2d');
    if (mCtx) {
      const maskImg = mCtx.createImageData(safeMaskW, safeMaskH);
      const d = maskImg.data;
      const len = Math.min(refinedAlpha.length, safeMaskW * safeMaskH);
      for (let i = 0; i < len; i++) {
        const p = i * 4;
        d[p] = 255;
        d[p + 1] = 255;
        d[p + 2] = 255;
        d[p + 3] = refinedAlpha[i];
      }
      mCtx.putImageData(maskImg, 0, 0);

      let sourceCanvas: HTMLCanvasElement = maskCanvas;
      let cw = safeMaskW;
      let ch = safeMaskH;
      const maxStep = 1.85;
      while (cw * maxStep < fullW || ch * maxStep < fullH) {
        const nextW = cw * maxStep < fullW ? Math.min(fullW, Math.round(cw * maxStep)) : fullW;
        const nextH = ch * maxStep < fullH ? Math.min(fullH, Math.round(ch * maxStep)) : fullH;
        const stepCanvas = document.createElement('canvas');
        stepCanvas.width = nextW;
        stepCanvas.height = nextH;
        const sCtx = stepCanvas.getContext('2d');
        if (!sCtx) break;
        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'high';
        sCtx.drawImage(sourceCanvas, 0, 0, nextW, nextH);
        stepCanvases.push(stepCanvas);
        sourceCanvas = stepCanvas;
        cw = nextW;
        ch = nextH;
      }

      outCtx.save();
      outCtx.globalCompositeOperation = 'destination-in';
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(sourceCanvas, 0, 0, fullW, fullH);
      outCtx.restore();
    }
  } finally {
    releaseCanvas(maskCanvas);
    for (const sc of stepCanvases) releaseCanvas(sc);
  }

  return outCanvas;
}

/**
 * Render a composed photo at exact output dimensions using the shared crop
 * transform math (single source of truth for preview, download, and print sheet).
 */
export function renderComposedPhoto(
  cutoutCanvas: HTMLCanvasElement,
  bgColor: BgColorType,
  customColor: string,
  crop: CropTransform,
  targetWidth: number,
  targetHeight: number,
  forceOpaqueWhiteForJpg: boolean = false,
  extras?: ComposeExtras
): HTMLCanvasElement {
  const safeW = Math.max(1, Math.round(targetWidth));
  const safeH = Math.max(1, Math.round(targetHeight));
  const canvas = document.createElement('canvas');
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const hasTemplateBg = Boolean(
    extras?.templateBackgroundState && hasActiveTemplateBackground(extras.templateBackgroundState)
  );
  const hex = getBackgroundColorHex(bgColor, customColor);
  if (hasTemplateBg && extras?.templateBackgroundState) {
    drawCodeBackgroundOnContext(ctx, safeW, safeH, extras.templateBackgroundState);
  } else {
    paintBackdropOnContext(
      ctx,
      safeW,
      safeH,
      {
        mode: extras?.backgroundFillMode ?? 'solid',
        solidHex: hex,
        gradient: extras?.studioGradient,
        customImage: extras?.customBgImage
      },
      forceOpaqueWhiteForJpg
    );
  }

  const rect = computeCropSourceRect(
    cutoutCanvas.width,
    cutoutCanvas.height,
    safeW,
    safeH,
    crop
  );

  const rotateTotal = (crop.rotation || 0) + (extras?.photoTransform?.rotateDeg || 0) + (extras?.photoTransform?.straightenDeg || 0);
  const flipX = Boolean(extras?.photoTransform?.flipX);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (hasTemplateBg && extras?.templateBackgroundState?.sliders.shadow) {
    const sh = computePersonShadowParams(safeW, safeH);
    ctx.shadowColor = sh.shadowColor;
    ctx.shadowBlur = sh.shadowBlur;
    ctx.shadowOffsetX = sh.shadowOffsetX;
    ctx.shadowOffsetY = sh.shadowOffsetY;
  }
  if (Math.abs(rotateTotal) > 0.01 || flipX) {
    ctx.translate(safeW / 2, safeH / 2);
    if (Math.abs(rotateTotal) > 0.01) ctx.rotate((rotateTotal * Math.PI) / 180);
    if (flipX) ctx.scale(-1, 1);
    ctx.translate(-safeW / 2, -safeH / 2);
  }
  ctx.drawImage(
    cutoutCanvas,
    rect.sx,
    rect.sy,
    rect.sw,
    rect.sh,
    0,
    0,
    safeW,
    safeH
  );
  ctx.restore();

  if (extras?.softLight?.enabled && extras.softLight.strength > 0) {
    const imgData = ctx.getImageData(0, 0, safeW, safeH);
    const fixed = applySoftLightFixToRgba(
      imgData.data,
      safeW,
      safeH,
      extras.softLight,
      extras.faceMetrics ?? null
    );
    imgData.data.set(fixed);
    ctx.putImageData(imgData, 0, 0);
  }

  if (extras?.photoAdjust && hasActiveAdjustments(extras.photoAdjust)) {
    const imgData = ctx.getImageData(0, 0, safeW, safeH);
    const adjusted = applyPhotoAdjustmentsToRgba(imgData.data, safeW, safeH, extras.photoAdjust);
    imgData.data.set(adjusted);
    ctx.putImageData(imgData, 0, 0);
  }

  if (extras?.templateLook && hasActiveTemplateLook(extras.templateLook)) {
    try {
      const imgData = ctx.getImageData(0, 0, safeW, safeH);
      const looked = applyTemplateLookToRgba(imgData.data, safeW, safeH, extras.templateLook);
      imgData.data.set(looked);
      ctx.putImageData(imgData, 0, 0);
    } catch {
      /* keep prior buffer if pixel processing fails */
    }
  }

  if (extras?.penLayerCanvas) {
    const penCanvas = extras.penLayerCanvas;
    const penRect = computeCropSourceRect(
      penCanvas.width,
      penCanvas.height,
      safeW,
      safeH,
      crop
    );
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (Math.abs(rotateTotal) > 0.01 || flipX) {
      ctx.translate(safeW / 2, safeH / 2);
      if (Math.abs(rotateTotal) > 0.01) ctx.rotate((rotateTotal * Math.PI) / 180);
      if (flipX) ctx.scale(-1, 1);
      ctx.translate(-safeW / 2, -safeH / 2);
    }
    ctx.drawImage(
      penCanvas,
      penRect.sx,
      penRect.sy,
      penRect.sw,
      penRect.sh,
      0,
      0,
      safeW,
      safeH
    );
    ctx.restore();
  }

  const withBorderAndStrip = drawBorderAndStrip(canvas, extras?.border, extras?.nameDateStrip);
  if (extras?.templateFrameState && hasActiveTemplateFrame(extras.templateFrameState)) {
    return renderFramedPhotoCanvas(withBorderAndStrip, extras.templateFrameState);
  }
  return withBorderAndStrip;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.max(0, Math.round((base64Len * 3) / 4));
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp',
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

export async function exportPhotoWithPreset(
  canvas: HTMLCanvasElement,
  preset: DownloadPreset,
  customTargetKb: number,
  options?: { blobOnly?: boolean }
): Promise<{
  dataUrl: string;
  blob: Blob | null;
  sizeBytes: number;
  width: number;
  height: number;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  downscaled: boolean;
}> {
  const blobOnly = Boolean(options?.blobOnly);

  if (preset === 'high_png') {
    const blob = await canvasToBlobAsync(canvas, 'image/png');
    const dataUrl = blobOnly && blob ? '' : canvas.toDataURL('image/png');
    return {
      dataUrl,
      blob,
      sizeBytes: blob ? blob.size : estimateDataUrlBytes(dataUrl),
      width: canvas.width,
      height: canvas.height,
      mimeType: 'image/png',
      downscaled: false
    };
  }

  if (preset === 'std_webp') {
    const quality = resolveExportQuality('std_webp') ?? HIGH_QUALITY_LOSSY_EXPORT;
    const blob = await canvasToBlobAsync(canvas, 'image/webp', quality);
    const dataUrl = blobOnly && blob ? '' : canvas.toDataURL('image/webp', quality);
    return {
      dataUrl,
      blob,
      sizeBytes: blob ? blob.size : estimateDataUrlBytes(dataUrl),
      width: canvas.width,
      height: canvas.height,
      mimeType: 'image/webp',
      downscaled: false
    };
  }

  // Ensure transparent canvas gets a crisp white backing before JPEG export
  const ensureJpgCanvas = (src: HTMLCanvasElement): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(src, 0, 0);
    }
    return out;
  };

  let currentCanvas = ensureJpgCanvas(canvas);
  const ownedCanvases: HTMLCanvasElement[] = [currentCanvas];
  try {
    const targetBytes =
      preset === 'under_50kb'
        ? 50 * 1024
        : preset === 'custom_kb'
        ? Math.max(5, Math.min(10240, customTargetKb)) * 1024
        : 0;

    let quality = resolveExportQuality(preset) ?? HIGH_QUALITY_LOSSY_EXPORT;
    let blob = await canvasToBlobAsync(currentCanvas, 'image/jpeg', quality);
    let dataUrl = blobOnly && blob ? '' : currentCanvas.toDataURL('image/jpeg', quality);
    let sizeBytes = blob ? blob.size : estimateDataUrlBytes(dataUrl);
    let downscaled = false;

    if (targetBytes > 0 && sizeBytes > targetBytes) {
      // 1. Reduce JPEG quality first (stepping down to 0.35)
      while (quality > 0.35 && sizeBytes > targetBytes) {
        quality = Math.max(0.35, Number((quality - 0.08).toFixed(2)));
        blob = await canvasToBlobAsync(currentCanvas, 'image/jpeg', quality);
        if (!blobOnly || !blob) {
          dataUrl = currentCanvas.toDataURL('image/jpeg', quality);
        }
        sizeBytes = blob ? blob.size : estimateDataUrlBytes(dataUrl);
      }

      // 2. If still larger than portal limit, gently downscale pixel dimensions
      let scale = 0.9;
      while (sizeBytes > targetBytes && scale >= 0.35 && currentCanvas.width > 120) {
        const nextW = Math.max(100, Math.round(canvas.width * scale));
        const nextH = Math.max(100, Math.round(canvas.height * scale));
        const scaled = document.createElement('canvas');
        ownedCanvases.push(scaled);
        scaled.width = nextW;
        scaled.height = nextH;
        const sCtx = scaled.getContext('2d');
        if (sCtx) {
          sCtx.fillStyle = '#FFFFFF';
          sCtx.fillRect(0, 0, nextW, nextH);
          sCtx.imageSmoothingEnabled = true;
          sCtx.imageSmoothingQuality = 'high';
          sCtx.drawImage(currentCanvas, 0, 0, nextW, nextH);
        }
        blob = await canvasToBlobAsync(scaled, 'image/jpeg', 0.8);
        if (!blobOnly || !blob) {
          dataUrl = scaled.toDataURL('image/jpeg', 0.8);
        }
        sizeBytes = blob ? blob.size : estimateDataUrlBytes(dataUrl);
        currentCanvas = scaled;
        downscaled = true;
        scale -= 0.1;
      }
    }

    return {
      dataUrl,
      blob,
      sizeBytes,
      width: currentCanvas.width,
      height: currentCanvas.height,
      mimeType: 'image/jpeg',
      downscaled
    };
  } finally {
    for (const c of ownedCanvases) {
      releaseCanvas(c);
    }
  }
}

export function generatePrintSheetCanvas(
  photoCanvas: HTMLCanvasElement,
  options: PrintSheetOptions
): HTMLCanvasElement {
  const layout = computePrintSheetLayout(
    options.sheetSize,
    options.copies,
    photoCanvas.width,
    photoCanvas.height
  );

  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = layout.sheetWidth;
  sheetCanvas.height = layout.sheetHeight;
  const ctx = sheetCanvas.getContext('2d');
  if (!ctx) return sheetCanvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, layout.sheetWidth, layout.sheetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  for (const cell of layout.cells) {
    ctx.drawImage(photoCanvas, cell.x, cell.y, cell.width, cell.height);

    if (options.showCutLines) {
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(cell.x, cell.y, cell.width, cell.height);
    }
  }

  return sheetCanvas;
}

export function exportPrintSheetPDF(sheetCanvas: HTMLCanvasElement, sheetSize: '4x6' | 'a4') {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: sheetSize === '4x6' ? [101.6, 152.4] : 'a4'
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgData = sheetCanvas.toDataURL('image/jpeg', HIGH_QUALITY_LOSSY_EXPORT);
  pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, pageHeight);
  pdf.save(`cropzilly-print-sheet-${sheetSize}.pdf`);
}

export function exportSinglePhotoPDF(
  photoCanvas: HTMLCanvasElement,
  filename: string
) {
  // Exact physical mm dimensions at 300 DPI
  const widthMm = Math.max(10, (photoCanvas.width / 300) * 25.4);
  const heightMm = Math.max(10, (photoCanvas.height / 300) * 25.4);
  const orientation = widthMm > heightMm ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: [widthMm, heightMm]
  });

  const imgData = photoCanvas.toDataURL('image/png');
  pdf.addImage(imgData, 'PNG', 0, 0, widthMm, heightMm);
  pdf.save(filename);
}
