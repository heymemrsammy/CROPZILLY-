import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  GUIDE_BG_SWATCHES,
  GUIDE_SIZE_PRESETS,
  GUIDE_UPSCALE_TIERS,
  STUDIO_GUIDE_ARTICLES,
  interpolateCompressionKb
} from '../data/studioGuidesData';

test('STUDIO_GUIDE_ARTICLES defines all 6 required feature guides with SEO copy', () => {
  assert.equal(STUDIO_GUIDE_ARTICLES.length, 6);

  const ids = new Set(STUDIO_GUIDE_ARTICLES.map((a) => a.id));
  assert.equal(ids.size, 6);

  assert.deepEqual(
    STUDIO_GUIDE_ARTICLES.map((a) => a.title),
    [
      'Instant Studio Backgrounds, Custom Hex Colours & Name/Date Strips',
      'Exact 300 DPI Passport, Stamp & Visa Sizing with Auto-Center',
      'Precision Hair Edge Cleanup, Color Spill Removal & Refine Brush',
      'Portal KB Compressor (Under 50 KB) & Smart Photo Quality Report',
      'Multi-Copy 4×6 & A4 Print Sheet Generator with Cut Guides',
      'On-Device 2K & 4K High-Resolution Upscaler (Fast, High & Ultra)'
    ]
  );

  for (const article of STUDIO_GUIDE_ARTICLES) {
    assert.ok(article.paragraphs.length >= 2, `Article ${article.id} must have rich SEO paragraphs`);
    assert.ok(article.highlights.length >= 3, `Article ${article.id} must have highlights`);
    for (const p of article.paragraphs) {
      assert.ok(p.length >= 120, `Article ${article.id} paragraph should be medium-length`);
    }
  }
});

test('Interactive widget datasets expose required swatches, DPI presets, and upscale tiers', () => {
  assert.deepEqual(
    GUIDE_BG_SWATCHES.map((s) => s.label),
    ['White', 'Light Blue', 'Dark Blue']
  );
  assert.deepEqual(
    GUIDE_SIZE_PRESETS.map((p) => p.label),
    ['20×25 mm', '35×45 mm', '2×2 in']
  );
  assert.deepEqual(
    GUIDE_UPSCALE_TIERS.map((t) => t.label),
    ['Standard', '2K', '4K']
  );
});

test('interpolateCompressionKb drops monotonically from 1188 KB down to 46 KB', () => {
  assert.equal(interpolateCompressionKb(0), 1188);
  assert.equal(interpolateCompressionKb(1), 46);
  const mid = interpolateCompressionKb(0.5);
  assert.ok(mid < 1188 && mid > 46);
  assert.equal(interpolateCompressionKb(-1), 1188);
  assert.equal(interpolateCompressionKb(2), 46);
});
