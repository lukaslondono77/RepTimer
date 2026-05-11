import { motion } from 'framer-motion';

const OPTIONS = [
  { label: '1:00', seconds: 60, hint: '1 min' },
  { label: '2:00', seconds: 120, hint: '2 min' },
  { label: '3:00', seconds: 180, hint: '3 min' }
];

export default function QuickRestButtons({ onPick, disabled = false }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {OPTIONS.map((o, i) => (
        <motion.button
          key={o.seconds}
          disabled={disabled}
          onClick={() => onPick?.(o.seconds)}
          whileTap={{ scale: 0.96 }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className="flex flex-col items-center justify-center rounded-2xl bg-ink-800/80 px-3 py-5 ring-1 ring-white/5 transition-all active:scale-[0.98] disabled:opacity-40"
        >
          <span className="font-display text-3xl font-extrabold tabular text-white">
            {o.label}
          </span>
          <span className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/40">
            Descanso
          </span>
        </motion.button>
      ))}
    </div>
  );
}
