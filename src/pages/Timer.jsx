import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import PageHeader from '../components/PageHeader.jsx';
import CountdownTimer from '../components/CountdownTimer.jsx';
import Stopwatch from '../components/Stopwatch.jsx';
import QuickRestButtons from '../components/QuickRestButtons.jsx';
import CustomTimerInput from '../components/CustomTimerInput.jsx';
import RoundsCounter from '../components/RoundsCounter.jsx';
import ExerciseNameDisplay from '../components/ExerciseNameDisplay.jsx';
import ModeSwitch from '../components/ModeSwitch.jsx';
import IntervalControls from '../components/IntervalControls.jsx';
import FullscreenOverlay from '../components/FullscreenOverlay.jsx';

import useTimer from '../hooks/useTimer.js';
import useStopwatch from '../hooks/useStopwatch.js';
import useWakeLock from '../hooks/useWakeLock.js';
import useLocalStorage from '../hooks/useLocalStorage.js';
import { useSettings } from '../context/SettingsContext.jsx';

import {
  beepShort,
  beepLong,
  beepCountdown,
  beepGo,
  ensureAudio
} from '../utils/audio.js';
import { speak, primeVoices, cancelSpeech } from '../utils/voice.js';
import { vibrate, VIBRATE_END, VIBRATE_TICK, VIBRATE_HALF } from '../utils/vibration.js';
import { uid } from '../utils/format.js';

const HISTORY_KEY = 'reptimer:history:v1';

const DEFAULT_INTERVAL = {
  workSec: 40,
  restSec: 20,
  rounds: 8,
  prepSec: 10,
  exercises: []
};

export default function TimerPage() {
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();

  // Routine handoff from /routines via navigate(state)
  const incomingRoutine = location.state?.routine || null;

  const [mode, setMode] = useState(incomingRoutine?.mode || 'manual');
  const [exerciseName, setExerciseName] = useState(incomingRoutine?.exerciseName || '');
  const [round, setRound] = useState(1);
  const [targetRounds, setTargetRounds] = useState(incomingRoutine?.rounds ?? null);
  const [phase, setPhase] = useState('idle'); // idle | prep | work | rest | done
  const [intervalCfg, setIntervalCfg] = useState({
    ...DEFAULT_INTERVAL,
    ...(incomingRoutine?.config || {})
  });
  const [fullscreen, setFullscreen] = useState(false);

  const [history, setHistory] = useLocalStorage(HISTORY_KEY, []);
  const [strengthLogs, setStrengthLogs] = useLocalStorage('reptimer:strength_logs:v1', []);
  const [lastWeight, setLastWeight] = useLocalStorage('reptimer:last_weight:v1', 40);
  const [lastReps, setLastReps] = useLocalStorage('reptimer:last_reps:v1', 8);
  const [showLogSuccess, setShowLogSuccess] = useState(false);

  const stopwatch = useStopwatch();

  // Build a ref-stable handler to avoid re-creating the timer
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const roundRef = useRef(round);
  roundRef.current = round;
  const intervalCfgRef = useRef(intervalCfg);
  intervalCfgRef.current = intervalCfg;
  const targetRoundsRef = useRef(targetRounds);
  targetRoundsRef.current = targetRounds;

  // Voice / audio cue at every whole-second mark
  const handleSecond = useCallback(
    (s) => {
      if (s <= 0) return;
      // last 3 seconds: tick beep + voice "3,2,1"
      if (s <= 3 && s >= 1) {
        if (settings.soundEnabled) beepCountdown(settings.beepVolume);
        if (settings.vibrationEnabled) vibrate(VIBRATE_TICK);
        if (settings.voiceEnabled && settings.countdownVoice) {
          speak(String(s), { lang: settings.voiceLang, rate: 1.05 });
        }
      }
    },
    [settings]
  );

  const handleEnd = useCallback(() => {
    // End-of-phase actions: audio, voice, vibration, possibly auto-transition
    if (settings.soundEnabled) beepLong(settings.beepVolume);
    if (settings.vibrationEnabled) vibrate(VIBRATE_END);

    const currentPhase = phaseRef.current;
    const currentMode = modeRef.current;
    const cfg = intervalCfgRef.current;

    if (currentMode === 'manual') {
      if (settings.voiceEnabled && settings.endVoice) {
        speak('Se acabó el descanso', { lang: settings.voiceLang });
      }
      setPhase('idle');
      pushHistory({
        type: 'rest',
        seconds: Math.round((cdRef.current?.totalMs || 0) / 1000),
        exerciseName,
        at: Date.now()
      });
      return;
    }

    // Interval / Circuit auto-transition state machine
    if (currentPhase === 'prep') {
      // After prep → work
      if (settings.voiceEnabled) {
        if (settings.countdownVoice) speak('¡Ya!', { lang: settings.voiceLang });
      }
      if (settings.soundEnabled) beepGo(settings.beepVolume);
      setPhase('work');
      const exName = pickCircuitExercise(cfg, roundRef.current);
      if (exName) setExerciseName(exName);
      countdown.start(cfg.workSec);
      return;
    }
    if (currentPhase === 'work') {
      if (settings.voiceEnabled && settings.endVoice) {
        speak('Descanso', { lang: settings.voiceLang });
      }
      setPhase('rest');
      countdown.start(cfg.restSec);
      return;
    }
    if (currentPhase === 'rest') {
      const totalRounds = targetRoundsRef.current ?? cfg.rounds ?? 1;
      const next = roundRef.current + 1;
      if (next > totalRounds) {
        if (settings.voiceEnabled) speak('Entrenamiento completo', { lang: settings.voiceLang });
        setPhase('done');
        pushHistory({
          type: 'session',
          rounds: totalRounds,
          mode: currentMode,
          at: Date.now()
        });
        return;
      }
      setRound(next);
      if (settings.voiceEnabled && settings.countdownVoice) {
        speak(`Ronda ${next}, ¡ya!`, { lang: settings.voiceLang });
      }
      setPhase('work');
      const exName = pickCircuitExercise(cfg, next);
      if (exName) setExerciseName(exName);
      countdown.start(cfg.workSec);
    }
  }, [settings, exerciseName]);

  const countdown = useTimer({ onSecond: handleSecond, onEnd: handleEnd });
  const cdRef = useRef(countdown);
  cdRef.current = countdown;

  // Wake lock during any active session
  useWakeLock(
    settings.keepScreenAwake &&
      (countdown.running || stopwatch.running || phase !== 'idle')
  );

  // Prime voices and audio context on first user interaction with the page
  useEffect(() => {
    primeVoices();
    const onTouch = () => {
      ensureAudio();
      primeVoices();
      document.removeEventListener('pointerdown', onTouch);
    };
    document.addEventListener('pointerdown', onTouch);
    return () => document.removeEventListener('pointerdown', onTouch);
  }, []);

  // Stop everything when leaving the page
  useEffect(
    () => () => {
      cancelSpeech();
    },
    []
  );

  function pushHistory(entry) {
    setHistory((h) => [{ id: uid(), ...entry }, ...h].slice(0, 100));
  }

  function pickCircuitExercise(cfg, r) {
    if (modeRef.current !== 'circuit') return null;
    if (!cfg.exercises?.length) return null;
    const idx = (r - 1) % cfg.exercises.length;
    return cfg.exercises[idx];
  }

  // ---------- Actions ----------
  const startRest = (seconds) => {
    ensureAudio();
    if (settings.soundEnabled) beepShort(settings.beepVolume);
    if (settings.vibrationEnabled) vibrate(VIBRATE_HALF);
    setPhase('rest');
    countdown.start(seconds);
    if (settings.fullscreenOnStart) setFullscreen(true);
  };

  useEffect(() => {
    if (location.state?.startRestSeconds) {
      const sec = location.state.startRestSeconds;
      navigate(location.pathname, { replace: true, state: {} });
      startRest(sec);
    }
  }, [location.state, navigate]);

  const startInterval = () => {
    ensureAudio();
    setRound(1);
    setTargetRounds(intervalCfg.rounds);
    const cfg = intervalCfg;
    if (cfg.prepSec > 0) {
      setPhase('prep');
      countdown.start(cfg.prepSec);
      if (settings.voiceEnabled) speak('Prepárate', { lang: settings.voiceLang });
    } else {
      setPhase('work');
      const exName = pickCircuitExercise(cfg, 1);
      if (exName) setExerciseName(exName);
      countdown.start(cfg.workSec);
      if (settings.voiceEnabled) speak('¡Ya!', { lang: settings.voiceLang });
    }
    if (settings.fullscreenOnStart) setFullscreen(true);
  };

  const stopAll = () => {
    countdown.reset();
    cancelSpeech();
    setPhase('idle');
    setFullscreen(false);
  };

  const togglePause = () => {
    if (!countdown.running) return;
    if (countdown.paused) countdown.resume();
    else countdown.pause();
  };

  const skipPhase = () => {
    // Behave as if the timer ended
    countdown.reset();
    handleEnd();
  };

  const addTime = (delta) => countdown.addTime(delta);

  const phaseLabel = useMemo(
    () =>
      ({
        idle: 'DESCANSO',
        prep: 'PREPÁRATE',
        work: 'TRABAJO',
        rest: 'DESCANSO',
        done: 'LISTO'
      }[phase]),
    [phase]
  );

  const showCountdown = countdown.totalMs > 0 || phase !== 'idle';

  return (
    <main className="relative min-h-[100dvh] pb-32">
      <PageHeader
        title="Temporizador"
        subtitle="Toca un botón de descanso para comenzar."
        right={
          <button
            onClick={() => setFullscreen(true)}
            className="btn-ghost h-10 px-3 text-xs"
            aria-label="Abrir pantalla completa"
          >
            Pantalla completa
          </button>
        }
      />

      <section className="mx-auto w-full max-w-md px-5">
        <div className="card mb-4 p-4">
          <ModeSwitch value={mode} onChange={(m) => {
            stopAll();
            setMode(m);
          }} />
        </div>

        {/* Exercise + Round (manual) */}
        {mode === 'manual' && (
          <>
            <div className="mb-3">
              <ExerciseNameDisplay value={exerciseName} onChange={setExerciseName} />
            </div>
            <div className="mb-4">
              <RoundsCounter
                round={round}
                totalRounds={targetRounds}
                onIncrement={() => setRound((r) => r + 1)}
                onDecrement={() => setRound((r) => Math.max(1, r - 1))}
                onReset={() => setRound(1)}
              />
            </div>

            {/* Quick Set Logger */}
            <div className="card mb-4 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                  Registrar Serie de Fuerza
                </span>
                <AnimatePresence>
                  {showLogSuccess && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-xs font-bold text-accent-green"
                    >
                      ¡Registrado! 🚀
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                {/* Weight Control */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-white/60 font-semibold text-center">Peso (kg)</span>
                  <div className="flex items-center justify-between bg-ink-900 rounded-xl p-1 border border-white/5">
                    <button
                      onClick={() => setLastWeight((w) => Math.max(0, Math.round((w - 2.5) * 10) / 10))}
                      className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 active:scale-95 text-xs font-bold flex items-center justify-center text-white"
                      type="button"
                    >
                      -2.5
                    </button>
                    <span className="text-sm font-extrabold text-white tabular">
                      {lastWeight}
                    </span>
                    <button
                      onClick={() => setLastWeight((w) => Math.round((w + 2.5) * 10) / 10)}
                      className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 active:scale-95 text-xs font-bold flex items-center justify-center text-white"
                      type="button"
                    >
                      +2.5
                    </button>
                  </div>
                </div>
                {/* Reps Control */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-white/60 font-semibold text-center">Repeticiones</span>
                  <div className="flex items-center justify-between bg-ink-900 rounded-xl p-1 border border-white/5">
                    <button
                      onClick={() => setLastReps((r) => Math.max(1, r - 1))}
                      className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 active:scale-95 text-xs font-bold flex items-center justify-center text-white"
                      type="button"
                    >
                      -1
                    </button>
                    <span className="text-sm font-extrabold text-white tabular">
                      {lastReps}
                    </span>
                    <button
                      onClick={() => setLastReps((r) => r + 1)}
                      className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 active:scale-95 text-xs font-bold flex items-center justify-center text-white"
                      type="button"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  if (!exerciseName.trim()) {
                    alert('Ingresa el nombre del ejercicio arriba para registrar.');
                    return;
                  }
                  const newLog = {
                    id: uid(),
                    exerciseName: exerciseName.trim(),
                    weight: parseFloat(lastWeight) || 0,
                    reps: parseInt(lastReps, 10) || 0,
                    date: Date.now()
                  };
                  setStrengthLogs((prev) => [newLog, ...prev]);
                  setShowLogSuccess(true);
                  setTimeout(() => setShowLogSuccess(false), 1500);
                }}
                className="btn-primary w-full py-2.5 text-xs font-bold"
              >
                Registrar Serie ({exerciseName || 'Sin Nombre'})
              </button>
            </div>
          </>
        )}

        {/* Countdown hero */}
        <AnimatePresence mode="popLayout">
          {showCountdown && (
            <motion.div
              key="cd"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="card mb-4 p-4"
            >
              <CountdownTimer
                remainingMs={countdown.remainingMs}
                totalMs={countdown.totalMs}
                running={countdown.running}
                paused={countdown.paused}
                label={phaseLabel}
                compact
              />

              <div className="mt-3 grid grid-cols-4 gap-2">
                <button onClick={() => addTime(-10)} className="btn-outline py-3 text-xs">
                  −10s
                </button>
                <button onClick={togglePause} className="btn-primary col-span-2 py-3 text-sm">
                  {countdown.paused ? 'Reanudar' : 'Pausar'}
                </button>
                <button onClick={() => addTime(10)} className="btn-outline py-3 text-xs">
                  +10s
                </button>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <button onClick={skipPhase} className="btn-danger py-3 text-sm">
                  Saltar
                </button>
                <button onClick={stopAll} className="btn-ghost py-3 text-sm">
                  Detener
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mode-specific controls */}
        {mode === 'manual' && (
          <>
            <div className="card mb-3 p-4">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-white/50">
                Descanso rápido
              </div>
              <QuickRestButtons onPick={startRest} disabled={countdown.running} />
            </div>

            <div className="mb-3">
              <CustomTimerInput onStart={startRest} />
            </div>

            <Stopwatch
              elapsedMs={stopwatch.elapsedMs}
              running={stopwatch.running}
              onToggle={stopwatch.toggle}
              onReset={stopwatch.reset}
              exerciseName={exerciseName}
            />
          </>
        )}

        {(mode === 'interval' || mode === 'circuit') && (
          <>
            <IntervalControls
              mode={mode}
              config={intervalCfg}
              onChange={setIntervalCfg}
              onStart={startInterval}
              disabled={countdown.running}
            />
            <div className="mt-4">
              <RoundsCounter
                round={round}
                totalRounds={targetRounds || intervalCfg.rounds}
                onIncrement={() => setRound((r) => r + 1)}
                onDecrement={() => setRound((r) => Math.max(1, r - 1))}
                onReset={() => setRound(1)}
              />
            </div>
          </>
        )}

        <button
          onClick={() => {
            const name = window.prompt('Nombre de esta rutina');
            if (!name) return;
            saveRoutine({
              id: uid(),
              name,
              mode,
              exerciseName,
              rounds: targetRounds || intervalCfg.rounds,
              config: intervalCfg,
              at: Date.now()
            });
            navigate('/routines');
          }}
          className="btn-outline mt-5 w-full py-3 text-sm"
        >
          Guardar como rutina
        </button>
      </section>

      <FullscreenOverlay
        open={fullscreen && showCountdown}
        remainingMs={countdown.remainingMs}
        totalMs={countdown.totalMs}
        running={countdown.running}
        paused={countdown.paused}
        exerciseName={exerciseName}
        round={round}
        onClose={() => setFullscreen(false)}
        onPauseToggle={togglePause}
        onAdd={addTime}
        onSkip={skipPhase}
      />
    </main>
  );
}

function saveRoutine(routine) {
  const KEY = 'reptimer:routines:v1';
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    /* noop */
  }
  list.unshift(routine);
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)));
}
