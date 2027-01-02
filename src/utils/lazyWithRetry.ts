import React from 'react';

const RELOAD_STORAGE_PREFIX = 'cz_chunk_reload_v1:';

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

/**
 * Returns true when an error looks like a stale/missing lazy JS chunk after a new deploy
 * (including MIME type mismatch when a server mistakenly serves index.html for a .js file).
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name = error instanceof Error ? error.name : '';
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : String(error);

  if (name === 'ChunkLoadError') return true;
  return /failed to fetch dynamically imported module|importing a module script failed|loading chunk [\w-]+ failed|failed to load module script|error loading dynamically imported module|expected a javascript(?:-or-wasm)? module script|disallowed mime type \("text\/html"\)/i.test(
    message
  );
}

/**
 * Attempts a single automatic reload on a chunk-load error without ever looping.
 * Returns true if a reload was triggered, false otherwise.
 */
export function tryReloadOnceForChunkError(
  error: unknown,
  chunkKey: string,
  storage: StorageLike | null = typeof window !== 'undefined' ? window.sessionStorage : null,
  reloadFn: () => void = () => {
    if (typeof window !== 'undefined') window.location.reload();
  }
): boolean {
  if (!isChunkLoadError(error)) return false;
  const key = `${RELOAD_STORAGE_PREFIX}${chunkKey}`;
  if (!storage) return false;
  try {
    if (storage.getItem(key) === '1') {
      return false;
    }
    storage.setItem(key, '1');
  } catch {
    return false;
  }
  reloadFn();
  return true;
}

export function clearChunkReloadFlag(
  chunkKey: string,
  storage: StorageLike | null = typeof window !== 'undefined' ? window.sessionStorage : null
): void {
  if (!storage) return;
  try {
    storage.removeItem(`${RELOAD_STORAGE_PREFIX}${chunkKey}`);
  } catch {
    /* ignore */
  }
}

/**
 * Wraps React.lazy so that a missing hashed chunk after a new deploy triggers
 * at most one automatic page reload to fetch the fresh index.html and asset manifest.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  chunkKey: string
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      const mod = await factory();
      clearChunkReloadFlag(chunkKey);
      return mod;
    } catch (err) {
      const reloaded = tryReloadOnceForChunkError(err, chunkKey);
      if (reloaded) {
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }
  });
}
