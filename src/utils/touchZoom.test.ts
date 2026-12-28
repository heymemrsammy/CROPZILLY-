import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampViewPan,
  clampViewZoom,
  computePinchTransform,
  computeZoomAroundPoint,
  getTouchDistance,
  getTouchMidpoint,
  isDoubleTap
} from './touchZoom';

test('clampViewZoom keeps zoom within 1x–8x and handles invalid numbers', () => {
  assert.equal(clampViewZoom(0.4), 1);
  assert.equal(clampViewZoom(1), 1);
  assert.equal(clampViewZoom(3.456), 3.46);
  assert.equal(clampViewZoom(12), 8);
  assert.equal(clampViewZoom(Number.NaN), 1);
  assert.equal(clampViewZoom(Number.POSITIVE_INFINITY), 1);
});

test('getTouchDistance and getTouchMidpoint compute geometry accurately', () => {
  assert.equal(getTouchDistance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.deepEqual(getTouchMidpoint({ x: 10, y: 20 }, { x: 30, y: 60 }), { x: 20, y: 40 });
});

test('computePinchTransform zooms around finger midpoint without shifting pinned point', () => {
  const res = computePinchTransform({
    startZoom: 1,
    startPan: { x: 0, y: 0 },
    startDistance: 50,
    currentDistance: 100,
    startMidpoint: { x: 40, y: -30 },
    currentMidpoint: { x: 40, y: -30 },
    stageWidth: 360,
    stageHeight: 500,
    contentWidth: 300,
    contentHeight: 400
  });
  assert.equal(res.zoom, 2);
  assert.equal(res.pan.x, -40);
  assert.equal(res.pan.y, 30);
});

test('computePinchTransform clamps zoom to 8x and resets pan at 1x', () => {
  const zoomedOut = computePinchTransform({
    startZoom: 2,
    startPan: { x: 50, y: -20 },
    startDistance: 100,
    currentDistance: 20,
    startMidpoint: { x: 0, y: 0 },
    currentMidpoint: { x: 0, y: 0 },
    stageWidth: 360,
    stageHeight: 500,
    contentWidth: 300,
    contentHeight: 400
  });
  assert.equal(zoomedOut.zoom, 1);
  assert.deepEqual(zoomedOut.pan, { x: 0, y: 0 });

  const maxed = computePinchTransform({
    startZoom: 3,
    startPan: { x: 0, y: 0 },
    startDistance: 20,
    currentDistance: 200,
    startMidpoint: { x: 0, y: 0 },
    currentMidpoint: { x: 0, y: 0 },
    stageWidth: 360,
    stageHeight: 500,
    contentWidth: 300,
    contentHeight: 400
  });
  assert.equal(maxed.zoom, 8);
});

test('clampViewPan prevents panning content completely off stage', () => {
  assert.deepEqual(clampViewPan({ x: 100, y: -100 }, 1, 360, 500, 300, 400), { x: 0, y: 0 });
  const clamped = clampViewPan({ x: 5000, y: -5000 }, 2, 360, 500, 300, 400);
  assert.ok(clamped.x < 500 && clamped.x > 0);
  assert.ok(clamped.y > -500 && clamped.y < 0);
});

test('computeZoomAroundPoint keeps focal point anchored', () => {
  const out = computeZoomAroundPoint(1, { x: 0, y: 0 }, 3, { x: 25, y: 15 }, 400, 500, 320, 420);
  assert.equal(out.zoom, 3);
  assert.equal(out.pan.x, -50);
  assert.equal(out.pan.y, -30);
});

test('isDoubleTap matches quick nearby taps only', () => {
  assert.equal(isDoubleTap(null, { time: 100, x: 50, y: 50 }), false);
  assert.equal(isDoubleTap({ time: 100, x: 50, y: 50 }, { time: 320, x: 58, y: 56 }), true);
  assert.equal(isDoubleTap({ time: 100, x: 50, y: 50 }, { time: 520, x: 50, y: 50 }), false);
  assert.equal(isDoubleTap({ time: 100, x: 50, y: 50 }, { time: 200, x: 120, y: 50 }), false);
});
