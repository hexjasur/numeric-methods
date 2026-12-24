'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { useI18n } from '@/components/i18n-provider';

export type Theme = 'light' | 'dark';
export type ThemePreference = 'system' | Theme;

const themeEvent = 'numeric-theme-change';
const themeKey = 'numeric-theme';

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const preference = getThemePreference();
  return preference === 'system' ? systemTheme() : preference;
}

/** The saved choice, or `system` when the user has not picked one. */
export function getThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const stored = window.localStorage.getItem(themeKey);
    return stored === 'dark' || stored === 'light' ? stored : 'system';
  } catch {
    return 'system'; // Storage can be blocked
  }
}

export function subscribeTheme(callback: () => void): () => void {
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  // Without a saved choice the page follows the device while it is open
  const onSystemChange = () => {
    if (getThemePreference() !== 'system') return;
    document.documentElement.dataset.theme = systemTheme();
    callback();
  };
  window.addEventListener(themeEvent, callback);
  system.addEventListener('change', onSystemChange);
  return () => {
    window.removeEventListener(themeEvent, callback);
    system.removeEventListener('change', onSystemChange);
  };
}

/** Applies and saves the theme; `system` clears the saved choice. */
export function setThemePreference(preference: ThemePreference): void {
  document.documentElement.dataset.theme = preference === 'system' ? systemTheme() : preference;
  try {
    if (preference === 'system') window.localStorage.removeItem(themeKey);
    else window.localStorage.setItem(themeKey, preference);
  } catch {
    // The theme still applies to this page view
  }
  window.dispatchEvent(new Event(themeEvent));
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light');
  const isDark = theme === 'dark';
  const { t } = useI18n();

  function toggleTheme(event: React.MouseEvent<HTMLButtonElement>) {
    const next: Theme = isDark ? 'light' : 'dark';
    const reduceMotion =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.reduceMotion === 'true';

    // Instant switch: no View Transitions support or the user prefers reduced motion
    if (!document.startViewTransition || reduceMotion) {
      setThemePreference(next);
      return;
    }

    const x = event.clientX;
    const y = event.clientY;
    const endRadius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y)
    );

    const transition = document.startViewTransition(() => setThemePreference(next));

    // The new view always expands from the click point, in both directions.
    // Animating the old snapshot (dark -> light) was invisible because the new
    // view is layered on top of it.
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 400,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
  }

  return (
    <button 
      className="inline-flex h-9 sm:h-10 items-center gap-1.5 sm:gap-2 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2.5 sm:px-3 font-mono text-xs font-semibold tracking-wide text-[var(--muted)] transition hover:border-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] focus-visible:outline-2 focus-visible:outline-[var(--cyan)]" 
      onClick={toggleTheme} 
      aria-label={t(isDark ? 'a11y.to_light' : 'a11y.to_dark')}
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
      <span className="max-[620px]:hidden">{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
