import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'reptimer:settings:v1';

const defaults = {
  soundEnabled: true,
  voiceEnabled: true,
  vibrationEnabled: true,
  countdownVoice: true, // "3, 2, 1, Go"
  endVoice: true, // "Rest time is over"
  keepScreenAwake: true,
  fullscreenOnStart: false,
  beepVolume: 0.85,
  voiceLang: 'es-ES',
  theme: 'dark'
};

const SettingsContext = createContext({
  settings: defaults,
  update: () => {},
  reset: () => {}
});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return { ...defaults, ...JSON.parse(raw) };
    } catch {
      /* noop */
    }
    return defaults;
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* noop */
    }
  }, [settings]);

  const value = useMemo(
    () => ({
      settings,
      update: (patch) => setSettings((s) => ({ ...s, ...patch })),
      reset: () => setSettings(defaults)
    }),
    [settings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}
