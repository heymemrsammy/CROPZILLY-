import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BENTO_FEATURES,
  FINDER_NEEDS,
  PHOTO_TIPS_QUIZ,
  SIZE_EXPLORER_PRESETS,
  computeScaleBoxPx,
  scorePhotoQuiz
} from '../data/homeExploreData';

test('BENTO_FEATURES lists 6 real Cropzilly features with unique IDs', () => {
  assert.equal(BENTO_FEATURES.length, 6);
  const ids = new Set(BENTO_FEATURES.map((f) => f.id));
  assert.equal(ids.size, 6);
  const combined = BENTO_FEATURES.map((f) => `${f.title} ${f.description}`).join(' ').toLowerCase();
  assert.ok(combined.includes('birefnet'));
  assert.ok(combined.includes('#ffffff'));
  assert.ok(combined.includes('800%'));
  assert.ok(combined.includes('300 dpi'));
  assert.ok(combined.includes('50 kb'));
});

test('FINDER_NEEDS covers Job, Passport, Student ID, CV, and Print', () => {
  assert.deepEqual(
    FINDER_NEEDS.map((n) => n.label),
    ['Job', 'Passport', 'Student ID', 'CV', 'Print']
  );
  assert.equal(FINDER_NEEDS.find((n) => n.id === 'passport')?.presetId, 'passport');
  assert.equal(FINDER_NEEDS.find((n) => n.id === 'print')?.action, 'print-studio');
  assert.equal(FINDER_NEEDS.find((n) => n.id === 'student-id')?.action, 'student-hub');
});

test('PHOTO_TIPS_QUIZ has 4 questions and scorePhotoQuiz grades accurately', () => {
  assert.equal(PHOTO_TIPS_QUIZ.length, 4);
  for (const q of PHOTO_TIPS_QUIZ) {
    assert.ok(q.options.some((o) => o.id === q.correctOptionId));
  }

  const perfect: Record<string, string> = {};
  for (const q of PHOTO_TIPS_QUIZ) perfect[q.id] = q.correctOptionId;
  assert.equal(scorePhotoQuiz(perfect).correct, 4);
  assert.equal(scorePhotoQuiz(perfect).total, 4);

  assert.equal(scorePhotoQuiz({}).correct, 0);
  assert.equal(scorePhotoQuiz({}).total, 4);
});

test('SIZE_EXPLORER_PRESETS draws physical mm sizes proportionally to scale', () => {
  const stamp = SIZE_EXPLORER_PRESETS.find((p) => p.id === 'stamp')!;
  const passport = SIZE_EXPLORER_PRESETS.find((p) => p.id === 'passport')!;
  const us = SIZE_EXPLORER_PRESETS.find((p) => p.id === 'us_visa')!;
  const saudi = SIZE_EXPLORER_PRESETS.find((p) => p.id === 'saudi_iqama')!;

  assert.equal(stamp.widthPx, 236);
  assert.equal(stamp.heightPx, 295);
  assert.equal(passport.widthPx, 413);
  assert.equal(passport.heightPx, 531);
  assert.equal(us.widthPx, 600);
  assert.equal(us.heightPx, 600);

  const stampBox = computeScaleBoxPx(stamp.widthMm, stamp.heightMm, 180);
  const passportBox = computeScaleBoxPx(passport.widthMm, passport.heightMm, 180);
  const saudiBox = computeScaleBoxPx(saudi.widthMm, saudi.heightMm, 180);
  const usBox = computeScaleBoxPx(us.widthMm, us.heightMm, 180);

  // Larger physical dimensions must render strictly larger boxes on the shared scale
  assert.ok(stampBox.h < passportBox.h);
  assert.ok(passportBox.h < saudiBox.h);
  assert.equal(usBox.w, usBox.h);
  assert.ok(usBox.w > passportBox.w);
});
