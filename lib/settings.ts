import { PREVIEW_KEY, SEASON_BY_MONTH, SEASON_PREVIEW, seasonOf, today } from '@/lib/season';

/** How many flakes, petals or leaves are in the air. */
export type ParticleAmount = 'light' | 'soft' | 'heavy';

/** Parts of the seasonal look that can be switched off one by one. */
export const DECOR_PARTS = ['hat', 'ribbon', 'particles'] as const;
export type DecorPart = (typeof DECOR_PARTS)[number];

/** Three steps are enough to feel a difference without needing a free-form slider. */
export type FontSize = 'normal' | 'large' | 'xl';

export interface AppSettings {
  /** Turns off every animation and the splash screen. */
  reduceMotion: boolean;
  /** Seasonal look as a whole. Which season it is comes only from the date. */
  decor: boolean;
  hat: boolean;
  ribbon: boolean;
  particles: boolean;
  amount: ParticleAmount;
  /** Scales the body text inside the page content only (not the sidebar/navbar). */
  contentFontSize: FontSize;
  /** Scales KaTeX-rendered math on top of the content scale. */
  mathFontSize: FontSize;
}

export const DEFAULT_SETTINGS: AppSettings = {
  reduceMotion: false,
  decor: true,
  hat: true,
  ribbon: true,
  particles: true,
  amount: 'soft',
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

/**
 * Text of a script that puts the season on <html> before the first paint, so the splash
 * screen is already dressed. Does the same as `parseSettings` and `applySettingsToDocument`.
 */
export const SEASON_BOOT_SCRIPT = `
  const day = ${SEASON_PREVIEW ? `sessionStorage.getItem("${PREVIEW_KEY}")` : 'null'};
  const month = day ? Number(day.slice(5, 7)) - 1 : new Date().getMonth();
  const old = { hat: "hats", ribbon: "garland", particles: "snow" };
  const decor = (settings.decor ?? settings.winter !== "off") !== false;
  document.documentElement.dataset.season = ${JSON.stringify(SEASON_BY_MONTH)}[month];
  document.documentElement.dataset.decor = decor
    ? ${JSON.stringify(DECOR_PARTS)}.filter((part) => (settings[part] ?? settings[old[part]]) !== false).join(" ")
    : "";`;

/** Parses the stored JSON, falling back to defaults for anything malformed. */
export function parseSettings(raw: string | null): AppSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_SETTINGS;
    const obj = parsed as Record<string, unknown>;
    return {
      reduceMotion: obj.reduceMotion === true,
      // Until v3.13 only winter had settings; what was switched off there stays off
      decor: (obj.decor ?? obj.winter !== 'off') !== false,
      hat: (obj.hat ?? obj.hats) !== false,
      ribbon: (obj.ribbon ?? obj.garland) !== false,
      particles: (obj.particles ?? obj.snow) !== false,
      amount: oneOf(obj.amount ?? obj.snowLevel, ['light', 'soft', 'heavy'], DEFAULT_SETTINGS.amount),
      contentFontSize: oneOf(obj.contentFontSize, FONT_SIZES, DEFAULT_SETTINGS.contentFontSize),
      mathFontSize: oneOf(obj.mathFontSize, FONT_SIZES, DEFAULT_SETTINGS.mathFontSize),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Mirrors settings onto <html> so CSS can react without waiting for React. */
export function applySettingsToDocument(settings: AppSettings): void {
  const root = document.documentElement;
  root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  // CSS reads the look from here: html[data-season="winter"][data-decor~="hat"]
  root.dataset.season = seasonOf(today());
  root.dataset.decor = settings.decor ? DECOR_PARTS.filter((part) => settings[part]).join(' ') : '';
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
