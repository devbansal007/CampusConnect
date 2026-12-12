export type HapticType = 'light' | 'medium' | 'success' | 'error';

const STORAGE_KEY = 'cc_haptics_enabled';

const PATTERNS: Record<HapticType, number | number[]> = {
  light: 10,
  medium: 20,
  success: [15, 30, 15],
  error: [40, 30, 40],
};

export function isHapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function getHapticsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage unavailability
  }
}

export function triggerHaptic(type: HapticType = 'light'): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (!getHapticsEnabled()) return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (typeof navigator.vibrate !== 'function') return false;

  try {
    return navigator.vibrate(PATTERNS[type] ?? PATTERNS.light);
  } catch {
    return false;
  }
}
