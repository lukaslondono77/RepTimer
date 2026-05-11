import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useStopwatch — millisecond-accurate elapsed-time tracker.
 * Uses an absolute startedAt timestamp + accumulated offset.
 */
export default function useStopwatch() {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [running, setRunning] = useState(false);

  const startedAtRef = useRef(0);
  const accumRef = useRef(0);
  const rafRef = useRef(0);

  const cancelLoop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  };

  const loop = useCallback(() => {
    setElapsedMs(accumRef.current + (Date.now() - startedAtRef.current));
    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const start = useCallback(() => {
    if (running) return;
    startedAtRef.current = Date.now();
    setRunning(true);
    rafRef.current = requestAnimationFrame(loop);
  }, [running, loop]);

  const pause = useCallback(() => {
    if (!running) return;
    cancelLoop();
    accumRef.current += Date.now() - startedAtRef.current;
    setElapsedMs(accumRef.current);
    setRunning(false);
  }, [running]);

  const reset = useCallback(() => {
    cancelLoop();
    accumRef.current = 0;
    startedAtRef.current = 0;
    setElapsedMs(0);
    setRunning(false);
  }, []);

  const toggle = useCallback(() => {
    if (running) pause();
    else start();
  }, [running, start, pause]);

  useEffect(() => () => cancelLoop(), []);

  // Recover correct elapsed time when tab returns
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && running) {
        setElapsedMs(accumRef.current + (Date.now() - startedAtRef.current));
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [running]);

  return { elapsedMs, running, start, pause, reset, toggle };
}
