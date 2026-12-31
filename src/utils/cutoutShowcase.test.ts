import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOWCASE_CATEGORIES, SHOWCASE_CARD_META } from '../data/cutoutShowcaseData';

test('SHOWCASE_CATEGORIES includes all 4 required tabs with unique IDs', () => {
  assert.deepEqual(
    SHOWCASE_CATEGORIES.map((c) => c.label),
    ['Passport & CNIC', 'Stamp Size', 'Student & Exam', 'CV & Profile']
  );
  const ids = new Set(SHOWCASE_CATEGORIES.map((c) => c.id));
  assert.equal(ids.size, 4);
});

test('SHOWCASE_CARD_META defines all 4 card roles with required badges', () => {
  assert.equal(SHOWCASE_CARD_META.length, 4);
  assert.equal(SHOWCASE_CARD_META[0].badge, 'Original');
  assert.equal(SHOWCASE_CARD_META[1].badge, 'AI Cutout');
  assert.equal(SHOWCASE_CARD_META[2].badge, '300 DPI Ready');
  assert.equal(SHOWCASE_CARD_META[3].role, 'studio');
});

test('Each category uses local /samples/ paths and Royal Blue or Pure White solid backdrop', () => {
  for (const cat of SHOWCASE_CATEGORIES) {
    assert.ok(cat.solidBg === '#1d4ed8' || cat.solidBg === '#ffffff');
    for (const path of Object.values(cat.samplePaths)) {
      assert.ok(path.startsWith('/samples/'));
    }
  }
});
