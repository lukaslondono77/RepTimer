import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageHeader from '../components/PageHeader.jsx';

export default function Landing() {
  return (
    <main className="relative min-h-[100dvh] pb-28">
      <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />

      <PageHeader
        title="RepTimer"
        subtitle="Hecho para entrenadores que no tienen tiempo que perder."
      />

      <section className="mx-auto w-full max-w-md px-5">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card relative overflow-hidden p-6"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent-green/15 blur-3xl" />
          <div className="relative">
            <div className="text-xs font-bold uppercase tracking-[0.3em] text-accent-green">
              Modo Entrenador
            </div>
            <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight text-white">
              Controla los descansos con un solo toque.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              Dígitos enormes, avisos de voz, vibración y un anillo circular visible
              desde cualquier punto del gimnasio. Sin configuración, sin registro — solo presiona y entrena.
            </p>
            <Link to="/timer" className="btn-primary mt-5 w-full py-4 text-lg">
              Abrir Temporizador
            </Link>
          </div>
        </motion.div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <FeatureCard
            title="1·2·3 min descanso"
            body="Botones rápidos de un toque para los descansos que los entrenadores usan el 95% del tiempo."
          />
          <FeatureCard
            title="Avisos de voz"
            body="Anuncios hablados cuando termina el descanso — mantén los ojos en los atletas."
          />
          <FeatureCard
            title="Intervalos / Circuito"
            body="Alternancia automática de trabajo y descanso con rondas + lista de ejercicios."
          />
          <FeatureCard
            title="Rutinas guardadas"
            body="Guarda entrenamientos localmente y reutilízalos cada sesión, sin conexión."
          />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link to="/routines" className="btn-ghost py-4">
            Rutinas guardadas
          </Link>
          <Link to="/settings" className="btn-outline py-4">
            Ajustes
          </Link>
        </div>

        <p className="mt-8 text-center text-xs text-white/30">
          PWA · Instalable · Funciona sin conexión
        </p>
      </section>
    </main>
  );
}

function FeatureCard({ title, body }) {
  return (
    <div className="card flex flex-col gap-1 p-4">
      <div className="font-display text-base font-bold text-white">{title}</div>
      <div className="text-xs leading-relaxed text-white/55">{body}</div>
    </div>
  );
}
