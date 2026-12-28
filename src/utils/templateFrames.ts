export type TemplateFrameId =
  | 'none'
  | 'thin_white'
  | 'thin_black'
  | 'rounded'
  | 'circle'
  | 'shadow_card'
  | 'polaroid'
  | 'gold_line'
  | 'corner_accents'
  | 'name_date_strip'
  | 'id_card_unofficial';

export interface TemplateFramePreset {
  id: Exclude<TemplateFrameId, 'none'>;
  name: string;
  subtitle: string;
  defaultColor: string;
  defaultWidth: number;
  supportsText?: boolean;
  unofficial?: boolean;
}

export interface TemplateFrameState {
  presetId: TemplateFrameId;
  width: number; // 2–30 relative border weight
  color: string; // hex #RRGGBB
  nameText: string;
  dateText: string;
}

export interface FrameLayoutMetrics {
  canvasWidth: number;
  canvasHeight: number;
  photoX: number;
  photoY: number;
  photoWidth: number;
  photoHeight: number;
  strokePx: number;
  radiusPx: number;
  bottomStripHeight: number;
  headerHeight: number;
}

export const FRAME_FAVS_STORAGE_KEY = 'stampsizephoto_frame_favs_v1';

export const FRAME_COLOR_SWATCHES = [
  '#ffffff',
  '#111827',
  '#c9a227',
  '#2563eb',
  '#dc2626',
  '#0f766e',
  '#7c3aed',
  '#e2e8f0'
] as const;

export const TEMPLATE_FRAME_PRESETS: TemplateFramePreset[] = [
  {
    id: 'thin_white',
    name: 'Thin White',
    subtitle: 'Clean white border',
    defaultColor: '#ffffff',
    defaultWidth: 8
  },
  {
    id: 'thin_black',
    name: 'Thin Black',
    subtitle: 'Classic gallery line',
    defaultColor: '#111827',
    defaultWidth: 6
  },
  {
    id: 'rounded',
    name: 'Rounded',
    subtitle: 'Soft rounded corners',
    defaultColor: '#e2e8f0',
    defaultWidth: 8
  },
  {
    id: 'circle',
    name: 'Circle',
    subtitle: 'Portrait emblem crop',
    defaultColor: '#2563eb',
    defaultWidth: 8
  },
  {
    id: 'shadow_card',
    name: 'Shadow Card',
    subtitle: 'Elevated floating card',
    defaultColor: '#ffffff',
    defaultWidth: 10
  },
  {
    id: 'polaroid',
    name: 'Polaroid',
    subtitle: 'Instant print border',
    defaultColor: '#ffffff',
    defaultWidth: 12,
    supportsText: true
  },
  {
    id: 'gold_line',
    name: 'Gold Line',
    subtitle: 'Double metallic trim',
    defaultColor: '#c9a227',
    defaultWidth: 7
  },
  {
    id: 'corner_accents',
    name: 'Corner Accents',
    subtitle: 'Studio bracket corners',
    defaultColor: '#1e293b',
    defaultWidth: 8
  },
  {
    id: 'name_date_strip',
    name: 'Name & Date Strip',
    subtitle: 'Bottom caption bar',
    defaultColor: '#1e293b',
    defaultWidth: 6,
    supportsText: true
  },
  {
    id: 'id_card_unofficial',
    name: 'ID Card Style',
    subtitle: 'Marked "unofficial"',
    defaultColor: '#1d4ed8',
    defaultWidth: 8,
    supportsText: true,
    unofficial: true
  }
];

export const DEFAULT_TEMPLATE_FRAME_STATE: TemplateFrameState = {
  presetId: 'none',
  width: 8,
  color: '#ffffff',
  nameText: '',
  dateText: ''
};

export function clampFrameWidth(width: number): number {
  if (!Number.isFinite(width)) return 8;
  return Math.min(30, Math.max(2, Math.round(width)));
}

export function normalizeFrameHex(raw: string, fallback = '#ffffff'): string {
  const value = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(value)) {
    return value.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    const r = value[1];
    const g = value[2];
    const b = value[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

export function getFramePresetById(id: TemplateFrameId): TemplateFramePreset | undefined {
  if (id === 'none') return undefined;
  return TEMPLATE_FRAME_PRESETS.find((preset) => preset.id === id);
}

export function hasActiveTemplateFrame(state?: TemplateFrameState | null): boolean {
  return Boolean(state && state.presetId !== 'none' && getFramePresetById(state.presetId));
}

export function createFrameStateFromPreset(
  presetId: TemplateFrameId,
  existing?: Partial<TemplateFrameState>
): TemplateFrameState {
  if (presetId === 'none') {
    return { ...DEFAULT_TEMPLATE_FRAME_STATE };
  }
  const preset = getFramePresetById(presetId);
  if (!preset) {
    return { ...DEFAULT_TEMPLATE_FRAME_STATE };
  }
  return {
    presetId: preset.id,
    width: clampFrameWidth(preset.defaultWidth),
    color: normalizeFrameHex(preset.defaultColor),
    nameText: existing?.nameText ?? '',
    dateText: existing?.dateText ?? ''
  };
}

export function loadFrameFavourites(): string[] {
  try {
    const raw = localStorage.getItem(FRAME_FAVS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFrameFavourites(ids: string[]): void {
  try {
    localStorage.setItem(FRAME_FAVS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleFrameFavouriteList(list: string[], frameId: string): string[] {
  return list.includes(frameId) ? list.filter((id) => id !== frameId) : [...list, frameId];
}

export function computeFrameLayoutMetrics(
  photoWidth: number,
  photoHeight: number,
  state: TemplateFrameState
): FrameLayoutMetrics {
  const safeW = Math.max(16, Math.round(photoWidth));
  const safeH = Math.max(16, Math.round(photoHeight));
  const baseUnit = Math.min(safeW, safeH);
  const weight = clampFrameWidth(state.width);
  const strokePx = Math.max(2, Math.round((weight / 100) * baseUnit * 0.45));

  if (!hasActiveTemplateFrame(state)) {
    return {
      canvasWidth: safeW,
      canvasHeight: safeH,
      photoX: 0,
      photoY: 0,
      photoWidth: safeW,
      photoHeight: safeH,
      strokePx: 0,
      radiusPx: 0,
      bottomStripHeight: 0,
      headerHeight: 0
    };
  }

  switch (state.presetId) {
    case 'thin_white':
    case 'thin_black': {
      const pad = strokePx;
      return {
        canvasWidth: safeW + pad * 2,
        canvasHeight: safeH + pad * 2,
        photoX: pad,
        photoY: pad,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx: pad,
        radiusPx: 0,
        bottomStripHeight: 0,
        headerHeight: 0
      };
    }

    case 'rounded': {
      const pad = strokePx;
      return {
        canvasWidth: safeW + pad * 2,
        canvasHeight: safeH + pad * 2,
        photoX: pad,
        photoY: pad,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx: pad,
        radiusPx: Math.max(6, Math.round(baseUnit * 0.1)),
        bottomStripHeight: 0,
        headerHeight: 0
      };
    }

    case 'circle': {
      const diameter = Math.max(safeW, safeH);
      const pad = strokePx + Math.max(3, Math.round(baseUnit * 0.025));
      const size = diameter + pad * 2;
      return {
        canvasWidth: size,
        canvasHeight: size,
        photoX: pad,
        photoY: pad,
        photoWidth: diameter,
        photoHeight: diameter,
        strokePx,
        radiusPx: Math.round(diameter / 2),
        bottomStripHeight: 0,
        headerHeight: 0
      };
    }

    case 'shadow_card': {
      const cardPad = Math.max(4, Math.round(strokePx * 0.9));
      const shadowMargin = Math.max(8, Math.round(baseUnit * 0.08));
      return {
        canvasWidth: safeW + (cardPad + shadowMargin) * 2,
        canvasHeight: safeH + (cardPad + shadowMargin) * 2,
        photoX: cardPad + shadowMargin,
        photoY: cardPad + shadowMargin,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx: cardPad,
        radiusPx: Math.max(4, Math.round(baseUnit * 0.045)),
        bottomStripHeight: 0,
        headerHeight: 0
      };
    }

    case 'polaroid': {
      const pad = Math.max(5, Math.round(strokePx * 1.15));
      const bottom = Math.max(22, Math.round(safeH * 0.24));
      return {
        canvasWidth: safeW + pad * 2,
        canvasHeight: safeH + pad + bottom,
        photoX: pad,
        photoY: pad,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx: pad,
        radiusPx: Math.max(2, Math.round(baseUnit * 0.015)),
        bottomStripHeight: bottom,
        headerHeight: 0
      };
    }

    case 'gold_line': {
      const pad = Math.max(6, Math.round(strokePx * 1.4));
      return {
        canvasWidth: safeW + pad * 2,
        canvasHeight: safeH + pad * 2,
        photoX: pad,
        photoY: pad,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx,
        radiusPx: 0,
        bottomStripHeight: 0,
        headerHeight: 0
      };
    }

    case 'corner_accents': {
      const pad = Math.max(6, Math.round(strokePx * 1.2));
      return {
        canvasWidth: safeW + pad * 2,
        canvasHeight: safeH + pad * 2,
        photoX: pad,
        photoY: pad,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx,
        radiusPx: 0,
        bottomStripHeight: 0,
        headerHeight: 0
      };
    }

    case 'name_date_strip': {
      const pad = Math.max(3, Math.round(strokePx * 0.65));
      const strip = Math.max(20, Math.round(safeH * 0.16));
      return {
        canvasWidth: safeW + pad * 2,
        canvasHeight: safeH + pad + strip,
        photoX: pad,
        photoY: pad,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx: pad,
        radiusPx: 0,
        bottomStripHeight: strip,
        headerHeight: 0
      };
    }

    case 'id_card_unofficial': {
      const pad = Math.max(6, Math.round(strokePx * 0.9));
      const header = Math.max(18, Math.round(safeH * 0.12));
      const strip = Math.max(22, Math.round(safeH * 0.19));
      return {
        canvasWidth: safeW + pad * 2,
        canvasHeight: safeH + header + strip + pad,
        photoX: pad,
        photoY: header,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx: pad,
        radiusPx: Math.max(6, Math.round(baseUnit * 0.06)),
        bottomStripHeight: strip,
        headerHeight: header
      };
    }

    default:
      return {
        canvasWidth: safeW,
        canvasHeight: safeH,
        photoX: 0,
        photoY: 0,
        photoWidth: safeW,
        photoHeight: safeH,
        strokePx: 0,
        radiusPx: 0,
        bottomStripHeight: 0,
        headerHeight: 0
      };
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function isDarkHex(hex: string): boolean {
  const clean = normalizeFrameHex(hex, '#111827').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 145;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const srcRatio = srcW / Math.max(1, srcH);
  const dstRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;
  if (srcRatio > dstRatio) {
    sw = srcH * dstRatio;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / dstRatio;
    sy = (srcH - sh) / 2;
  }
  ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
}

export function renderFramedPhotoCanvas(
  sourceCanvas: HTMLCanvasElement,
  state: TemplateFrameState
): HTMLCanvasElement {
  if (!hasActiveTemplateFrame(state)) {
    return sourceCanvas;
  }

  const metrics = computeFrameLayoutMetrics(sourceCanvas.width, sourceCanvas.height, state);
  const color = normalizeFrameHex(state.color, '#ffffff');
  const out = document.createElement('canvas');
  out.width = metrics.canvasWidth;
  out.height = metrics.canvasHeight;
  const ctx = out.getContext('2d');
  if (!ctx) return sourceCanvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const { canvasWidth: cw, canvasHeight: ch, photoX: px, photoY: py, photoWidth: pw, photoHeight: ph } = metrics;
  const nameLabel = (state.nameText || '').trim();
  const dateLabel = (state.dateText || '').trim();

  switch (state.presetId) {
    case 'thin_white':
    case 'thin_black': {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(sourceCanvas, px, py, pw, ph);
      // Subtle hairline around inner edge for crisp contrast
      ctx.strokeStyle = isDarkHex(color) ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = Math.max(1, Math.round(metrics.strokePx * 0.08));
      ctx.strokeRect(px, py, pw, ph);
      break;
    }

    case 'rounded': {
      ctx.fillStyle = color;
      drawRoundedRectPath(ctx, 0, 0, cw, ch, metrics.radiusPx + metrics.strokePx * 0.6);
      ctx.fill();
      ctx.save();
      drawRoundedRectPath(ctx, px, py, pw, ph, metrics.radiusPx);
      ctx.clip();
      ctx.drawImage(sourceCanvas, px, py, pw, ph);
      ctx.restore();
      ctx.strokeStyle = isDarkHex(color) ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = Math.max(1, Math.round(metrics.strokePx * 0.1));
      drawRoundedRectPath(ctx, px, py, pw, ph, metrics.radiusPx);
      ctx.stroke();
      break;
    }

    case 'circle': {
      const cx = cw / 2;
      const cy = ch / 2;
      const outerR = Math.min(cw, ch) / 2 - Math.max(1, metrics.strokePx * 0.25);
      const innerR = Math.min(pw, ph) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.clip();
      drawCoverImage(ctx, sourceCanvas, sourceCanvas.width, sourceCanvas.height, px, py, pw, ph);
      ctx.restore();

      ctx.strokeStyle = color;
      ctx.lineWidth = metrics.strokePx;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR + metrics.strokePx * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDarkHex(color) ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.15)';
      ctx.lineWidth = Math.max(1, metrics.strokePx * 0.1);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(outerR, innerR + metrics.strokePx), 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'shadow_card': {
      const margin = Math.max(8, Math.round(Math.min(sourceCanvas.width, sourceCanvas.height) * 0.08));
      const cardX = margin;
      const cardY = margin;
      const cardW = cw - margin * 2;
      const cardH = ch - margin * 2;

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, cw, ch);

      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
      ctx.shadowBlur = Math.max(8, margin * 0.9);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.max(3, Math.round(margin * 0.35));
      ctx.fillStyle = color;
      drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, metrics.radiusPx + 4);
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRectPath(ctx, px, py, pw, ph, metrics.radiusPx);
      ctx.clip();
      ctx.drawImage(sourceCanvas, px, py, pw, ph);
      ctx.restore();
      break;
    }

    case 'polaroid': {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(sourceCanvas, px, py, pw, ph);
      ctx.strokeStyle = isDarkHex(color) ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = Math.max(1, Math.round(metrics.strokePx * 0.08));
      ctx.strokeRect(px, py, pw, ph);

      const textColor = isDarkHex(color) ? '#f8fafc' : '#1e293b';
      const subColor = isDarkHex(color) ? 'rgba(248,250,252,0.72)' : '#64748b';
      const stripY = py + ph;
      const mainFont = Math.max(9, Math.round(metrics.bottomStripHeight * 0.29));
      const dateFont = Math.max(7, Math.round(metrics.bottomStripHeight * 0.2));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (nameLabel && dateLabel) {
        ctx.fillStyle = textColor;
        ctx.font = `600 ${mainFont}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(nameLabel, cw / 2, stripY + metrics.bottomStripHeight * 0.38, pw);
        ctx.fillStyle = subColor;
        ctx.font = `500 ${dateFont}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(dateLabel, cw / 2, stripY + metrics.bottomStripHeight * 0.68, pw);
      } else if (nameLabel || dateLabel) {
        ctx.fillStyle = textColor;
        ctx.font = `600 ${mainFont}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(nameLabel || dateLabel, cw / 2, stripY + metrics.bottomStripHeight * 0.5, pw);
      }
      break;
    }

    case 'gold_line': {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(sourceCanvas, px, py, pw, ph);

      const outerInset = Math.max(2, Math.round(metrics.strokePx * 0.35));
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, Math.round(metrics.strokePx * 0.28));
      ctx.strokeRect(outerInset, outerInset, cw - outerInset * 2, ch - outerInset * 2);

      const innerInset = px - Math.max(1, Math.round(metrics.strokePx * 0.2));
      ctx.lineWidth = Math.max(1, Math.round(metrics.strokePx * 0.14));
      ctx.strokeRect(innerInset, innerInset, cw - innerInset * 2, ch - innerInset * 2);
      break;
    }

    case 'corner_accents': {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(sourceCanvas, px, py, pw, ph);

      const len = Math.max(12, Math.round(Math.min(pw, ph) * 0.18));
      const thick = Math.max(2, Math.round(metrics.strokePx * 0.45));
      const off = Math.max(2, Math.round(metrics.strokePx * 0.4));
      ctx.strokeStyle = color;
      ctx.lineWidth = thick;
      ctx.lineCap = 'square';

      // Top-left
      ctx.beginPath();
      ctx.moveTo(off, off + len);
      ctx.lineTo(off, off);
      ctx.lineTo(off + len, off);
      // Top-right
      ctx.moveTo(cw - off - len, off);
      ctx.lineTo(cw - off, off);
      ctx.lineTo(cw - off, off + len);
      // Bottom-left
      ctx.moveTo(off, ch - off - len);
      ctx.lineTo(off, ch - off);
      ctx.lineTo(off + len, ch - off);
      // Bottom-right
      ctx.moveTo(cw - off - len, ch - off);
      ctx.lineTo(cw - off, ch - off);
      ctx.lineTo(cw - off, ch - off - len);
      ctx.stroke();
      break;
    }

    case 'name_date_strip': {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(sourceCanvas, px, py, pw, ph);

      const stripY = py + ph;
      const textColor = isDarkHex(color) ? '#f8fafc' : '#0f172a';
      const subColor = isDarkHex(color) ? 'rgba(248,250,252,0.78)' : '#475569';
      const mainFont = Math.max(9, Math.round(metrics.bottomStripHeight * 0.36));
      const dateFont = Math.max(7, Math.round(metrics.bottomStripHeight * 0.25));
      const showName = nameLabel || 'Your Name';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (dateLabel) {
        ctx.fillStyle = textColor;
        ctx.font = `700 ${mainFont}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(showName, cw / 2, stripY + metrics.bottomStripHeight * 0.37, pw);
        ctx.fillStyle = subColor;
        ctx.font = `500 ${dateFont}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(dateLabel, cw / 2, stripY + metrics.bottomStripHeight * 0.72, pw);
      } else {
        ctx.fillStyle = textColor;
        ctx.font = `700 ${mainFont}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(showName, cw / 2, stripY + metrics.bottomStripHeight * 0.52, pw);
      }
      break;
    }

    case 'id_card_unofficial': {
      // Card base
      ctx.fillStyle = '#ffffff';
      drawRoundedRectPath(ctx, 0, 0, cw, ch, metrics.radiusPx);
      ctx.fill();

      // Clip interior to rounded card
      ctx.save();
      drawRoundedRectPath(ctx, 0, 0, cw, ch, metrics.radiusPx);
      ctx.clip();

      // Header band
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, cw, metrics.headerHeight);
      const headerTextColor = isDarkHex(color) ? '#ffffff' : '#0f172a';
      const headerFont = Math.max(8, Math.round(metrics.headerHeight * 0.44));
      ctx.fillStyle = headerTextColor;
      ctx.font = `800 ${headerFont}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('UNOFFICIAL ID CARD', cw / 2, metrics.headerHeight / 2, cw - 12);

      // Photo area
      ctx.drawImage(sourceCanvas, px, py, pw, ph);

      // Bottom details strip
      const stripY = py + ph;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, stripY, cw, metrics.bottomStripHeight + metrics.strokePx);
      ctx.fillStyle = '#0f172a';
      const nameFont = Math.max(9, Math.round(metrics.bottomStripHeight * 0.31));
      const metaFont = Math.max(7, Math.round(metrics.bottomStripHeight * 0.2));
      ctx.font = `700 ${nameFont}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(nameLabel || 'Holder Name', cw / 2, stripY + metrics.bottomStripHeight * 0.32, pw);
      ctx.fillStyle = '#475569';
      ctx.font = `500 ${metaFont}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(
        dateLabel ? `${dateLabel} • UNOFFICIAL` : 'NOT FOR OFFICIAL USE',
        cw / 2,
        stripY + metrics.bottomStripHeight * 0.68,
        pw
      );

      // Diagonal subtle "UNOFFICIAL" stamp badge on corner
      ctx.save();
      const badgePad = Math.max(4, Math.round(pw * 0.04));
      const badgeFont = Math.max(7, Math.round(pw * 0.065));
      ctx.font = `800 ${badgeFont}px system-ui, -apple-system, sans-serif`;
      const badgeText = 'UNOFFICIAL';
      const tw = ctx.measureText(badgeText).width;
      const bw = tw + badgePad * 1.6;
      const bh = badgeFont + badgePad;
      const bx = px + pw - bw - badgePad * 0.5;
      const by = py + badgePad * 0.5;
      ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
      drawRoundedRectPath(ctx, bx, by, bw, bh, Math.max(3, Math.round(bh * 0.25)));
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, bx + bw / 2, by + bh / 2);
      ctx.restore();

      ctx.restore();

      // Card outer border
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, Math.round(metrics.strokePx * 0.55));
      drawRoundedRectPath(
        ctx,
        ctx.lineWidth / 2,
        ctx.lineWidth / 2,
        cw - ctx.lineWidth,
        ch - ctx.lineWidth,
        metrics.radiusPx
      );
      ctx.stroke();
      break;
    }

    default:
      return sourceCanvas;
  }

  return out;
}
