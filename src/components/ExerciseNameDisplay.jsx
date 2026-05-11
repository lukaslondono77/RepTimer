import { useState } from 'react';

export default function ExerciseNameDisplay({ value, onChange, placeholder = 'Toca para nombrar ejercicio' }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <input
        autoFocus
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        onBlur={() => setEditing(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') setEditing(false);
        }}
        placeholder={placeholder}
        maxLength={48}
        className="w-full rounded-2xl bg-ink-800 px-4 py-3 text-center font-display text-xl font-bold text-white outline-none ring-2 ring-accent-green/60"
      />
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className="w-full truncate rounded-2xl bg-ink-800/60 px-4 py-3 text-center font-display text-xl font-bold ring-1 ring-white/5 active:scale-[0.99]"
    >
      <span className={value ? 'text-white' : 'text-white/40'}>{value || placeholder}</span>
    </button>
  );
}
