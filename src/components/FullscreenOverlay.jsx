import { motion, AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';
import CountdownTimer from './CountdownTimer.jsx';

export default function FullscreenOverlay({
  open,
  remainingMs,
  totalMs,
  running,
  paused,
  exerciseName,
  round,
  onClose,
  onPauseToggle,
  onAdd,
  onSkip
}) {
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    html.classList.add('overflow-hidden');
    return () => html.classList.remove('overflow-hidden');
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fullscreen-cover flex flex-col items-center justify-between px-5 pb-8 pt-[max(2rem,env(safe-area-inset-top))]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Top: round + exit */}
          <div className="flex w-full max-w-md items-center justify-between">
            <div className="rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-white/70">
              Ronda {round}
            </div>
            <button onClick={onClose} className="btn-ghost h-10 px-4 text-xs">
              Salir de pantalla completa
            </button>
          </div>

          {/* Exercise name */}
          <div className="mt-4 truncate text-center font-display text-2xl font-bold text-white/85">
            {exerciseName || 'Período de descanso'}
          </div>

          {/* Ring */}
          <div className="my-2 w-full max-w-[88vmin]">
            <CountdownTimer
              remainingMs={remainingMs}
              totalMs={totalMs}
              running={running}
              paused={paused}
              label="DESCANSO"
            />
          </div>

          {/* Bottom controls */}
          <div className="grid w-full max-w-md grid-cols-4 gap-2">
            <button onClick={() => onAdd?.(-10)} className="btn-outline py-4 text-sm">
              −10s
            </button>
            <button onClick={onPauseToggle} className="btn-primary py-4 text-base">
              {paused ? 'Reanudar' : 'Pausar'}
            </button>
            <button onClick={() => onAdd?.(10)} className="btn-outline py-4 text-sm">
              +10s
            </button>
            <button onClick={onSkip} className="btn-danger py-4 text-sm">
              Saltar
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
