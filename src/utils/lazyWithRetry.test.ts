import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearChunkReloadFlag,
  isChunkLoadError,
  tryReloadOnceForChunkError,
  type StorageLike
} from './lazyWithRetry';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    }
  };
}

test('isChunkLoadError detects Vite, Safari, Firefox, and MIME-mismatch chunk errors', () => {
  assert.equal(isChunkLoadError(new Error('Failed to fetch dynamically imported module: /assets/TemplatesModal-old.js')), true);
  assert.equal(isChunkLoadError(new Error('Importing a module script failed.')), true);
  assert.equal(isChunkLoadError(new Error('Loading chunk 42 failed.')), true);
  assert.equal(isChunkLoadError(new Error('Failed to load module script: Expected a JavaScript module script but the server responded with a MIME type of "text/html".')), true);
  const err = new Error('boom');
  err.name = 'ChunkLoadError';
  assert.equal(isChunkLoadError(err), true);

  assert.equal(isChunkLoadError(new Error('Cannot read properties of undefined')), false);
  assert.equal(isChunkLoadError(null), false);
});

test('tryReloadOnceForChunkError reloads at most once per chunk key and never loops', () => {
  const storage = makeMemoryStorage();
  let reloads = 0;
  const err = new Error('Failed to fetch dynamically imported module: /assets/TemplatesModal-abc.js');

  assert.equal(tryReloadOnceForChunkError(err, 'TemplatesModal', storage, () => { reloads += 1; }), true);
  assert.equal(reloads, 1);

  assert.equal(tryReloadOnceForChunkError(err, 'TemplatesModal', storage, () => { reloads += 1; }), false);
  assert.equal(reloads, 1);

  clearChunkReloadFlag('TemplatesModal', storage);
  assert.equal(tryReloadOnceForChunkError(err, 'TemplatesModal', storage, () => { reloads += 1; }), true);
  assert.equal(reloads, 2);
});

test('tryReloadOnceForChunkError skips reload for non-chunk errors and blocked storage', () => {
  const storage = makeMemoryStorage();
  let reloads = 0;
  assert.equal(tryReloadOnceForChunkError(new Error('Syntax error'), 'TemplatesModal', storage, () => { reloads += 1; }), false);
  assert.equal(reloads, 0);

  const blockedStorage: StorageLike = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); },
    removeItem: () => { throw new Error('blocked'); }
  };
  const chunkErr = new Error('Failed to fetch dynamically imported module');
  assert.equal(tryReloadOnceForChunkError(chunkErr, 'TemplatesModal', blockedStorage, () => { reloads += 1; }), false);
  assert.equal(reloads, 0);
});
