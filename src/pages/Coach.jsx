import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import PageHeader from '../components/PageHeader.jsx';
import useAI from '../hooks/useAI.js';
import { uid } from '../utils/format.js';

export default function CoachPage() {
  const navigate = useNavigate();
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef(null);
  
  // Track action notifications shown inline
  const [activeActions, setActiveActions] = useState([]);

  // Command Action Executer
  const handleAIAction = (cmd) => {
    const actionId = uid();
    const { action, data } = cmd;

    if (action === 'set_timer') {
      const seconds = data.seconds || 60;
      // Add notification to chat
      setActiveActions((prev) => [
        ...prev,
        {
          id: actionId,
          type: 'set_timer',
          message: `⏰ Configurando descanso a ${seconds} segundos... Redirigiendo en 2s.`,
          data: { seconds }
        }
      ]);
      // Navigate to /timer in 2 seconds, passing startRestSeconds
      setTimeout(() => {
        navigate('/timer', { state: { startRestSeconds: seconds } });
      }, 2000);
    } 
    
    else if (action === 'create_routine') {
      try {
        const routines = JSON.parse(localStorage.getItem('reptimer:routines:v1') || '[]');
        const newRoutine = {
          id: uid(),
          name: data.name || 'Rutina Inteligente',
          mode: data.mode || 'interval',
          rounds: data.rounds || 5,
          config: {
            workSec: data.config?.workSec || 30,
            restSec: data.config?.restSec || 30,
            prepSec: 10,
            exercises: data.config?.exercises || []
          }
        };
        localStorage.setItem('reptimer:routines:v1', JSON.stringify([newRoutine, ...routines]));

        setActiveActions((prev) => [
          ...prev,
          {
            id: actionId,
            type: 'create_routine',
            message: `🏋️ ¡Rutina "${newRoutine.name}" creada y guardada!`,
            data: newRoutine
          }
        ]);
      } catch (err) {
        console.error('Failed to create routine:', err);
      }
    } 
    
    else if (action === 'log_exercise') {
      try {
        const logs = JSON.parse(localStorage.getItem('reptimer:strength_logs:v1') || '[]');
        const newLog = {
          id: uid(),
          exerciseName: data.exerciseName || 'Ejercicio',
          weight: parseFloat(data.weight) || 0,
          reps: parseInt(data.reps, 10) || 0,
          date: Date.now()
        };
        localStorage.setItem('reptimer:strength_logs:v1', JSON.stringify([newLog, ...logs]));

        setActiveActions((prev) => [
          ...prev,
          {
            id: actionId,
            type: 'log_exercise',
            message: `💪 Serie registrada: ${newLog.exerciseName} — ${newLog.weight}kg x ${newLog.reps} repeticiones.`,
            data: newLog
          }
        ]);
      } catch (err) {
        console.error('Failed to log exercise:', err);
      }
    }
  };

  const {
    status,
    progress,
    error,
    messages,
    loadModel,
    sendMessage,
    clearChat,
    setMessages
  } = useAI(handleAIAction);

  // Dynamic context generation containing user's database snapshot
  const getContextString = () => {
    try {
      const logs = JSON.parse(localStorage.getItem('reptimer:strength_logs:v1') || '[]');
      const routines = JSON.parse(localStorage.getItem('reptimer:routines:v1') || '[]');
      
      const recentLogs = logs.slice(0, 10).map((l) => 
        `- ${l.exerciseName}: ${l.weight}kg x ${l.reps} repeticiones (${new Date(l.date).toLocaleDateString('es-ES')})`
      ).join('\n');
      
      const routineList = routines.map((r) => `- ${r.name} (${r.mode === 'interval' ? 'Intervalos' : 'Circuito'})`).join('\n');
      
      return `[DATOS DE REPTIMER EN EL TELÉFONO DEL USUARIO]
Usa estos datos si el usuario pregunta por su progreso, historial o entrenamientos. Responde solo con datos reales presentes aquí.

RUTINAS GUARDADAS:
${routineList || 'Ninguna rutina guardada.'}

HISTORIAL DE SERIES RECIENTES (LÍMITADO A LAS ÚLTIMAS 10):
${recentLogs || 'Ninguna serie de fuerza registrada todavía.'}`;
    } catch (e) {
      return '';
    }
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || status !== 'ready') return;
    
    const textToSend = inputText.trim();
    setInputText('');
    sendMessage(textToSend, getContextString());
  };

  const handleSuggestion = (prompt) => {
    if (status !== 'ready') return;
    sendMessage(prompt, getContextString());
  };

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  const suggestionChips = [
    { text: '⏱️ Descanso de 1.5 min', prompt: 'Configura un descanso de 1 minuto y medio' },
    { text: '🏋️ Log: Sentadillas 8x80kg', prompt: 'Registra una serie de Sentadillas: 8 repeticiones con 80kg' },
    { text: '📈 Analizar mi progreso', prompt: '¿Cómo va mi progreso en el gimnasio con las series que tengo registradas?' },
    { text: '🏃 Crear circuito HIIT', prompt: 'Crea una rutina de circuito llamada HIIT Quemagrasa con 6 rondas, 40 segundos de trabajo y 20 de descanso, con flexiones, sentadillas y plancha' }
  ];

  return (
    <main className="relative flex flex-col h-[100dvh] pb-28 bg-ink-950">
      <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />

      <PageHeader
        title="Coach IA"
        subtitle="Entrenador personal local y privado. Funciona 100% offline."
        right={
          status === 'ready' && (
            <button
              onClick={() => {
                if (window.confirm('¿Deseas vaciar el chat?')) {
                  clearChat();
                  setActiveActions([]);
                }
              }}
              className="btn-ghost h-9 px-3 text-[10px] uppercase font-bold tracking-wider"
            >
              Vaciar
            </button>
          )
        }
      />

      <section className="flex-1 overflow-y-auto px-5 relative z-10 flex flex-col justify-between">
        
        {/* State A: Idle (Unloaded Model) */}
        {status === 'idle' && (
          <div className="my-auto flex flex-col items-center justify-center text-center max-w-sm mx-auto">
            <div className="w-16 h-16 rounded-full bg-accent-green/10 flex items-center justify-center text-accent-green mb-6 border border-accent-green/20 shadow-glow">
              <SparklesIcon className="w-8 h-8" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white mb-3">
              Activa tu Coach Inteligente
            </h2>
            <p className="text-sm text-white/60 leading-relaxed mb-6">
              Descarga el modelo LLM para ejecutar inteligencia artificial local en tu teléfono.
              Tus mensajes nunca viajan a servidores y funciona perfectamente <strong>sin internet</strong>.
            </p>
            <div className="card p-4 mb-6 w-full text-left bg-ink-900/60 text-xs text-white/55 border border-white/5">
              <div className="flex gap-2 items-start">
                <span className="text-accent-green">⚡</span>
                <p><strong>Descarga única:</strong> ~350 MB en caché.</p>
              </div>
              <div className="flex gap-2 items-start mt-2">
                <span className="text-accent-green">🔒</span>
                <p><strong>Privacidad total:</strong> Cero datos salen del dispositivo.</p>
              </div>
            </div>
            <button
              onClick={loadModel}
              className="btn-primary w-full py-4 text-sm font-bold uppercase tracking-wider"
            >
              Descargar y Activar Coach
            </button>
          </div>
        )}

        {/* State B: Loading / Downloading Progress */}
        {status === 'loading' && (
          <div className="my-auto flex flex-col items-center justify-center text-center max-w-sm mx-auto w-full">
            <div className="w-12 h-12 rounded-full border-2 border-white/10 border-t-accent-green animate-spin mb-6" />
            <h3 className="text-lg font-bold text-white mb-2">
              Descargando Modelo de IA...
            </h3>
            <p className="text-xs text-white/45 mb-6 max-w-[280px]">
              Esto puede tardar un momento dependiendo de tu conexión. Se guardará en la memoria del teléfono.
            </p>

            {progress ? (
              <div className="w-full">
                <div className="flex justify-between text-xs text-white/70 mb-1.5 px-1 font-mono">
                  <span className="truncate max-w-[200px]" title={progress.file}>
                    {progress.file?.split('/').pop() || 'Cargando archivo...'}
                  </span>
                  <span>{Math.round(progress.progress || 0)}%</span>
                </div>
                <div className="w-full h-2.5 bg-ink-800 rounded-full overflow-hidden border border-white/5 p-[1px]">
                  <motion.div
                    className="h-full bg-accent-green rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress.progress || 0}%` }}
                    transition={{ duration: 0.1 }}
                  />
                </div>
                {progress.loaded && progress.total && (
                  <div className="text-[10px] text-white/40 mt-1.5 font-mono">
                    {(progress.loaded / (1024 * 1024)).toFixed(1)} MB / {(progress.total / (1024 * 1024)).toFixed(1)} MB
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-white/45 animate-pulse-slow">
                Iniciando descarga y preparando búfer de WebGPU/WASM...
              </div>
            )}
          </div>
        )}

        {/* State C: Error State */}
        {status === 'error' && (
          <div className="my-auto flex flex-col items-center justify-center text-center max-w-sm mx-auto">
            <div className="w-12 h-12 rounded-full bg-accent-red/10 flex items-center justify-center text-accent-red mb-4 border border-accent-red/20">
              ⚠️
            </div>
            <h3 className="text-lg font-bold text-white mb-2">
              Error al inicializar la IA
            </h3>
            <p className="text-xs text-white/55 mb-6 leading-relaxed">
              {error || 'Hubo un problema al compilar el cargador de WebGL/WebGPU.'}
            </p>
            <button
              onClick={loadModel}
              className="btn-primary px-6 py-3 text-xs uppercase tracking-wider"
            >
              Reintentar Descarga
            </button>
          </div>
        )}

        {/* State D: Ready & Generating (Chat Session active) */}
        {(status === 'ready' || status === 'generating' || messages.length > 0) && status !== 'idle' && status !== 'loading' && (
          <div className="flex flex-col h-full justify-between flex-1">
            
            {/* Messages Display */}
            <div className="flex-1 overflow-y-auto space-y-4 py-4 pr-1">
              {messages.length === 0 && (
                <div className="card p-5 text-center text-xs text-white/50 leading-relaxed border border-white/5">
                  👋 <strong>¡Hola! Soy tu Coach RepTimer de IA local.</strong>
                  <br />
                  Puedo ayudarte a planificar tu entrenamiento, registrar tus series de fuerza, configurar descansos automáticos o analizar tus progresos. ¡Escríbeme!
                </div>
              )}

              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      m.role === 'user'
                        ? 'bg-accent-green/10 text-white rounded-br-none ring-1 ring-accent-green/20'
                        : 'bg-ink-800/80 text-white/90 rounded-bl-none ring-1 ring-white/5 backdrop-blur-md'
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.content}</p>
                  </div>
                </div>
              ))}

              {/* Inline notifications of actions executed */}
              {activeActions.map((action) => (
                <div key={action.id} className="flex justify-center">
                  <div className="card py-2.5 px-4 bg-ink-900 border border-accent-green/25 text-xs text-accent-green font-semibold flex flex-col gap-1 shadow-glow/10 max-w-[90%]">
                    <p>{action.message}</p>
                    {action.type === 'create_routine' && (
                      <button
                        onClick={() => navigate('/timer', { state: { routine: action.data } })}
                        className="btn-primary mt-1.5 py-1 px-3 text-[10px]"
                      >
                        Iniciar esta rutina ahora ⚡
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Loading Indicator when generating */}
              {status === 'generating' && (
                <div className="flex justify-start">
                  <div className="bg-ink-800/60 rounded-2xl rounded-bl-none px-4 py-3 ring-1 ring-white/5 backdrop-blur-md">
                    <div className="flex gap-1.5 items-center py-1">
                      <div className="w-1.5 h-1.5 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-1.5 h-1.5 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-1.5 h-1.5 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Action Suggestion Chips */}
            {status === 'ready' && messages.length < 6 && (
              <div className="py-2 flex gap-2 overflow-x-auto no-scrollbar scroll-smooth">
                {suggestionChips.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestion(chip.prompt)}
                    className="shrink-0 bg-ink-850/90 text-[11px] font-semibold text-white/80 border border-white/5 py-1.5 px-3 rounded-full hover:bg-ink-800 hover:text-white transition-colors"
                  >
                    {chip.text}
                  </button>
                ))}
              </div>
            )}

            {/* Input Form */}
            <form onSubmit={handleSend} className="py-3 flex gap-2 items-center bg-ink-950/80 backdrop-blur-sm relative z-20">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={status === 'ready' ? "Escribe al Coach..." : "Coach pensando..."}
                disabled={status !== 'ready'}
                className="flex-1 bg-ink-900 border border-white/5 rounded-2xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:border-accent-green/50 focus:ring-1 focus:ring-accent-green/20 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={status !== 'ready' || !inputText.trim()}
                className="btn-primary h-11 w-11 flex items-center justify-center p-0 rounded-2xl shrink-0"
                aria-label="Enviar mensaje"
              >
                <SendIcon className="w-5 h-5 text-ink-950" />
              </button>
            </form>
            
          </div>
        )}

      </section>
    </main>
  );
}

// Icons
function SparklesIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="m5 3 1 2.5L8.5 6 6 7 5 9.5 4 7 1.5 6 4 5.5z" />
      <path d="M19 17l1 2.5 2.5.5-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" />
    </svg>
  );
}

function SendIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}
