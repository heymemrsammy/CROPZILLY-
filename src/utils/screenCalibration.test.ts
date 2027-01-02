import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CSS_PX_PER_MM,
  ID_CARD_HEIGHT_MM,
  ID_CARD_WIDTH_MM,
  MAX_PX_PER_MM,
  MIN_PX_PER_MM,
  clampPxPerMm,
  computeDisplayedPhysicalBox,
  generateRulerTicks,
  getCardSizePx,
  resolvePhotoPhysicalMm
} from './screenCalibration';

describe('screenCalibration', () => {
  it('uses ISO/IEC 7810 ID-1 bank card dimensions and clamps pxPerMm safely', () => {
    assert.equal(ID_CARD_WIDTH_MM, 85.6);
    assert.equal(ID_CARD_HEIGHT_MM, 53.98);
    assert.equal(clampPxPerMm(0.2), MIN_PX_PER_MM);
    assert.equal(clampPxPerMm(25), MAX_PX_PER_MM);
    assert.equal(clampPxPerMm(Number.NaN), DEFAULT_CSS_PX_PER_MM);
  });

  it('computes card display pixels preserving the true aspect ratio', () => {
    const px = getCardSizePx(4);
    assert.equal(px.widthPx, Math.round(85.6 * 4));
    assert.equal(px.heightPx, Math.round(53.98 * 4));
  });

  it('resolves exact mm dimensions for standard presets and custom mm/cm/inch', () => {
    const passport = resolvePhotoPhysicalMm('passport', 35, 45, 'mm', 413, 531);
    assert.equal(passport.widthMm, 35);
    assert.equal(passport.heightMm, 45);
    assert.equal(passport.isEstimated, false);

    const customCm = resolvePhotoPhysicalMm('custom', 3.5, 4.5, 'cm', 413, 531);
    assert.equal(customCm.widthMm, 35);
    assert.equal(customCm.heightMm, 45);
    assert.equal(customCm.isEstimated, false);

    const customInch = resolvePhotoPhysicalMm('custom', 2, 2, 'inch', 600, 600);
    assert.equal(customInch.widthMm, 50.8);
    assert.equal(customInch.isEstimated, false);
  });

  it('flags pixel-based and original presets as estimated at 300 DPI', () => {
    const pxPreset = resolvePhotoPhysicalMm('custom', 600, 600, 'px', 600, 600);
    assert.equal(pxPreset.isEstimated, true);
    assert.ok(Math.abs(pxPreset.widthMm - 50.8) < 0.1);

    const origPreset = resolvePhotoPhysicalMm('original', 0, 0, 'mm', 300, 600);
    assert.equal(origPreset.isEstimated, true);
    assert.ok(Math.abs(origPreset.widthMm - 25.4) < 0.1);
  });

  it('detects horizontal overflow without silently shrinking and builds ruler ticks', () => {
    const box = computeDisplayedPhysicalBox(50.8, 50.8, 5, 220);
    assert.equal(box.widthPx, 254);
    assert.equal(box.overflowsContainer, true);

    const ticks = generateRulerTicks(35, 4);
    assert.equal(ticks[0].mm, 0);
    assert.equal(ticks[0].isMajor, true);
    assert.equal(ticks[1].mm, 5);
    assert.equal(ticks[1].isMajor, false);
    assert.equal(ticks[ticks.length - 1].mm, 35);
  });
});
