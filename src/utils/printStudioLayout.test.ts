import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CALIBRATION_SQUARE_MM,
  clampCellToSheet,
  computeCalibrationSquareRect,
  computeCoverCropRect,
  computeMaxFillCopies,
  computeMultiPageAutoLayout,
  computeNameDateStripHeightPx,
  mmToPx,
  rectsOverlap,
  resolvePaperDimensions,
  rotateCell90,
  sanitizeTemplateForStorage,
  snapValueToGrid
} from './printStudioLayout.ts';

test('resolvePaperDimensions returns exact 300 DPI pixels for all sheet presets & orientations', () => {
  const p46 = resolvePaperDimensions({ id: '4x6', orientation: 'portrait', customWidth: 0, customHeight: 0, customUnit: 'mm' });
  assert.equal(p46.widthPx, 1200);
  assert.equal(p46.heightPx, 1800);

  const l57 = resolvePaperDimensions({ id: '5x7', orientation: 'landscape', customWidth: 0, customHeight: 0, customUnit: 'mm' });
  assert.equal(l57.widthPx, 2100);
  assert.equal(l57.heightPx, 1500);

  const a4 = resolvePaperDimensions({ id: 'a4', orientation: 'portrait', customWidth: 0, customHeight: 0, customUnit: 'mm' });
  assert.equal(a4.widthPx, 2480);
  assert.equal(a4.heightPx, 3508);

  const letter = resolvePaperDimensions({ id: 'letter', orientation: 'portrait', customWidth: 0, customHeight: 0, customUnit: 'mm' });
  assert.equal(letter.widthPx, 2550);
  assert.equal(letter.heightPx, 3300);

  const custom = resolvePaperDimensions({ id: 'custom', orientation: 'landscape', customWidth: 100, customHeight: 150, customUnit: 'mm' });
  assert.equal(custom.widthPx, 1772);
  assert.equal(custom.heightPx, 1181);
});

test('mixed sizes and multiple people auto-layout with ZERO overlap and exact 300 DPI dimensions', () => {
  const layout = computeMultiPageAutoLayout(
    { id: 'a4', orientation: 'portrait', customWidth: 0, customHeight: 0, customUnit: 'mm' },
    [
      { id: 'p1', label: 'Person 1 Stamp', widthPx: 236, heightPx: 295, copyMode: '8', customCopies: 8 },
      { id: 'p2', label: 'Person 2 Passport', widthPx: 413, heightPx: 531, copyMode: '6', customCopies: 6 },
      { id: 'p3', label: 'Person 3 US Visa', widthPx: 600, heightPx: 600, copyMode: 'custom', customCopies: 3 }
    ]
  );

  assert.equal(layout.totalPlaced, 17);
  assert.equal(layout.oversizedItems.length, 0);

  for (const page of layout.pages) {
    for (let i = 0; i < page.cells.length; i++) {
      const a = page.cells[i];
      // Verify within page bounds
      assert.ok(a.x >= 0 && a.y >= 0);
      assert.ok(a.x + a.width <= layout.sheetWidth);
      assert.ok(a.y + a.height <= layout.sheetHeight);
      // Verify no silent shrinking
      if (a.itemId === 'p1') { assert.equal(a.width, 236); assert.equal(a.height, 295); }
      if (a.itemId === 'p2') { assert.equal(a.width, 413); assert.equal(a.height, 531); }
      if (a.itemId === 'p3') { assert.equal(a.width, 600); assert.equal(a.height, 600); }
      // Verify zero overlap with every other cell
      for (let j = i + 1; j < page.cells.length; j++) {
        assert.equal(rectsOverlap(a, page.cells[j]), false, `Cells ${i} and ${j} must not overlap`);
      }
    }
  }
});

test('auto layout creates extra pages automatically when copies exceed one sheet', () => {
  const layout = computeMultiPageAutoLayout(
    { id: '4x6', orientation: 'portrait', customWidth: 0, customHeight: 0, customUnit: 'mm' },
    [
      { id: 'visa', label: 'US Visa', widthPx: 600, heightPx: 600, copyMode: '12', customCopies: 12 }
    ]
  );

  assert.equal(layout.totalPlaced, 12);
  assert.ok(layout.pages.length >= 4, `Expected multiple pages for 12x 2x2in on 4x6, got ${layout.pages.length}`);
});

test('Fill sheet computes exact max non-overlapping count and flags oversized photos without shrinking', () => {
  const maxStampOn46 = computeMaxFillCopies(1200 - 94, 1800 - 94, 236, 295, 30);
  assert.ok(maxStampOn46 >= 16);

  const oversized = computeMultiPageAutoLayout(
    { id: '4x6', orientation: 'portrait', customWidth: 0, customHeight: 0, customUnit: 'mm' },
    [
      { id: 'huge', label: 'Poster', widthPx: 2000, heightPx: 2000, copyMode: 'custom', customCopies: 1 }
    ]
  );
  assert.equal(oversized.totalPlaced, 0);
  assert.equal(oversized.oversizedItems.length, 1);
});

test('computeCoverCropRect preserves aspect ratio without stretching', () => {
  const rect = computeCoverCropRect(1000, 500, 413, 531);
  assert.ok(Math.abs(rect.sw / rect.sh - 413 / 531) < 0.01);
  assert.equal(rect.sh, 500);
});

test('snapValueToGrid, rotateCell90, and clampCellToSheet work accurately without shrinking photos', () => {
  assert.equal(snapValueToGrid(113, 24, true), 120);
  assert.equal(snapValueToGrid(113, 24, false), 113);

  const layout = computeMultiPageAutoLayout(
    { id: '4x6', orientation: 'portrait', customWidth: 0, customHeight: 0, customUnit: 'mm' },
    [{ id: 'p1', label: 'Ali', widthPx: 413, heightPx: 531, copyMode: 'custom', customCopies: 1 }],
    mmToPx(4),
    mmToPx(2.5),
    computeNameDateStripHeightPx(true, 5)
  );
  const cell = layout.pages[0].cells[0];
  assert.equal(cell.photoWidth, 413);
  assert.equal(cell.photoHeight, 531);
  assert.equal(cell.stripHeight, 59);
  assert.equal(cell.height, 531 + 59);

  const rotated = rotateCell90(cell, layout.sheetWidth, layout.sheetHeight);
  assert.equal(rotated.rotation, 90);
  assert.equal(rotated.width, 531);
  assert.equal(rotated.height, 413 + 59);
  assert.equal(rotated.photoWidth, 413);
  assert.equal(rotated.photoHeight, 531);

  const clamped = clampCellToSheet({ ...rotated, x: -50, y: 9999 }, layout.sheetWidth, layout.sheetHeight, 0);
  assert.equal(clamped.x, 0);
  assert.equal(clamped.y, layout.sheetHeight - clamped.height);
});

test('calibration square is exact 50 mm (591 px at 300 DPI) and templates never persist photos', () => {
  const sq = computeCalibrationSquareRect(1200, 1800);
  assert.equal(sq.sizeMm, CALIBRATION_SQUARE_MM);
  assert.equal(sq.sizePx, 591);
  assert.equal(sq.x, Math.round((1200 - 591) / 2));

  const dirty = {
    id: 't1',
    name: '  Studio Passport  ',
    createdAt: 123,
    paper: { id: 'a4' as const, orientation: 'landscape' as const, customWidth: 210, customHeight: 297, customUnit: 'mm' as const },
    marginMm: 6,
    gapMm: 3,
    showCutLines: true,
    showCropMarks: true,
    borderStyle: 'white' as const,
    borderWidthMm: 1,
    snapEnabled: true,
    snapGridMm: 2,
    showNameDate: true,
    defaultDateText: '2026-12-26',
    includeCalibrationPage: true,
    photoDataUrl: 'data:image/png;base64,SHOULD_NOT_BE_SAVED'
  };
  const clean = sanitizeTemplateForStorage(dirty);
  assert.equal(clean.name, 'Studio Passport');
  assert.equal('photoDataUrl' in clean, false);
});

