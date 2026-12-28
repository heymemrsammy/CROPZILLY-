export const TOUCH_ZOOM_MIN = 1;
export const TOUCH_ZOOM_MAX = 8;

export interface ViewPoint {
  x: number;
  y: number;
}

export interface PinchTransformInput {
  startZoom: number;
  startPan: ViewPoint;
  startDistance: number;
  currentDistance: number;
  startMidpoint: ViewPoint;
  currentMidpoint: ViewPoint;
  stageWidth: number;
  stageHeight: number;
  contentWidth: number;
  contentHeight: number;
}

export interface ViewTransformState {
  zoom: number;
  pan: ViewPoint;
}

export function clampViewZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return TOUCH_ZOOM_MIN;
  return Math.min(TOUCH_ZOOM_MAX, Math.max(TOUCH_ZOOM_MIN, Math.round(zoom * 100) / 100));
}

export function getTouchDistance(a: ViewPoint, b: ViewPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.hypot(dx, dy);
}

export function getTouchMidpoint(a: ViewPoint, b: ViewPoint): ViewPoint {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2
  };
}

export function clampViewPan(
  pan: ViewPoint,
  zoom: number,
  stageWidth: number,
  stageHeight: number,
  contentWidth: number,
  contentHeight: number
): ViewPoint {
  const safeZoom = clampViewZoom(zoom);
  if (safeZoom <= 1.001) {
    return { x: 0, y: 0 };
  }
  const scaledW = Math.max(0, contentWidth) * safeZoom;
  const scaledH = Math.max(0, contentHeight) * safeZoom;
  const safeStageW = Math.max(0, stageWidth);
  const safeStageH = Math.max(0, stageHeight);

  // Allow panning up to the overflowing edge plus a gentle 48px margin so corners stay reachable
  const maxX = Math.max(48, Math.max(0, (scaledW - safeStageW) / 2) + 48);
  const maxY = Math.max(48, Math.max(0, (scaledH - safeStageH) / 2) + 48);

  const safeX = Number.isFinite(pan.x) ? pan.x : 0;
  const safeY = Number.isFinite(pan.y) ? pan.y : 0;

  return {
    x: Math.round(Math.min(maxX, Math.max(-maxX, safeX)) * 10) / 10,
    y: Math.round(Math.min(maxY, Math.max(-maxY, safeY)) * 10) / 10
  };
}

/**
 * Computes new zoom & pan so the point directly between the two fingers stays
 * pinned under the fingers as they spread/pinch and drag.
 * Midpoints are expected relative to the stage center.
 */
export function computePinchTransform(input: PinchTransformInput): ViewTransformState {
  const safeStartDist = Math.max(1, input.startDistance);
  const safeCurrDist = Math.max(1, input.currentDistance);
  const rawZoom = input.startZoom * (safeCurrDist / safeStartDist);
  const zoom = clampViewZoom(rawZoom);

  if (zoom <= 1.001) {
    return { zoom: 1, pan: { x: 0, y: 0 } };
  }

  const ratio = zoom / Math.max(1, input.startZoom);
  // Keep the content coordinate that started at startMidpoint aligned under currentMidpoint
  const nextPan: ViewPoint = {
    x: input.currentMidpoint.x - (input.startMidpoint.x - input.startPan.x) * ratio,
    y: input.currentMidpoint.y - (input.startMidpoint.y - input.startPan.y) * ratio
  };

  return {
    zoom,
    pan: clampViewPan(
      nextPan,
      zoom,
      input.stageWidth,
      input.stageHeight,
      input.contentWidth,
      input.contentHeight
    )
  };
}

/**
 * Computes new zoom & pan around an arbitrary focal point (relative to stage center),
 * used for mouse wheel zoom as well as focal button zoom.
 */
export function computeZoomAroundPoint(
  currentZoom: number,
  currentPan: ViewPoint,
  targetZoom: number,
  focalPoint: ViewPoint,
  stageWidth: number,
  stageHeight: number,
  contentWidth: number,
  contentHeight: number
): ViewTransformState {
  const safeCurrZoom = clampViewZoom(currentZoom);
  const zoom = clampViewZoom(targetZoom);
  if (zoom <= 1.001) {
    return { zoom: 1, pan: { x: 0, y: 0 } };
  }
  const ratio = zoom / safeCurrZoom;
  const nextPan: ViewPoint = {
    x: focalPoint.x - (focalPoint.x - currentPan.x) * ratio,
    y: focalPoint.y - (focalPoint.y - currentPan.y) * ratio
  };
  return {
    zoom,
    pan: clampViewPan(nextPan, zoom, stageWidth, stageHeight, contentWidth, contentHeight)
  };
}

export function isDoubleTap(
  prevTap: { time: number; x: number; y: number } | null,
  nextTap: { time: number; x: number; y: number },
  maxIntervalMs = 300,
  maxDistancePx = 28
): boolean {
  if (!prevTap) return false;
  const dt = nextTap.time - prevTap.time;
  if (dt < 0 || dt > maxIntervalMs) return false;
  return getTouchDistance(prevTap, nextTap) <= maxDistancePx;
}
