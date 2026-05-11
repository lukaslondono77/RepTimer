import { motion } from 'framer-motion';

const MODES = [
  { id: 'manual', label: 'Manual' },
  { id: 'interval', label: 'Intervalos' },
  { id: 'circuit', label: 'Circuito' }
];

export default function ModeSwitch({ value, onChange }) {
  return (
    <div className="relative grid grid-cols-3 rounded-2xl bg-ink-800/80 p-1 ring-1 ring-white/5">
      {MODES.map((m) => {
        const active = value === m.id;
        return (
          <button
            key={m.id}
            onClick={() => onChange?.(m.id)}
            className={`relative z-10 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors ${
              active ? 'text-ink-950' : 'text-white/65 hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId="mode-pill"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                className="absolute inset-0 -z-10 rounded-xl bg-accent-green shadow-glow"
              />
            )}
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
