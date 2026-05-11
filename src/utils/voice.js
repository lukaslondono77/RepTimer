/**
 * Voice announcements using the Web Speech API.
 * Gracefully no-ops if speechSynthesis is unavailable.
 */

function pickVoice(lang = 'en-US') {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || !voices.length) return null;
  return (
    voices.find((v) => v.lang === lang && /female|samantha|google|natural/i.test(v.name)) ||
    voices.find((v) => v.lang === lang) ||
    voices.find((v) => v.lang.startsWith(lang.split('-')[0])) ||
    voices[0]
  );
}

export function speak(text, opts = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  const { lang = 'en-US', rate = 1.0, pitch = 1.0, volume = 1.0, interrupt = true } = opts;
  try {
    if (interrupt) window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    u.pitch = pitch;
    u.volume = volume;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  } catch {
    /* noop */
  }
}

export function cancelSpeech() {
  try {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  } catch {
    /* noop */
  }
}

export function primeVoices() {
  // Loading voices is async on Chrome; trigger once early.
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.getVoices();
  } catch {
    /* noop */
  }
}
