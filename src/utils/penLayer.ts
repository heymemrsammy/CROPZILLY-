export type PenToolStyle = 'pen' | 'marker' | 'highlighter';

export interface PenPoint {
  x: number;
  y: number;
}

export interface PenStroke {
  id: string;
  style: PenToolStyle;
  color: string;
  sizePx: number; // source image pixels
  opacityPct: number; // 1 to 100
  straightLine: boolean;
  points: PenPoint[];
}

export interface PenSettings {
  style: PenToolStyle;
  color: string;
  sizePx: number; // 1 to 60 source image pixels
  opacityPct: number; // 10 to 100
  straightLine: boolean;
}

export const PEN_COLOR_SWATCHES: { hex: string; label: string }[] = [
  { hex: '#0F172A', label: 'Ink Black' },
  { hex: '#2563EB', label: 'Royal Blue' },
  { hex: '#DC2626', label: 'Red' },
  { hex: '#16A34A', label: 'Green' },
  { hex: '#FACC15', label: 'Yellow' },
  { hex: '#FFFFFF', label: 'White' }
];

export const DEFAULT_PEN_SETTINGS: PenSettings = {
  style: 'pen',
  color: '#2563EB',
  sizePx: 6,
  opacityPct: 100,
  straightLine: false
};

export interface StrokeCompositeParams {
  lineWidth: number;
  globalAlpha: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  globalCompositeOperation: GlobalCompositeOperation;
}

export function getStrokeCompositeParams(
  style: PenToolStyle,
  sizePx: number,
  opacityPct: number
): StrokeCompositeParams {
  const safeSize = Math.max(1, Number.isFinite(sizePx) ? sizePx : 4);
  const safeOpacity = Math.max(0.01, Math.min(1, (Number.isFinite(opacityPct) ? opacityPct : 100) / 100));

  if (style === 'marker') {
    return {
      lineWidth: safeSize * 1.45,
      globalAlpha: Number((safeOpacity * 0.72).toFixed(3)),
      lineCap: 'round',
      lineJoin: 'round',
      globalCompositeOperation: 'source-over'
    };
  }

  if (style === 'highlighter') {
    return {
      lineWidth: safeSize * 2.4,
      globalAlpha: Number((safeOpacity * 0.34).toFixed(3)),
      lineCap: 'square',
      lineJoin: 'bevel',
      globalCompositeOperation: 'multiply'
    };
  }

  return {
    lineWidth: safeSize,
    globalAlpha: Number(safeOpacity.toFixed(3)),
    lineCap: 'round',
    lineJoin: 'round',
    globalCompositeOperation: 'source-over'
  };
}

export function normalizeStraightLinePoints(start: PenPoint, end: PenPoint): [PenPoint, PenPoint] {
  return [
    { x: start.x, y: start.y },
    { x: end.x, y: end.y }
  ];
}

export function clonePenStrokes(strokes: PenStroke[]): PenStroke[] {
  return strokes.map((s) => ({
    ...s,
    points: s.points.map((p) => ({ x: p.x, y: p.y }))
  }));
}

export function isPenLayerEmpty(strokes: PenStroke[] | null | undefined): boolean {
  if (!strokes || strokes.length === 0) return true;
  return strokes.every((s) => s.points.length === 0);
}

export function createPenStrokeId(): string {
  return `pen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function renderPenStrokeOnContext(
  ctx: CanvasRenderingContext2D,
  stroke: PenStroke
): void {
  if (!stroke.points || stroke.points.length === 0) return;

  const params = getStrokeCompositeParams(stroke.style, stroke.sizePx, stroke.opacityPct);
  ctx.save();
  ctx.globalCompositeOperation = params.globalCompositeOperation;
  ctx.globalAlpha = params.globalAlpha;
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = params.lineWidth;
  ctx.lineCap = params.lineCap;
  ctx.lineJoin = params.lineJoin;

  const pts = stroke.straightLine && stroke.points.length >= 2
    ? normalizeStraightLinePoints(stroke.points[0], stroke.points[stroke.points.length - 1])
    : stroke.points;

  if (pts.length === 1) {
    const r = Math.max(0.5, params.lineWidth / 2);
    ctx.beginPath();
    if (params.lineCap === 'square') {
      ctx.rect(pts[0].x - r, pts[0].y - r, r * 2, r * 2);
    } else {
      ctx.arc(pts[0].x, pts[0].y, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (stroke.straightLine || pts.length === 2) {
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
  ctx.restore();
}

export function renderPenStrokesToContext(
  ctx: CanvasRenderingContext2D,
  strokes: PenStroke[],
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);
  if (isPenLayerEmpty(strokes)) return;
  for (const stroke of strokes) {
    renderPenStrokeOnContext(ctx, stroke);
  }
}

export function buildPenLayerCanvas(
  strokes: PenStroke[],
  width: number,
  height: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || isPenLayerEmpty(strokes)) return null;
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const canvas = document.createElement('canvas');
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  renderPenStrokesToContext(ctx, strokes, safeW, safeH);
  return canvas;
}
