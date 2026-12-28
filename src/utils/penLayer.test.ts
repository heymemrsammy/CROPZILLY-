import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PEN_SETTINGS,
  PEN_COLOR_SWATCHES,
  clonePenStrokes,
  getStrokeCompositeParams,
  isPenLayerEmpty,
  normalizeStraightLinePoints,
  type PenStroke
} from './penLayer';

test('pen layer defaults and swatches are valid', () => {
  assert.equal(DEFAULT_PEN_SETTINGS.style, 'pen');
  assert.equal(DEFAULT_PEN_SETTINGS.straightLine, false);
  assert.ok(DEFAULT_PEN_SETTINGS.opacityPct >= 1 && DEFAULT_PEN_SETTINGS.opacityPct <= 100);
  assert.ok(PEN_COLOR_SWATCHES.length >= 6);
  for (const sw of PEN_COLOR_SWATCHES) {
    assert.match(sw.hex, /^#[0-9A-Fa-f]{6}$/);
  }
});

test('getStrokeCompositeParams distinguishes pen, marker, and highlighter styles', () => {
  const pen = getStrokeCompositeParams('pen', 10, 100);
  const marker = getStrokeCompositeParams('marker', 10, 100);
  const highlighter = getStrokeCompositeParams('highlighter', 10, 100);

  assert.equal(pen.lineWidth, 10);
  assert.equal(pen.globalAlpha, 1);
  assert.equal(pen.lineCap, 'round');

  assert.ok(marker.lineWidth > pen.lineWidth);
  assert.ok(marker.globalAlpha < pen.globalAlpha);

  assert.ok(highlighter.lineWidth > marker.lineWidth);
  assert.ok(highlighter.globalAlpha < marker.globalAlpha);
  assert.equal(highlighter.lineCap, 'square');
  assert.equal(highlighter.globalCompositeOperation, 'multiply');
});

test('normalizeStraightLinePoints keeps only start and end coordinates', () => {
  const pts = normalizeStraightLinePoints({ x: 10, y: 20 }, { x: 150, y: 80 });
  assert.deepEqual(pts, [
    { x: 10, y: 20 },
    { x: 150, y: 80 }
  ]);
});

test('clonePenStrokes performs a deep copy so Cancel restores snapshots safely', () => {
  const original: PenStroke[] = [
    {
      id: 's1',
      style: 'pen',
      color: '#2563EB',
      sizePx: 6,
      opacityPct: 90,
      straightLine: false,
      points: [{ x: 1, y: 2 }, { x: 3, y: 4 }]
    }
  ];
  const copy = clonePenStrokes(original);
  copy[0].points[0].x = 999;
  assert.equal(original[0].points[0].x, 1);
});

test('isPenLayerEmpty handles empty and populated stroke lists', () => {
  assert.equal(isPenLayerEmpty([]), true);
  assert.equal(isPenLayerEmpty(null), true);
  assert.equal(
    isPenLayerEmpty([
      { id: 'empty', style: 'pen', color: '#000000', sizePx: 4, opacityPct: 100, straightLine: false, points: [] }
    ]),
    true
  );
  assert.equal(
    isPenLayerEmpty([
      { id: 'ok', style: 'marker', color: '#DC2626', sizePx: 8, opacityPct: 80, straightLine: true, points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }
    ]),
    false
  );
});
