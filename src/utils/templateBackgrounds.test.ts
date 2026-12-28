import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKGROUND_CATEGORY_META,
  BACKGROUND_CATEGORY_ORDER,
  BACKGROUND_DESIGN_PRESETS,
  DEFAULT_BACKGROUND_SLIDERS,
  clampBackgroundSliders,
  computePersonShadowParams,
  createBackgroundStateFromPreset,
  drawCodeBackgroundOnContext,
  getBackgroundPresetById,
  hasActiveTemplateBackground,
  toggleBackgroundFavouriteList
} from './templateBackgrounds';

function createMockCanvasContext() {
  const calls: string[] = [];
  const makeGradient = () => ({ addColorStop: () => { calls.push('addColorStop'); } });
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    filter: 'none',
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    translate: () => calls.push('translate'),
    rotate: () => calls.push('rotate'),
    beginPath: () => calls.push('beginPath'),
    closePath: () => calls.push('closePath'),
    moveTo: () => calls.push('moveTo'),
    lineTo: () => calls.push('lineTo'),
    arc: () => calls.push('arc'),
    ellipse: () => calls.push('ellipse'),
    fill: () => calls.push('fill'),
    stroke: () => calls.push('stroke'),
    fillRect: () => calls.push('fillRect'),
    strokeRect: () => calls.push('strokeRect'),
    drawImage: () => calls.push('drawImage'),
    createLinearGradient: () => { calls.push('createLinearGradient'); return makeGradient(); },
    createRadialGradient: () => { calls.push('createRadialGradient'); return makeGradient(); }
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

test('BACKGROUND_DESIGN_PRESETS exposes all 20 required designs grouped into exact category counts', () => {
  assert.equal(BACKGROUND_DESIGN_PRESETS.length, 20);
  const expectedCounts: Record<string, number> = { studio: 4, gradient: 5, pattern: 5, texture: 3, professional: 3 };
  for (const cat of BACKGROUND_CATEGORY_ORDER) {
    assert.equal(BACKGROUND_DESIGN_PRESETS.filter((p) => p.category === cat).length, expectedCounts[cat]);
    assert.equal(BACKGROUND_CATEGORY_META[cat].count, expectedCounts[cat]);
  }
  assert.equal(new Set(BACKGROUND_DESIGN_PRESETS.map((p) => p.id)).size, 20);
});

test('getBackgroundPresetById and createBackgroundStateFromPreset return clean defaults', () => {
  const preset = getBackgroundPresetById('soft_bokeh');
  assert.equal(preset.name, 'Soft Bokeh');
  assert.equal(preset.category, 'pattern');
  const state = createBackgroundStateFromPreset('soft_bokeh', false);
  assert.equal(state.backgroundId, 'soft_bokeh');
  assert.equal(state.sliders.color, preset.defaultColor);
  assert.equal(state.sliders.shadow, false);
  assert.equal(hasActiveTemplateBackground(state), true);
  assert.equal(hasActiveTemplateBackground({ backgroundId: null, sliders: DEFAULT_BACKGROUND_SLIDERS }), false);
});

test('clampBackgroundSliders enforces bounds and preserves valid hex overrides', () => {
  const clamped = clampBackgroundSliders({ color: '#7c3aed', blur: 99, brightness: -120, patternSize: 2, shadow: true }, '#000000');
  assert.equal(clamped.color, '#7C3AED');
  assert.equal(clamped.blur, 24);
  assert.equal(clamped.brightness, -50);
  assert.equal(clamped.patternSize, 10);
  assert.equal(clamped.shadow, true);
  assert.equal(clampBackgroundSliders({ color: 'bad' }, '#123456').color, '#123456');
});

test('computePersonShadowParams scales proportionally across thumbnail, preview, and 300 DPI print', () => {
  const thumb = computePersonShadowParams(110, 140);
  const print = computePersonShadowParams(1100, 1400);
  assert.ok(Math.abs(print.shadowBlur / thumb.shadowBlur - 10) < 0.05);
  assert.ok(Math.abs(print.shadowOffsetX / thumb.shadowOffsetX - 10) < 0.05);
  assert.ok(Math.abs(print.shadowOffsetY / thumb.shadowOffsetY - 10) < 0.05);
});

test('toggleBackgroundFavouriteList toggles background IDs without mutating original array', () => {
  const initial = ['grey_backdrop' as const];
  const added = toggleBackgroundFavouriteList([...initial], 'soft_bokeh');
  assert.deepEqual(added, ['grey_backdrop', 'soft_bokeh']);
  assert.deepEqual(toggleBackgroundFavouriteList(added, 'grey_backdrop'), ['soft_bokeh']);
  assert.deepEqual(initial, ['grey_backdrop']);
});

test('drawCodeBackgroundOnContext executes cleanly for all 20 presets including custom colour, brightness, and pattern size', () => {
  for (const preset of BACKGROUND_DESIGN_PRESETS) {
    const { ctx, calls } = createMockCanvasContext();
    drawCodeBackgroundOnContext(ctx, 300, 380, {
      backgroundId: preset.id,
      sliders: { color: '#7C3AED', blur: 0, brightness: 15, patternSize: 75, shadow: true }
    });
    assert.ok(calls.length > 0 && calls.includes('fillRect'), `Expected draw calls for ${preset.id}`);
  }
});
