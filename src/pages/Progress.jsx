import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PageHeader from '../components/PageHeader.jsx';
import useLocalStorage from '../hooks/useLocalStorage.js';
import { uid } from '../utils/format.js';

const STRENGTH_LOGS_KEY = 'reptimer:strength_logs:v1';
const DEFAULT_EXERCISES = [
  'Press de banca',
  'Sentadillas',
  'Peso muerto',
  'Press militar',
  'Curl de bíceps',
  'Extensión de tríceps',
  'Remo con barra'
];

export default function ProgressPage() {
  const [logs, setLogs] = useLocalStorage(STRENGTH_LOGS_KEY, []);
  const [exercise, setExercise] = useState(() => {
    if (logs.length > 0) {
      // Default to the most recently logged exercise
      return logs[0].exerciseName;
    }
    return DEFAULT_EXERCISES[0];
  });

  const [weightInput, setWeightInput] = useState('');
  const [repsInput, setRepsInput] = useState('');
  const [dateInput, setDateInput] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [metric, setMetric] = useState('1rm'); // '1rm' | 'weight' | 'volume'
  const [selectedPointIndex, setSelectedPointIndex] = useState(null);
  const [showNewExerciseInput, setShowNewExerciseInput] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState('');

  // Extract all unique exercise names from logs and defaults
  const exerciseSuggestions = useMemo(() => {
    const fromLogs = Array.from(new Set(logs.map((l) => l.exerciseName)));
    const all = [...fromLogs, ...DEFAULT_EXERCISES];
    return Array.from(new Set(all));
  }, [logs]);

  // Filter logs for the selected exercise, sorted chronologically
  const exerciseLogs = useMemo(() => {
    return logs
      .filter((l) => l.exerciseName.toLowerCase() === exercise.toLowerCase())
      .sort((a, b) => a.date - b.date);
  }, [logs, exercise]);

  // Group logs by date (day) to calculate the chart points
  const chartData = useMemo(() => {
    const groups = {};
    exerciseLogs.forEach((log) => {
      // Get local date string YYYY-MM-DD
      const dateStr = new Date(log.date).toISOString().split('T')[0];
      if (!groups[dateStr]) {
        groups[dateStr] = [];
      }
      groups[dateStr].push(log);
    });

    return Object.keys(groups)
      .sort()
      .map((dateStr) => {
        const items = groups[dateStr];
        const dateObj = new Date(dateStr + 'T00:00:00');
        
        // Calculate metrics
        const calculatedPoints = items.map((item) => {
          const w = parseFloat(item.weight) || 0;
          const r = parseInt(item.reps, 10) || 0;
          const oneRm = r === 1 ? w : w * (1 + r / 30);
          const vol = w * r;
          return { ...item, oneRm, vol, w, r };
        });

        // For 1RM: best single 1RM of the day
        const max1RM = Math.max(...calculatedPoints.map((p) => p.oneRm), 0);
        // For Max Weight: max weight of the day
        const maxWeight = Math.max(...calculatedPoints.map((p) => p.w), 0);
        // For Volume: total sum of work volume of the day
        const totalVolume = calculatedPoints.reduce((acc, p) => acc + p.vol, 0);

        // Find the best set of the day to show in tooltip (based on highest 1RM)
        const bestSet = calculatedPoints.reduce((best, cur) => 
          cur.oneRm > (best?.oneRm || 0) ? cur : best
        , calculatedPoints[0]);

        return {
          dateStr,
          label: dateObj.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
          rawDate: dateObj.getTime(),
          '1rm': Math.round(max1RM * 10) / 10,
          weight: maxWeight,
          volume: totalVolume,
          bestSet
        };
      });
  }, [exerciseLogs]);

  // Form submission handler
  const handleAddLog = (e) => {
    e.preventDefault();
    const w = parseFloat(weightInput);
    const r = parseInt(repsInput, 10);
    
    if (isNaN(w) || w <= 0 || isNaN(r) || r <= 0) {
      alert('Por favor ingresa valores válidos de peso y repeticiones.');
      return;
    }

    const newLog = {
      id: uid(),
      exerciseName: exercise,
      weight: w,
      reps: r,
      date: new Date(dateInput + 'T12:00:00').getTime()
    };

    setLogs((prev) => [newLog, ...prev]);
    setWeightInput('');
    setRepsInput('');
    setSelectedPointIndex(null);
  };

  const handleAddNewExercise = (e) => {
    e.preventDefault();
    const name = newExerciseName.trim();
    if (!name) return;
    
    setExercise(name);
    setNewExerciseName('');
    setShowNewExerciseInput(false);
    setSelectedPointIndex(null);
  };

  const handleDeleteLog = (id) => {
    if (window.confirm('¿Seguro que quieres eliminar este registro?')) {
      setLogs((prev) => prev.filter((l) => l.id !== id));
      setSelectedPointIndex(null);
    }
  };

  // One Rep Max formula (Epley)
  const calculate1RM = (w, r) => {
    if (r === 1) return w;
    return Math.round(w * (1 + r / 30) * 10) / 10;
  };

  // SVG Chart layout helper
  const svgCoords = useMemo(() => {
    if (chartData.length < 2) return [];
    
    const width = 360;
    const height = 150;
    const paddingX = 25;
    const paddingY = 20;

    const values = chartData.map((d) => d[metric]);
    const maxVal = Math.max(...values);
    const minVal = Math.min(...values);
    
    // Add margin to min/max so graph has headroom
    const range = maxVal - minVal;
    const graphMax = range === 0 ? maxVal * 1.2 || 10 : maxVal + range * 0.15;
    const graphMin = range === 0 ? maxVal * 0.8 || 0 : Math.max(0, minVal - range * 0.15);

    return chartData.map((d, i) => {
      const x = paddingX + (i / (chartData.length - 1)) * (width - paddingX * 2);
      const val = d[metric];
      const y = height - paddingY - ((val - graphMin) / (graphMax - graphMin)) * (height - paddingY * 2);
      return { x, y, value: val, label: d.label, details: d };
    });
  }, [chartData, metric]);

  // Generate SVG path string
  const pathD = useMemo(() => {
    if (svgCoords.length < 2) return '';
    return svgCoords.reduce((acc, c, i) => {
      return i === 0 ? `M ${c.x} ${c.y}` : `${acc} L ${c.x} ${c.y}`;
    }, '');
  }, [svgCoords]);

  // Generate closed SVG path for filled area under the line
  const areaD = useMemo(() => {
    if (svgCoords.length < 2) return '';
    const first = svgCoords[0];
    const last = svgCoords[svgCoords.length - 1];
    return `${pathD} L ${last.x} 130 L ${first.x} 130 Z`;
  }, [svgCoords, pathD]);

  // Comparison metrics with previous session
  const statsComparison = useMemo(() => {
    if (chartData.length < 2) return null;
    const current = chartData[chartData.length - 1];
    const prev = chartData[chartData.length - 2];
    
    const diff = current[metric] - prev[metric];
    const pct = prev[metric] > 0 ? (diff / prev[metric]) * 100 : 0;
    
    return {
      diff: Math.round(diff * 10) / 10,
      pct: Math.round(pct * 10) / 10,
      isGain: diff >= 0
    };
  }, [chartData, metric]);

  const selectedPoint = selectedPointIndex !== null ? svgCoords[selectedPointIndex] : null;

  return (
    <main className="relative min-h-[100dvh] pb-32">
      <PageHeader
        title="Progreso de Fuerza"
        subtitle="Registra tus series y compara tus mejoras visualmente."
      />

      <section className="mx-auto w-full max-w-md px-5">
        
        {/* Exercise Selection Card */}
        <div className="card mb-4 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 block mb-1">
                Ejercicio Seleccionado
              </label>
              {!showNewExerciseInput ? (
                <select
                  value={exercise}
                  onChange={(e) => {
                    setExercise(e.target.value);
                    setSelectedPointIndex(null);
                  }}
                  className="w-full bg-ink-800 text-white border border-white/10 rounded-xl px-3 py-2 text-base font-bold focus:outline-none focus:ring-1 focus:ring-accent-green"
                >
                  {exerciseSuggestions.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              ) : (
                <form onSubmit={handleAddNewExercise} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ej. Prensa Militar"
                    value={newExerciseName}
                    onChange={(e) => setNewExerciseName(e.target.value)}
                    className="flex-1 bg-ink-800 text-white border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent-green"
                    autoFocus
                  />
                  <button type="submit" className="btn-primary px-3 text-xs">
                    Ok
                  </button>
                </form>
              )}
            </div>
            <button
              onClick={() => {
                setShowNewExerciseInput(!showNewExerciseInput);
                setNewExerciseName('');
              }}
              className="btn-ghost p-2 mt-5 rounded-xl text-xs font-semibold"
            >
              {showNewExerciseInput ? 'Cancelar' : '+ Nuevo'}
            </button>
          </div>
        </div>

        {/* Chart Card */}
        <div className="card mb-4 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-white/80">
              Historial de Fuerza
            </h3>
            
            {/* Metric selector buttons */}
            <div className="flex bg-ink-900/60 rounded-xl p-0.5 border border-white/5">
              {[
                { id: '1rm', label: '1RM' },
                { id: 'weight', label: 'Peso' },
                { id: 'volume', label: 'Vol' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setMetric(m.id);
                    setSelectedPointIndex(null);
                  }}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg uppercase tracking-wider transition-all ${
                    metric === m.id
                      ? 'bg-accent-green text-ink-950 shadow-sm'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* SVG Chart display */}
          <div className="relative h-[150px] w-full bg-ink-950/40 rounded-2xl border border-white/5 overflow-hidden flex items-center justify-center">
            {chartData.length === 0 ? (
              <div className="text-center p-4">
                <svg className="w-8 h-8 mx-auto text-white/20 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v16.5M21 19.5H3.75M21 9.5l-6-6m0 0l-6 6m6-6v12" />
                </svg>
                <p className="text-xs text-white/40">No hay registros para {exercise}</p>
              </div>
            ) : chartData.length === 1 ? (
              <div className="text-center p-4 w-full flex flex-col justify-between h-full">
                <span className="text-[10px] text-white/30 uppercase tracking-widest mt-2">Un solo registro</span>
                <div className="my-auto">
                  <div className="text-2xl font-black text-accent-green font-display">
                    {chartData[0][metric]}
                    <span className="text-xs font-semibold text-white/50 ml-1">
                      {metric === 'volume' ? 'kg*reps' : 'kg'}
                    </span>
                  </div>
                  <div className="text-xs text-white/40 mt-1">
                    Set: {chartData[0].bestSet.weight}kg × {chartData[0].bestSet.reps} reps
                  </div>
                </div>
                <span className="text-[9px] text-white/25 mb-1">Añade más días para ver la línea de tendencia</span>
              </div>
            ) : (
              <>
                <svg viewBox="0 0 360 150" className="w-full h-full">
                  {/* Grid Lines */}
                  <line x1="25" y1="20" x2="335" y2="20" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                  <line x1="25" y1="75" x2="335" y2="75" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                  <line x1="25" y1="130" x2="335" y2="130" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
                  
                  <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d36b" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#22d36b" stopOpacity="0.00" />
                    </linearGradient>
                  </defs>

                  {/* Filled Area */}
                  <path d={areaD} fill="url(#chartGradient)" />

                  {/* Curved / Straight Line */}
                  <motion.path
                    d={pathD}
                    fill="none"
                    stroke="#22d36b"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />

                  {/* Dots on line */}
                  {svgCoords.map((pt, i) => (
                    <g key={i} className="cursor-pointer" onClick={() => setSelectedPointIndex(i)}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="6.5"
                        fill={selectedPointIndex === i ? '#ffffff' : '#050507'}
                        stroke="#22d36b"
                        strokeWidth="3"
                        className="transition-all duration-150"
                      />
                      {/* Interaction glow target */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="16"
                        fill="transparent"
                      />
                    </g>
                  ))}
                </svg>

                {/* Inline Tooltip when a point is tapped */}
                <AnimatePresence>
                  {selectedPoint && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-ink-900/95 border border-white/10 rounded-xl px-3 py-1.5 shadow-soft flex items-center gap-3 text-xs text-white/90 backdrop-blur-md"
                    >
                      <div>
                        <span className="text-[10px] text-white/40 block leading-tight">{selectedPoint.label}</span>
                        <span className="font-extrabold text-accent-green">
                          {selectedPoint.value}
                          {metric === 'volume' ? ' kg*reps' : ' kg'}
                        </span>
                      </div>
                      <div className="h-5 w-px bg-white/10" />
                      <div className="text-[11px]">
                        Máx Set: <span className="font-semibold">{selectedPoint.details.bestSet.weight}kg × {selectedPoint.details.bestSet.reps} reps</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>

          {/* Stats Progression box */}
          {statsComparison && (
            <div className="mt-3 flex items-center justify-between p-3 rounded-2xl bg-white/5 text-xs">
              <span className="text-white/60">Comparado con entrenamiento anterior:</span>
              <span className={`font-bold flex items-center gap-1 ${
                statsComparison.isGain ? 'text-accent-green' : 'text-accent-red'
              }`}>
                {statsComparison.isGain ? '▲' : '▼'} {Math.abs(statsComparison.diff)}
                {metric === 'volume' ? ' kg*reps' : ' kg'} ({statsComparison.isGain ? '+' : ''}{statsComparison.pct}%)
              </span>
            </div>
          )}
        </div>

        {/* Add Set Logger Form */}
        <div className="card mb-4 p-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/50 block mb-3">
            Registrar Nueva Serie para {exercise}
          </h3>
          <form onSubmit={handleAddLog} className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-white/60 block mb-1">Peso (kg)</label>
                <input
                  type="number"
                  step="any"
                  placeholder="Ej. 40"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full bg-ink-900 border border-white/10 rounded-xl px-3 py-2.5 text-base font-bold focus:outline-none focus:ring-1 focus:ring-accent-green"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-white/60 block mb-1">Repeticiones</label>
                <input
                  type="number"
                  placeholder="Ej. 8"
                  value={repsInput}
                  onChange={(e) => setRepsInput(e.target.value)}
                  className="w-full bg-ink-900 border border-white/10 rounded-xl px-3 py-2.5 text-base font-bold focus:outline-none focus:ring-1 focus:ring-accent-green"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-white/60 block mb-1">Fecha</label>
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full bg-ink-900 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-accent-green"
                  required
                />
              </div>
              <button type="submit" className="btn-primary mt-[18px] py-2.5 text-xs">
                Guardar
              </button>
            </div>
          </form>
        </div>

        {/* History Details list */}
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-white/50">
          Historial de series
        </div>
        
        {exerciseLogs.length === 0 ? (
          <div className="card p-5 text-sm text-white/55 text-center">
            Introduce tu primer set arriba para empezar a comparar.
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            <AnimatePresence>
              {[...exerciseLogs].reverse().map((log) => {
                const oneRm = calculate1RM(log.weight, log.reps);
                const localDateStr = new Date(log.date).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                });

                return (
                  <motion.li
                    key={log.id}
                    layout
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    className="flex items-center justify-between rounded-2xl bg-ink-800/70 p-4 ring-1 ring-white/5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-extrabold text-white text-base">
                          {log.weight} kg
                        </span>
                        <span className="text-white/40 text-xs">×</span>
                        <span className="font-extrabold text-white text-base">
                          {log.reps} reps
                        </span>
                      </div>
                      <div className="text-[10px] text-white/40 mt-1 font-semibold">
                        {localDateStr}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-xs font-bold text-accent-green">
                          {oneRm} kg
                        </div>
                        <div className="text-[8px] text-white/30 uppercase tracking-wider font-extrabold">
                          Est. 1RM
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteLog(log.id)}
                        className="p-2 text-white/30 hover:text-accent-red rounded-lg transition-colors"
                        aria-label="Eliminar set"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>
    </main>
  );
}
