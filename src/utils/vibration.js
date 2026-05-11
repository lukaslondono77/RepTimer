export function vibrate(pattern) {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  } catch {
    /* noop */
  }
}

export const VIBRATE_TICK = [25];
export const VIBRATE_END = [120, 80, 220];
export const VIBRATE_HALF = [40, 40, 40];
