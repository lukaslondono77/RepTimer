import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';

const Landing = lazy(() => import('./pages/Landing.jsx'));
const Timer = lazy(() => import('./pages/Timer.jsx'));
const Routines = lazy(() => import('./pages/Routines.jsx'));
const Progress = lazy(() => import('./pages/Progress.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Coach = lazy(() => import('./pages/Coach.jsx'));

function PageFallback() {
  return (
    <div className="flex h-[100dvh] items-center justify-center bg-ink-950">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-accent-green" />
    </div>
  );
}

export default function App() {
  return (
    <div className="relative mx-auto flex min-h-[100dvh] max-w-md flex-col bg-transparent">
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/timer" element={<Timer />} />
          <Route path="/routines" element={<Routines />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/coach" element={<Coach />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <NavBar />
    </div>
  );
}
