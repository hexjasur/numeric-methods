import { isWinterSeason } from '@/lib/winter-season';

/** `auto` follows the season, `on`/`off` override it. */
export type WinterMode = 'auto' | 'on' | 'off';

export interface AppSettings {
  /** Turns off every animation, the splash screen and the winter decorations. */
  reduceMotion: boolean;
  winter: WinterMode;
}

export const DEFAULT_SETTINGS: AppSettings = {
  reduceMotion: false,
  winter: 'auto',
};

export const SETTINGS_KEY = 'app-settings';
export const SETTINGS_EVENT = 'app-settings-change';

/** Parses the stored JSON, falling back to defaults for anything malformed. */
export function parseSettings(raw: string | null): AppSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_SETTINGS;
    const obj = parsed as Record<string, unknown>;
    const winter: WinterMode =
      obj.winter === 'on' || obj.winter === 'off' || obj.winter === 'auto'
        ? obj.winter
        : DEFAULT_SETTINGS.winter;
    return { reduceMotion: obj.reduceMotion === true, winter };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Winter decorations show only when motion is allowed and the mode says so. */
export function isWinterActive(settings: AppSettings, now: Date = new Date()): boolean {
  if (settings.reduceMotion) return false;
  if (settings.winter === 'on') return true;
  if (settings.winter === 'off') return false;
  return isWinterSeason(now);
}

/** Mirrors settings onto <html> so CSS can react without waiting for React. */
export function applySettingsToDocument(settings: AppSettings): void {
  const root = document.documentElement;
  root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  if (isWinterActive(settings)) {
    root.dataset.winter = 'true';
  } else {
    delete root.dataset.winter;
  }
}

export function readRawSettings(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(SETTINGS_KEY);
  } catch {
    return null;
  }
}

export function writeSettings(patch: Partial<AppSettings>): void {
  const next: AppSettings = { ...parseSettings(readRawSettings()), ...patch };
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; the change still applies for this page view
  }
  applySettingsToDocument(next);
  window.dispatchEvent(new Event(SETTINGS_EVENT));
}

let cachedRaw: string | null | undefined;
let cachedSettings: AppSettings = DEFAULT_SETTINGS;

/**
 * Stable snapshot for useSyncExternalStore: the same object is returned
 * until the stored value actually changes.
 */
export function getSettingsSnapshot(): AppSettings {
  const raw = readRawSettings();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSettings = parseSettings(raw);
  }
  return cachedSettings;
}

export function subscribeSettings(callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SETTINGS_KEY) callback();
  };
  window.addEventListener(SETTINGS_EVENT, callback);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(SETTINGS_EVENT, callback);
    window.removeEventListener('storage', onStorage);
  };
}
