import { useState } from 'react';

export default function IntervalControls({ mode, config, onChange, onStart, disabled }) {
  const isCircuit = mode === 'circuit';
  const [exercises, setExercises] = useState(config.exercises || []);
  const [exName, setExName] = useState('');

  const set = (patch) => onChange?.({ ...config, ...patch });

  const addExercise = () => {
    const name = exName.trim();
    if (!name) return;
    const next = [...exercises, name];
    setExercises(next);
    setExName('');
    set({ exercises: next });
  };

  const removeExercise = (idx) => {
    const next = exercises.filter((_, i) => i !== idx);
    setExercises(next);
    set({ exercises: next });
  };

  return (
    <div className="card flex flex-col gap-4 p-5">
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.3em] text-white/50">
          {isCircuit ? 'Entrenamiento en Circuito' : 'Modo Intervalos'}
        </div>
        <div className="font-display text-lg font-bold text-white">
          Alternancia automática trabajo / descanso
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Trabajo (seg)"
          value={config.workSec}
          onChange={(v) => set({ workSec: v })}
        />
        <Field
          label="Descanso (seg)"
          value={config.restSec}
          onChange={(v) => set({ restSec: v })}
        />
        <Field
          label="Rondas"
          value={config.rounds}
          onChange={(v) => set({ rounds: v })}
          min={1}
          max={99}
        />
        <Field
          label="Prep (seg)"
          value={config.prepSec}
          onChange={(v) => set({ prepSec: v })}
        />
      </div>

      {isCircuit && (
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.3em] text-white/50">
            Ejercicios del Circuito
          </div>
          <div className="mt-2 flex gap-2">
            <input
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              placeholder="ej. Flexiones"
              className="flex-1 rounded-2xl bg-ink-800 px-3 py-3 text-white outline-none ring-1 ring-white/5 focus:ring-accent-green/60"
              onKeyDown={(e) => e.key === 'Enter' && addExercise()}
            />
            <button onClick={addExercise} className="btn-primary px-4">
              Añadir
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {exercises.map((n, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-2 rounded-full bg-ink-800 px-3 py-1.5 text-sm ring-1 ring-white/5"
              >
                {n}
                <button
                  onClick={() => removeExercise(i)}
                  className="text-white/40 hover:text-accent-red"
                >
                  ×
                </button>
              </span>
            ))}
            {!exercises.length && (
              <span className="text-xs text-white/40">
                Añade ejercicios para rotar en cada ronda.
              </span>
            )}
          </div>
        </div>
      )}

      <button
        disabled={disabled}
        onClick={onStart}
        className="btn-primary py-4 text-base"
      >
        Iniciar {isCircuit ? 'circuito' : 'intervalos'}
      </button>
    </div>
  );
}

function Field({ label, value, onChange, min = 0, max = 9999 }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">
        {label}
      </span>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          const v = parseInt(e.target.value || '0', 10);
          onChange?.(Math.min(max, Math.max(min, Number.isFinite(v) ? v : min)));
        }}
        className="rounded-2xl bg-ink-800 px-3 py-3 font-display text-xl font-bold text-white tabular outline-none ring-1 ring-white/5 focus:ring-accent-green/60"
      />
    </label>
  );
}
