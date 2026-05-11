/**
 * Lightweight WebAudio beep system.
 * Uses one persistent AudioContext (lazy-initialized inside a user gesture).
 * Beeps are synthesized — no audio file fetches required, fully offline.
 */

let ctx = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function ensureAudio() {
  const c = getContext();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
}

function tone({ frequency = 880, duration = 0.18, volume = 0.8, type = 'sine', when = 0 } = {}) {
  const c = getContext();
  if (!c) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function beepShort(volume = 0.8) {
  tone({ frequency: 880, duration: 0.12, volume, type: 'sine' });
}

export function beepLong(volume = 0.9) {
  tone({ frequency: 660, duration: 0.45, volume, type: 'sine' });
  tone({ frequency: 1320, duration: 0.45, volume: volume * 0.7, type: 'sine', when: 0.02 });
}

export function beepCountdown(volume = 0.85) {
  // ascending two-tone tick
  tone({ frequency: 740, duration: 0.1, volume, type: 'square' });
}

export function beepGo(volume = 0.95) {
  tone({ frequency: 980, duration: 0.18, volume, type: 'sine' });
  tone({ frequency: 1480, duration: 0.28, volume, type: 'sine', when: 0.08 });
}
