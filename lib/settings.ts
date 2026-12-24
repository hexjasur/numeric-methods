import { isWinterSeason } from '@/lib/winter-season';

/** `auto` follows the season, `on` and `off` override it. */
export type WinterMode = 'auto' | 'on' | 'off';
export type SnowLevel = 'light' | 'soft' | 'heavy';

/** Three steps are enough to feel a difference without needing a free-form slider. */
export type FontSize = 'normal' | 'large' | 'xl';

export interface AppSettings {
  /** Turns off every animation and the splash screen. */
  reduceMotion: boolean;
  winter: WinterMode;
  snow: boolean;
  snowLevel: SnowLevel;
  garland: boolean;
  hats: boolean;
  /** Scales the body text inside the page content only (not the sidebar/navbar). */
  contentFontSize: FontSize;
  /** Scales KaTeX-rendered math on top of the content scale. */
  mathFontSize: FontSize;
}

export const DEFAULT_SETTINGS: AppSettings = {
  reduceMotion: false,
  winter: 'auto',
  snow: true,
  snowLevel: 'soft',
  garland: true,
  hats: true,
  contentFontSize: 'normal',
  mathFontSize: 'normal',
};

export const SETTINGS_KEY = 'app-settings';
export const SETTINGS_EVENT = 'app-settings-change';

/** Content text scale per step. Applied as CSS `zoom` on <main> only. */
export const CONTENT_FONT_SCALE: Record<FontSize, number> = {
  normal: 1,
  large: 1.125,
  xl: 1.25,
};

/** Math (KaTeX) scale per step, layered on top of the content scale. */
export const MATH_FONT_SCALE: Record<FontSize, number> = {
  normal: 1,
  large: 1.2,
  xl: 1.4,
};

const FONT_SIZES: readonly FontSize[] = ['normal', 'large', 'xl'];

/** The stored value when it is one of the allowed ones, otherwise the default. */
function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

/** Parses the stored JSON, falling back to defaults for anything malformed. */
export function parseSettings(raw: string | null): AppSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_SETTINGS;
    const obj = parsed as Record<string, unknown>;
    return {
      reduceMotion: obj.reduceMotion === true,
      winter: oneOf(obj.winter, ['auto', 'on', 'off'], DEFAULT_SETTINGS.winter),
      snow: obj.snow !== false,
      snowLevel: oneOf(obj.snowLevel, ['light', 'soft', 'heavy'], DEFAULT_SETTINGS.snowLevel),
      garland: obj.garland !== false,
      hats: obj.hats !== false,
      contentFontSize: oneOf(obj.contentFontSize, FONT_SIZES, DEFAULT_SETTINGS.contentFontSize),
      mathFontSize: oneOf(obj.mathFontSize, FONT_SIZES, DEFAULT_SETTINGS.mathFontSize),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function isWinterActive({ winter }: AppSettings, now: Date = new Date()): boolean {
  return winter === 'on' || (winter === 'auto' && isWinterSeason(now));
}

/** Mirrors settings onto <html> so CSS can react without waiting for React. */
export function applySettingsToDocument(settings: AppSettings): void {
  const root = document.documentElement;
  root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  // CSS reads the decorations from here: html[data-winter~="hats"]
  const { snow, garland, hats } = settings;
  root.dataset.winter = isWinterActive(settings)
    ? Object.entries({ on: true, snow, garland, hats })
        .filter(([, shown]) => shown)
        .map(([name]) => name)
        .join(' ')
    : '';
  root.style.setProperty('--content-font-scale', String(CONTENT_FONT_SCALE[settings.contentFontSize]));
  root.style.setProperty('--math-font-scale', String(MATH_FONT_SCALE[settings.mathFontSize]));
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
