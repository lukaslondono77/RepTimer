import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CustomTimerInput({ onStart }) {
  const [open, setOpen] = useState(false);
  const [m, setM] = useState(0);
  const [s, setS] = useState(45);

  const total = Math.max(0, Number(m) * 60 + Number(s));

  return (
    <div className="card p-4">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left"
      >
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.3em] text-white/50">
            Descanso personalizado
          </div>
          <div className="font-display text-lg font-bold text-white">
            Configura cualquier duración
          </div>
        </div>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          className="rounded-full bg-white/5 p-2 text-white/70"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M6 9l6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-4 flex items-end justify-center gap-3">
              <NumberField label="Min" value={m} onChange={setM} max={60} />
              <span className="pb-3 font-display text-3xl font-bold text-white/40">:</span>
              <NumberField label="Seg" value={s} onChange={setS} max={59} />
            </div>
            <button
              onClick={() => total > 0 && onStart?.(total)}
              disabled={total <= 0}
              className="btn-primary mt-4 w-full py-4 text-lg"
            >
              Iniciar {Math.floor(total / 60)}:{String(total % 60).padStart(2, '0')} descanso
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NumberField({ label, value, onChange, max }) {
  const clamp = (v) => Math.min(max, Math.max(0, Number.isFinite(v) ? v : 0));
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(clamp(Number(value) - 5))}
          className="btn-ghost h-12 w-12 text-xl"
        >
          −
        </button>
        <input
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(clamp(parseInt(e.target.value || '0', 10)))}
          className="w-20 rounded-2xl bg-ink-800 px-2 py-3 text-center font-display text-3xl font-extrabold text-white tabular outline-none ring-1 ring-white/5 focus:ring-accent-green/60"
        />
        <button
          onClick={() => onChange(clamp(Number(value) + 5))}
          className="btn-ghost h-12 w-12 text-xl"
        >
          +
        </button>
      </div>
      <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/40">
        {label}
      </div>
    </div>
  );
}
