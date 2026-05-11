import PageHeader from '../components/PageHeader.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { speak, primeVoices } from '../utils/voice.js';
import { beepLong, ensureAudio } from '../utils/audio.js';
import { vibrate, VIBRATE_END } from '../utils/vibration.js';

export default function SettingsPage() {
  const { settings, update, reset } = useSettings();

  return (
    <main className="relative min-h-[100dvh] pb-28">
      <PageHeader title="Ajustes" subtitle="Personaliza la retroalimentación y el comportamiento." />

      <section className="mx-auto w-full max-w-md px-5">
        <Group title="Retroalimentación">
          <Toggle
            label="Sonido"
            hint="Pitidos al final de la cuenta y los últimos 3 segundos"
            value={settings.soundEnabled}
            onChange={(v) => update({ soundEnabled: v })}
          />
          <Toggle
            label="Avisos de voz"
            hint='"Se acabó el descanso", "3, 2, 1, ¡Ya!"'
            value={settings.voiceEnabled}
            onChange={(v) => update({ voiceEnabled: v })}
          />
          <Toggle
            label="Vibración"
            hint="Solo móvil — retroalimentación táctil al final de cada fase"
            value={settings.vibrationEnabled}
            onChange={(v) => update({ vibrationEnabled: v })}
          />
        </Group>

        <Group title="Opciones de voz">
          <Toggle
            label='"3, 2, 1, ¡Ya!"'
            hint="Cuenta regresiva hablada en los últimos segundos"
            value={settings.countdownVoice}
            onChange={(v) => update({ countdownVoice: v })}
          />
          <Toggle
            label='"Se acabó el descanso"'
            hint="Aviso hablado cuando termina el descanso"
            value={settings.endVoice}
            onChange={(v) => update({ endVoice: v })}
          />
          <Slider
            label="Volumen de pitido"
            value={settings.beepVolume}
            min={0}
            max={1}
            step={0.05}
            onChange={(v) => update({ beepVolume: v })}
            display={`${Math.round(settings.beepVolume * 100)}%`}
          />
        </Group>

        <Group title="Pantalla">
          <Toggle
            label="Mantener pantalla encendida"
            hint="Evita que tu teléfono se apague durante los entrenamientos"
            value={settings.keepScreenAwake}
            onChange={(v) => update({ keepScreenAwake: v })}
          />
          <Toggle
            label="Pantalla completa al iniciar"
            hint="Abre la vista grande del temporizador cuando inicia un descanso"
            value={settings.fullscreenOnStart}
            onChange={(v) => update({ fullscreenOnStart: v })}
          />
        </Group>

        <Group title="Prueba">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                ensureAudio();
                primeVoices();
                if (settings.soundEnabled) beepLong(settings.beepVolume);
                if (settings.voiceEnabled) speak('Se acabó el descanso', { lang: settings.voiceLang });
                if (settings.vibrationEnabled) vibrate(VIBRATE_END);
              }}
              className="btn-primary px-4 py-3"
            >
              Probar aviso de fin
            </button>
            <button
              onClick={() => speak('Tres, dos, uno, ya', { lang: settings.voiceLang })}
              className="btn-ghost px-4 py-3"
            >
              Probar voz
            </button>
          </div>
        </Group>

        <Group title="Zona de peligro">
          <button
            onClick={() => {
              if (!window.confirm('¿Restablecer todos los ajustes a valores predeterminados?')) return;
              reset();
            }}
            className="btn-outline w-full py-3 text-sm"
          >
            Restablecer ajustes
          </button>
          <button
            onClick={() => {
              if (!window.confirm('¿Borrar todas las rutinas guardadas y el historial?')) return;
              try {
                localStorage.removeItem('reptimer:routines:v1');
                localStorage.removeItem('reptimer:history:v1');
              } catch {
                /* noop */
              }
              window.location.reload();
            }}
            className="btn-danger w-full py-3 text-sm"
          >
            Borrar rutinas e historial
          </button>
        </Group>

        <p className="mt-8 text-center text-[10px] uppercase tracking-[0.3em] text-white/30">
          RepTimer · v1.0.0 · sin conexión
        </p>
      </section>
    </main>
  );
}

function Group({ title, children }) {
  return (
    <div className="mb-5">
      <div className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-white/50">
        {title}
      </div>
      <div className="card flex flex-col gap-3 p-4">{children}</div>
    </div>
  );
}

function Toggle({ label, hint, value, onChange }) {
  return (
    <label className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-white">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-white/45">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
          value ? 'bg-accent-green' : 'bg-ink-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            value ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
}

function Slider({ label, value, onChange, min, max, step, display }) {
  const pct = Math.round(((value - min) / (max - min)) * 100);
  return (
    <label className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-white">{label}</span>
        <span className="text-xs text-white/55">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ '--val': `${pct}%` }}
      />
    </label>
  );
}
