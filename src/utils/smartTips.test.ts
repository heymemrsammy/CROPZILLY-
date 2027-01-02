import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SMART_TIPS, getSmartTipsForStep } from './smartTips';

describe('smartTips', () => {
  it('covers all 6 required core topics with Show me selectors', () => {
    const ids = SMART_TIPS.map((t) => t.id);
    for (const required of ['brush-tricks', 'hair-edges', 'lighting', 'contrast', 'print-100', 'kb-limit']) {
      assert.ok(ids.includes(required), `missing tip ${required}`);
    }
    for (const tip of SMART_TIPS) {
      assert.ok(tip.targetSelector.length > 0);
      assert.equal(tip.actionLabel, 'Show me');
    }
  });

  it('filters to the active step and puts current-step tips first when showAll is true', () => {
    const downloadTips = getSmartTipsForStep('download', false);
    assert.ok(downloadTips.some((t) => t.id === 'print-100'));
    assert.ok(downloadTips.some((t) => t.id === 'kb-limit'));
    assert.ok(!downloadTips.some((t) => t.id === 'plain-background'));

    const allWithBgFirst = getSmartTipsForStep('background', true);
    assert.equal(allWithBgFirst.length, SMART_TIPS.length);
    assert.equal(allWithBgFirst[0].id, 'plain-background');
  });
});
