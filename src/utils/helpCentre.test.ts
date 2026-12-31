import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BEST_RESULTS_PAIRS,
  HELP_CENTRE_TABS,
  HELP_FAQ_ITEMS,
  HOW_TO_GUIDES,
  SAMPLE_CASES,
  TIMELINE_STEPS,
  filterHowToGuides
} from '../data/helpCentreData';

test('Help Centre defines exact 5 tabs, 5 timeline steps, 4 Do/Dont pairs, and 8 honest FAQs', () => {
  assert.deepEqual(
    HELP_CENTRE_TABS.map((t) => t.label),
    ['How to Use', 'How To', 'Samples', 'Best Results', 'FAQ']
  );
  assert.equal(TIMELINE_STEPS.length, 5);
  assert.equal(BEST_RESULTS_PAIRS.length, 4);
  assert.equal(HELP_FAQ_ITEMS.length, 8);
  assert.ok(SAMPLE_CASES.length >= 3);
});

test('Help Centre IDs are unique across guides, samples, pairs, and FAQs', () => {
  const checkUnique = (ids: string[]) => assert.equal(new Set(ids).size, ids.length);
  checkUnique(TIMELINE_STEPS.map((s) => s.id));
  checkUnique(HOW_TO_GUIDES.map((g) => g.id));
  checkUnique(SAMPLE_CASES.map((s) => s.id));
  checkUnique(BEST_RESULTS_PAIRS.map((p) => p.id));
  checkUnique(HELP_FAQ_ITEMS.map((f) => f.id));
});

test('filterHowToGuides filters cleanly by category and search query', () => {
  assert.equal(filterHowToGuides(HOW_TO_GUIDES, '', 'All').length, HOW_TO_GUIDES.length);
  const printOnly = filterHowToGuides(HOW_TO_GUIDES, '', 'Print');
  assert.ok(printOnly.length >= 1 && printOnly.every((g) => g.category === 'Print'));
  const kbMatch = filterHowToGuides(HOW_TO_GUIDES, '50 kb', 'All');
  assert.ok(kbMatch.some((g) => g.id === 'compress-under-50kb'));
  assert.equal(filterHowToGuides(HOW_TO_GUIDES, 'zzzz-no-match', 'All').length, 0);
});

test('FAQ honestly covers cloud HD limits, privacy, sizes, and rejection risk', () => {
  const joined = HELP_FAQ_ITEMS.map((f) => `${f.question} ${f.answer}`).join(' ').toLowerCase();
  assert.match(joined, /limit|quota/);
  assert.match(joined, /third-party cloud server/);
  assert.match(joined, /300 dpi/);
  assert.match(joined, /reject/);
});
