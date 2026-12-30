import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_MANUAL_TOOL_SESSION,
  chooseToolSettings,
  dismissToolSettingsX,
  finishToolSession,
  getManualToolDisplayName,
  hasManualSessionStrokes,
  openToolFromUi,
  recordSessionRedo,
  recordSessionReset,
  recordSessionStrokeCommit,
  recordSessionUndo
} from './manualToolFlow';

test('opening a tool opens its settings panel with Done inactive', () => {
  const s = openToolFromUi(INITIAL_MANUAL_TOOL_SESSION, 'pen');
  assert.equal(s.activeTool, 'pen');
  assert.equal(s.panelOpen, true);
  assert.equal(hasManualSessionStrokes(s), false);
  assert.equal(getManualToolDisplayName('pen'), 'Pen');
});

test('Choose closes the panel and keeps the tool active for drawing', () => {
  const opened = openToolFromUi(INITIAL_MANUAL_TOOL_SESSION, 'erase');
  const chosen = chooseToolSettings(opened);
  assert.equal(chosen.activeTool, 'erase');
  assert.equal(chosen.panelOpen, false);
  assert.equal(hasManualSessionStrokes(chosen), false);
});

test('X closes settings panel and leaves the tool', () => {
  const opened = openToolFromUi(INITIAL_MANUAL_TOOL_SESSION, 'restore');
  const dismissed = dismissToolSettingsX(opened);
  assert.deepEqual(dismissed, INITIAL_MANUAL_TOOL_SESSION);
});

test('stroke commit, undo, and redo toggle Done active state accurately', () => {
  let s = chooseToolSettings(openToolFromUi(INITIAL_MANUAL_TOOL_SESSION, 'pen'));
  assert.equal(hasManualSessionStrokes(s), false);

  s = recordSessionStrokeCommit(s);
  assert.equal(hasManualSessionStrokes(s), true);

  s = recordSessionUndo(s);
  assert.equal(hasManualSessionStrokes(s), false);

  s = recordSessionRedo(s);
  assert.equal(hasManualSessionStrokes(s), true);

  s = recordSessionStrokeCommit(s);
  s = recordSessionUndo(s);
  assert.equal(hasManualSessionStrokes(s), true);
});

test('reopening Settings from floating bar preserves strokes drawn in the session', () => {
  let s = chooseToolSettings(openToolFromUi(INITIAL_MANUAL_TOOL_SESSION, 'erase'));
  s = recordSessionStrokeCommit(s);
  s = openToolFromUi(s, 'erase');
  assert.equal(s.panelOpen, true);
  assert.equal(hasManualSessionStrokes(s), true);
  s = chooseToolSettings(s);
  assert.equal(s.panelOpen, false);
  assert.equal(hasManualSessionStrokes(s), true);
});

test('reset on an existing layer enables Done; switching tool group resets session strokes', () => {
  let s = chooseToolSettings(openToolFromUi(INITIAL_MANUAL_TOOL_SESSION, 'pen'));
  s = recordSessionReset(s, true);
  assert.equal(hasManualSessionStrokes(s), true);

  const switched = openToolFromUi(s, 'erase');
  assert.equal(switched.activeTool, 'erase');
  assert.equal(switched.panelOpen, true);
  assert.equal(hasManualSessionStrokes(switched), false);

  const done = finishToolSession();
  assert.deepEqual(done, INITIAL_MANUAL_TOOL_SESSION);
});
