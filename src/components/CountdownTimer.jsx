import { motion, AnimatePresence } from 'framer-motion';
import { useMemo } from 'react';
import { formatMMSS } from '../utils/format.js';

/**
 * CountdownTimer — large animated circular countdown.
 *
 * Props:
 *   remainingMs, totalMs   — controlled time
 *   running, paused        — state flags
 *   size                   — ring diameter px (defaults responsive)
 *   compact                — tighter mode (in cards)
 *   label                  — small label above the digits (e.g., "DESCANSO")
 */
export default function CountdownTimer({
  remainingMs = 0,
  totalMs = 0,
  running = false,
  paused = false,
  size,
  compact = false,
  label = 'DESCANSO'
}) {
  const seconds = Math.ceil(remainingMs / 1000);
  const progress = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  const final10 = running && !paused && totalMs > 0 && remainingMs > 0 && remainingMs <= 10_000;

  // Color phase: green > 50%, yellow 20-50%, red < 20% (or last 10s)
  const phase = useMemo(() => {
    if (!totalMs) return 'idle';
    if (final10) return 'red';
    if (progress > 0.5) return 'green';
    if (progress > 0.2) return 'yellow';
    return 'red';
  }, [progress, totalMs, final10]);

  const phaseColor = {
    idle: '#3b3d4a',
    green: '#22d36b',
    yellow: '#facc15',
    red: '#ef4444'
  }[phase];

  const glow = {
    idle: '0 0 0 rgba(0,0,0,0)',
    green: '0 0 80px rgba(34,211,107,0.35)',
    yellow: '0 0 80px rgba(250,204,21,0.4)',
    red: '0 0 100px rgba(239,68,68,0.55)'
  }[phase];

  const R = 46; // viewBox radius
  const C = 2 * Math.PI * R;
  const dashOffset = C * (1 - progress);

  return (
    <div
      className="relative mx-auto flex items-center justify-center"
      style={{
        width: size ?? '100%',
        aspectRatio: '1 / 1',
        maxWidth: size ?? (compact ? 320 : 460)
      }}
    >
      {/* Glow */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-full"
        animate={{ boxShadow: glow }}
        transition={{ duration: 0.6 }}
      />

      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={phaseColor} stopOpacity="1" />
            <stop offset="100%" stopColor={phaseColor} stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Track */}
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="4"
        />

        {/* Progress */}
        <motion.circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={C}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ type: 'tween', ease: 'linear', duration: 0.18 }}
        />
      </svg>

      {/* Digits */}
      <div
        className={`relative z-10 flex flex-col items-center justify-center text-center ${
          final10 ? 'final-pulse' : ''
        }`}
      >
        <div className="text-xs font-bold uppercase tracking-[0.4em] text-white/50">
          {label}
        </div>
        <AnimatePresence mode="popLayout">
          <motion.div
            key={seconds + (paused ? 'p' : '')}
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
            className="tabular font-display font-extrabold leading-none"
            style={{
              color: totalMs > 0 ? phaseColor : '#ffffff',
              fontSize: compact ? 'clamp(4.5rem, 22vw, 8rem)' : 'clamp(6rem, 32vw, 14rem)',
              textShadow: `0 0 30px ${phaseColor}55`
            }}
          >
            {formatMMSS(seconds)}
          </motion.div>
        </AnimatePresence>

        {paused && (
          <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white/80">
            <span className="h-2 w-2 rounded-full bg-accent-yellow" /> Pausado
          </div>
        )}
      </div>
    </div>
  );
}
