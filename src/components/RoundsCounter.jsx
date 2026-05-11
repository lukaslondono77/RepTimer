import { motion, AnimatePresence } from 'framer-motion';

export default function RoundsCounter({
  round = 1,
  totalRounds = null,
  onIncrement,
  onDecrement,
  onReset
}) {
  return (
    <div className="card flex items-center justify-between gap-3 p-4">
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.3em] text-white/50">Ronda</div>
        <div className="mt-1 flex items-baseline gap-2">
          <AnimatePresence mode="popLayout">
            <motion.span
              key={round}
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 10, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="font-display text-4xl font-extrabold text-white tabular"
            >
              {round}
            </motion.span>
          </AnimatePresence>
          {totalRounds && (
            <span className="font-display text-xl font-bold text-white/40 tabular">
              / {totalRounds}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={onDecrement} className="btn-ghost h-12 w-12 text-2xl">
          −
        </button>
        <button onClick={onIncrement} className="btn-primary h-12 w-12 text-2xl">
          +
        </button>
        <button onClick={onReset} className="btn-outline h-12 px-3 text-xs">
          Reiniciar
        </button>
      </div>
    </div>
  );
}
