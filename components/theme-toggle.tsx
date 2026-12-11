'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';
export type ThemePreference = 'system' | Theme;

const themeEvent = 'numeric-theme-change';
const themeKey = 'numeric-theme';

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(themeKey);
  if (stored === 'dark' || stored === 'light') return stored;
  return systemTheme();
}

/** The saved choice, or `system` when the user has not picked one. */
export function getThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  const stored = window.localStorage.getItem(themeKey);
  return stored === 'dark' || stored === 'light' ? stored : 'system';
}

export function subscribeTheme(callback: () => void): () => void {
  window.addEventListener(themeEvent, callback);
  return () => window.removeEventListener(themeEvent, callback);
}

function applyTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  window.localStorage.setItem(themeKey, next);
  window.dispatchEvent(new Event(themeEvent));
}

/** Sets the theme from the settings page; `system` clears the saved choice. */
export function setThemePreference(preference: ThemePreference): void {
  if (preference === 'system') {
    window.localStorage.removeItem(themeKey);
    document.documentElement.dataset.theme = systemTheme();
    window.dispatchEvent(new Event(themeEvent));
    return;
  }
  applyTheme(preference);
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light');
  const isDark = theme === 'dark';

  function toggleTheme(event: React.MouseEvent<HTMLButtonElement>) {
    const next: Theme = isDark ? 'light' : 'dark';
    const reduceMotion =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.reduceMotion === 'true';

    // Instant switch: no View Transitions support or the user prefers reduced motion
    if (!document.startViewTransition || reduceMotion) {
      applyTheme(next);
      return;
    }

    const x = event.clientX;
    const y = event.clientY;
    const endRadius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y)
    );

    const transition = document.startViewTransition(() => applyTheme(next));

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
      aria-label={`${isDark ? 'Light' : 'Dark'} modega o'tish`} 
      // title="Ko'rinishni almashtirish"
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
      <span className="max-[620px]:hidden">{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
