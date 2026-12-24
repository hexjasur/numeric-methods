'use client';

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import uz from '@/lib/i18n/locales/uz.json';

export type Locale = 'uz' | 'ru' | 'en';
type Dictionary = typeof uz;

// Uzbek is part of the page; the others are downloaded when they are chosen.
const dictionaries: Partial<Record<Locale, Dictionary>> = { uz };
const download: Record<Exclude<Locale, 'uz'>, () => Promise<{ default: Dictionary }>> = {
  ru: () => import('@/lib/i18n/locales/ru.json'),
  en: () => import('@/lib/i18n/locales/en.json'),
};
const localeEvent = 'app-locale-change';

// Uzbek by default. The browser language is not used, so the server render and the
// first client render agree and the page does not switch language after load.
function getStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'uz';
  try {
    const saved = window.localStorage.getItem('app-locale') as Locale | null;
    if (saved === 'uz' || saved === 'ru' || saved === 'en') return saved;
  } catch {
    // Storage can be blocked; fall back to the default
  }
  return 'uz';
}

function subscribeLocale(callback: () => void) {
  window.addEventListener(localeEvent, callback);
  void load(getStoredLocale());
  return () => window.removeEventListener(localeEvent, callback);
}

/** Language on the screen: the chosen one as soon as its texts have arrived. */
function getActiveLocale(): Locale {
  const locale = getStoredLocale();
  return dictionaries[locale] ? locale : 'uz';
}

async function load(locale: Locale): Promise<void> {
  if (locale === 'uz' || dictionaries[locale]) return;
  try {
    dictionaries[locale] = (await download[locale]()).default;
    window.dispatchEvent(new Event(localeEvent));
  } catch {
    // Offline: the page stays in Uzbek and tries again on the next visit
  }
}

function setLocale(locale: Locale): void {
  try {
    window.localStorage.setItem('app-locale', locale);
  } catch {
    // Storage can be blocked; the language then stays the default
  }
  window.dispatchEvent(new Event(localeEvent));
  void load(locale);
}

interface I18nContextType {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore<Locale>(subscribeLocale, getActiveLocale, () => 'uz');

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useMemo(() => {
    const dict = dictionaries[locale] ?? uz;
    return (key: string, params?: Record<string, string | number>) => {
      const keys = key.split('.');
      let val: unknown = dict;
      for (const k of keys) {
        if (val === undefined || val === null || typeof val !== 'object') break;
        val = (val as Record<string, unknown>)[k];
      }

      let res = typeof val === 'string' ? val : key;
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          res = res.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        });
      }
      return res;
    };
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
