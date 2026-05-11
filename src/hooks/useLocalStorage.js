import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useLocalStorage — JSON-serialized localStorage state hook.
 * Safe against quota and parse errors. Cross-tab sync via storage event.
 */
export default function useLocalStorage(key, initialValue) {
  const initRef = useRef(initialValue);

  const read = useCallback(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return initRef.current;
      return JSON.parse(raw);
    } catch {
      return initRef.current;
    }
  }, [key]);

  const [value, setValue] = useState(read);

  const setStored = useCallback(
    (next) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          /* quota or private mode */
        }
        return resolved;
      });
    },
    [key]
  );

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== key) return;
      try {
        setValue(e.newValue === null ? initRef.current : JSON.parse(e.newValue));
      } catch {
        /* noop */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  return [value, setStored];
}
