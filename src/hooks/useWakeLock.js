import { useCallback, useEffect, useRef } from 'react';

/**
 * useWakeLock — keeps the screen awake during active workouts.
 * Falls back silently when unsupported (older iOS).
 */
export default function useWakeLock(enabled) {
  const lockRef = useRef(null);

  const release = useCallback(async () => {
    try {
      if (lockRef.current) {
        await lockRef.current.release();
        lockRef.current = null;
      }
    } catch {
      /* noop */
    }
  }, []);

  const request = useCallback(async () => {
    if (!('wakeLock' in navigator)) return false;
    try {
      lockRef.current = await navigator.wakeLock.request('screen');
      lockRef.current.addEventListener('release', () => {
        // Will re-acquire on visibility change if still enabled
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      release();
      return;
    }
    request();
    const onVis = () => {
      if (document.visibilityState === 'visible' && enabled) request();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      release();
    };
  }, [enabled, request, release]);

  return { request, release };
}
