import { motion } from 'framer-motion';
import { formatStopwatch } from '../utils/format.js';

export default function Stopwatch({ elapsedMs, running, onToggle, onReset, exerciseName }) {
  return (
    <div className="card flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between">
        <div className="text-xs font-bold uppercase tracking-[0.3em] text-white/50">
          Ejercicio
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              running ? 'bg-accent-green animate-pulse-fast' : 'bg-white/20'
            }`}
          />
          <span className="text-xs font-semibold uppercase tracking-widest text-white/60">
            {running ? 'En vivo' : 'Inactivo'}
          </span>
        </div>
      </div>

      {exerciseName ? (
        <div className="truncate font-display text-xl font-bold text-white">{exerciseName}</div>
      ) : (
        <div className="font-display text-xl font-bold text-white/40">Ejercicio sin nombre</div>
      )}

      <motion.div
        className="tabular font-mono text-4xl font-bold text-white"
        animate={{ opacity: running ? 1 : 0.85 }}
      >
        {formatStopwatch(elapsedMs)}
      </motion.div>

      <div className="mt-1 grid grid-cols-2 gap-2">
        <button onClick={onToggle} className={running ? 'btn-ghost py-3' : 'btn-primary py-3'}>
          {running ? 'Pausar' : 'Iniciar ejercicio'}
        </button>
        <button onClick={onReset} className="btn-outline py-3">
          Reiniciar
        </button>
      </div>
    </div>
  );
}
