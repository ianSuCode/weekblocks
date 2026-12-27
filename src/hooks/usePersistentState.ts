import { useEffect, useState } from 'react';

/**
 * useState that is saved to localStorage, so the data survives a page reload.
 */
export function usePersistentState<T>(key: string, initialValue: T | (() => T)) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) return JSON.parse(saved) as T;
    } catch {
      // Ignore broken or unavailable storage and fall back to the initial value.
    }
    return typeof initialValue === 'function'
      ? (initialValue as () => T)()
      : initialValue;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be full or disabled (e.g. private mode); the app still works in memory.
    }
  }, [key, value]);

  return [value, setValue] as const;
}
