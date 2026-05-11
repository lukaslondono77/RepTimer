import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useTimer — high-accuracy countdown timer.
 *
 * Uses absolute timestamps (Date.now) rather than incrementing on an interval,
 * which keeps the countdown accurate even when the browser throttles timers
 * (e.g., tab in background, screen off on mobile).
 *
 * API:
 *   const { remainingMs, totalMs, running, paused, start, pause, resume, reset, addTime } = useTimer({ onEnd, onTick, onSecond });
 *
 *   start(seconds)  – begin a fresh countdown of `seconds` seconds
 *   pause()         – pause keeping the current remaining time
 *   resume()        – resume from pause
 *   reset()         – stop and clear
 *   addTime(secs)   – add (or subtract) seconds to the current countdown
 */
export default function useTimer({ onEnd, onTick, onSecond } = {}) {
  const [totalMs, setTotalMs] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);

  // Refs hold the live, non-rendered state for the rAF tick loop
  const endAtRef = useRef(0); // absolute timestamp when the timer ends
  const pausedAtRef = useRef(0); // ms remaining when paused
  const rafRef = useRef(0);
  const lastWholeSecondRef = useRef(-1);
  const endedRef = useRef(false);

  // Keep callbacks fresh without retriggering effects
  const onEndRef = useRef(onEnd);
  const onTickRef = useRef(onTick);
  const onSecondRef = useRef(onSecond);
  useEffect(() => {
    onEndRef.current = onEnd;
    onTickRef.current = onTick;
    onSecondRef.current = onSecond;
  }, [onEnd, onTick, onSecond]);

  const cancelLoop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  };

  const loop = useCallback(() => {
    const now = Date.now();
    const remaining = Math.max(0, endAtRef.current - now);
    setRemainingMs(remaining);
    if (onTickRef.current) onTickRef.current(remaining);

    const wholeSecond = Math.ceil(remaining / 1000);
    if (wholeSecond !== lastWholeSecondRef.current) {
      lastWholeSecondRef.current = wholeSecond;
      if (onSecondRef.current) onSecondRef.current(wholeSecond);
    }

    if (remaining <= 0) {
      if (!endedRef.current) {
        endedRef.current = true;
        cancelLoop();
        setRunning(false);
        setPaused(false);
        if (onEndRef.current) onEndRef.current();
      }
      return;
    }
    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const start = useCallback(
    (seconds) => {
      const ms = Math.max(0, Math.round(Number(seconds) * 1000));
      cancelLoop();
      endedRef.current = false;
      lastWholeSecondRef.current = -1;
      endAtRef.current = Date.now() + ms;
      setTotalMs(ms);
      setRemainingMs(ms);
      setRunning(ms > 0);
      setPaused(false);
      if (ms > 0) rafRef.current = requestAnimationFrame(loop);
    },
    [loop]
  );

  const pause = useCallback(() => {
    if (!running || paused) return;
    cancelLoop();
    pausedAtRef.current = Math.max(0, endAtRef.current - Date.now());
    setPaused(true);
  }, [running, paused]);

  const resume = useCallback(() => {
    if (!paused) return;
    endAtRef.current = Date.now() + pausedAtRef.current;
    setPaused(false);
    rafRef.current = requestAnimationFrame(loop);
  }, [paused, loop]);

  const reset = useCallback(() => {
    cancelLoop();
    endedRef.current = false;
    lastWholeSecondRef.current = -1;
    setRunning(false);
    setPaused(false);
    setTotalMs(0);
    setRemainingMs(0);
  }, []);

  const addTime = useCallback(
    (deltaSeconds) => {
      const delta = Math.round(Number(deltaSeconds) * 1000);
      if (paused) {
        pausedAtRef.current = Math.max(0, pausedAtRef.current + delta);
        setRemainingMs(pausedAtRef.current);
      } else if (running) {
        endAtRef.current = Math.max(Date.now(), endAtRef.current + delta);
        setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
      }
      setTotalMs((t) => Math.max(0, t + delta));
    },
    [running, paused]
  );

  // When the tab becomes visible again, immediately recompute remaining and fire end if needed.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      if (!running || paused) return;
      // Force one synchronous tick to catch up.
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      loop();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [running, paused, loop]);

  useEffect(() => () => cancelLoop(), []);

  return {
    totalMs,
    remainingMs,
    remainingSeconds: Math.ceil(remainingMs / 1000),
    progress: totalMs > 0 ? remainingMs / totalMs : 0,
    running,
    paused,
    start,
    pause,
    resume,
    reset,
    addTime
  };
}
