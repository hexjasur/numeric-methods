'use client';

import { useEffect, useRef } from 'react';

/**
 * Brings the attached element into view when `result` changes to a new value, but only
 * when its start is outside the screen. On desktop the user keeps their place; on phones
 * the result is no longer lost below the form.
 */
export function useScrollToResult<T>(result: T | null) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!result || !element) return;
    const { top } = element.getBoundingClientRect();
    if (top >= 0 && top <= window.innerHeight * 0.5) return;
    const calm =
      document.documentElement.dataset.reduceMotion === 'true' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }, [result]);

  return ref;
}
