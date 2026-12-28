import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_TEMPLATE_FRAME_STATE,
  TEMPLATE_FRAME_PRESETS,
  clampFrameWidth,
  computeFrameLayoutMetrics,
  createFrameStateFromPreset,
  getFramePresetById,
  hasActiveTemplateFrame,
  normalizeFrameHex,
  toggleFrameFavouriteList
} from './templateFrames';

test('TEMPLATE_FRAME_PRESETS exposes all 10 required frames including unofficial ID card', () => {
  assert.equal(TEMPLATE_FRAME_PRESETS.length, 10);
  const ids = TEMPLATE_FRAME_PRESETS.map((p) => p.id);
  assert.deepEqual(ids, [
    'thin_white',
    'thin_black',
    'rounded',
    'circle',
    'shadow_card',
    'polaroid',
    'gold_line',
    'corner_accents',
    'name_date_strip',
    'id_card_unofficial'
  ]);
  const idCard = getFramePresetById('id_card_unofficial');
  assert.equal(idCard?.unofficial, true);
  assert.ok((idCard?.subtitle || '').toLowerCase().includes('unofficial'));
});

test('hasActiveTemplateFrame and createFrameStateFromPreset manage frame state cleanly', () => {
  assert.equal(hasActiveTemplateFrame(DEFAULT_TEMPLATE_FRAME_STATE), false);
  assert.equal(hasActiveTemplateFrame(null), false);

  const polaroid = createFrameStateFromPreset('polaroid', { nameText: 'Amina', dateText: '2026' });
  assert.equal(hasActiveTemplateFrame(polaroid), true);
  assert.equal(polaroid.presetId, 'polaroid');
  assert.equal(polaroid.nameText, 'Amina');
  assert.equal(polaroid.dateText, '2026');

  const cleared = createFrameStateFromPreset('none');
  assert.equal(hasActiveTemplateFrame(cleared), false);
});

test('computeFrameLayoutMetrics produces valid geometry for every frame type', () => {
  for (const preset of TEMPLATE_FRAME_PRESETS) {
    const state = createFrameStateFromPreset(preset.id);
    const m = computeFrameLayoutMetrics(300, 400, state);
    assert.ok(m.canvasWidth >= 300, `${preset.id} width`);
    assert.ok(m.canvasHeight >= 400, `${preset.id} height`);
    assert.ok(m.photoX >= 0 && m.photoY >= 0, `${preset.id} offsets`);
    if (preset.id === 'circle') {
      assert.equal(m.canvasWidth, m.canvasHeight);
    }
    if (preset.id === 'polaroid' || preset.id === 'name_date_strip') {
      assert.ok(m.bottomStripHeight > 0);
    }
    if (preset.id === 'id_card_unofficial') {
      assert.ok(m.headerHeight > 0);
      assert.ok(m.bottomStripHeight > 0);
    }
  }
});

test('clampFrameWidth, normalizeFrameHex, and toggleFrameFavouriteList behave safely', () => {
  assert.equal(clampFrameWidth(0), 2);
  assert.equal(clampFrameWidth(14.7), 15);
  assert.equal(clampFrameWidth(99), 30);
  assert.equal(clampFrameWidth(Number.NaN), 8);

  assert.equal(normalizeFrameHex('#fff'), '#ffffff');
  assert.equal(normalizeFrameHex('#C9A227'), '#c9a227');
  assert.equal(normalizeFrameHex('invalid', '#111827'), '#111827');

  const initial = ['polaroid'];
  const added = toggleFrameFavouriteList(initial, 'gold_line');
  assert.deepEqual(added, ['polaroid', 'gold_line']);
  assert.deepEqual(initial, ['polaroid']);
  assert.deepEqual(toggleFrameFavouriteList(added, 'polaroid'), ['gold_line']);
});
