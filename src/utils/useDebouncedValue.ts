import { useEffect, useState } from 'react';

/**
 * Returns a debounced copy of `value` so slider knobs and labels stay instant
 * while expensive downstream canvas/pixel recomputations wait briefly.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
