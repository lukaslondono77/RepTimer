import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import PageHeader from '../components/PageHeader.jsx';
import useLocalStorage from '../hooks/useLocalStorage.js';

const ROUTINES_KEY = 'reptimer:routines:v1';
const HISTORY_KEY = 'reptimer:history:v1';

export default function RoutinesPage() {
  const [routines, setRoutines] = useLocalStorage(ROUTINES_KEY, []);
  const [history] = useLocalStorage(HISTORY_KEY, []);
  const navigate = useNavigate();

  const deleteRoutine = (id) => setRoutines((rs) => rs.filter((r) => r.id !== id));
  const runRoutine = (r) => navigate('/timer', { state: { routine: r } });

  return (
    <main className="relative min-h-[100dvh] pb-28">
      <PageHeader
        title="Rutinas"
        subtitle="Entrenamientos guardados e historial reciente. Todo almacenado en este dispositivo."
      />

      <section className="mx-auto w-full max-w-md px-5">
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-white/50">
          Rutinas guardadas
        </div>

        {!routines.length && (
          <div className="card mb-6 p-5 text-sm text-white/55">
            Aún no hay rutinas. Desde la pantalla del Temporizador, configura tu entrenamiento y toca
            <span className="mx-1 rounded bg-white/10 px-1.5 py-0.5 text-xs">Guardar</span>
            para tenerla a la mano.
          </div>
        )}

        <ul className="mb-8 flex flex-col gap-3">
          <AnimatePresence>
            {routines.map((r) => (
              <motion.li
                key={r.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="card flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <div className="truncate font-display text-base font-bold text-white">
                    {r.name}
                  </div>
                  <div className="mt-0.5 text-xs text-white/55">
                    {labelForRoutine(r)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => runRoutine(r)}
                    className="btn-primary h-10 px-3 text-xs"
                  >
                    Iniciar
                  </button>
                  <button
                    onClick={() => deleteRoutine(r.id)}
                    className="btn-outline h-10 px-3 text-xs"
                    aria-label="Eliminar rutina"
                  >
                    Eliminar
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <div className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-white/50">
          Historial reciente
        </div>
        {!history.length && (
          <div className="card p-5 text-sm text-white/55">
            Las sesiones que completes aparecerán aquí.
          </div>
        )}
        <ul className="flex flex-col gap-2">
          {history.slice(0, 15).map((h) => (
            <li
              key={h.id}
              className="flex items-center justify-between rounded-2xl bg-ink-800/70 px-4 py-3 ring-1 ring-white/5"
            >
              <div className="text-sm text-white/80">
                {h.type === 'rest'
                  ? `${h.exerciseName || 'Ejercicio'} · ${h.seconds}s descanso`
                  : `Sesión · ${h.rounds} rondas (${h.mode})`}
              </div>
              <div className="text-xs text-white/40">{relative(h.at)}</div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function labelForRoutine(r) {
  if (r.mode === 'manual') {
    return `Manual · objetivo ${r.rounds || '∞'} rondas`;
  }
  const c = r.config || {};
  return `${cap(r.mode)} · trabajo ${c.workSec}s / descanso ${c.restSec}s × ${c.rounds}`;
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function relative(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60_000);
  if (m < 1) return 'ahora';
  if (m < 60) return `hace ${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h}h`;
  const d = Math.floor(h / 24);
  return `hace ${d}d`;
}
