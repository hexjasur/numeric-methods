'use client';

import { useSyncExternalStore } from 'react';
import { getSettingsSnapshot, subscribeSettings, type DecorPart } from '@/lib/settings';
import { seasonOf, today, type Season } from '@/lib/season';

const subscribeMotion = (callback: () => void) => {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
};

/** Season of today. `null` on the server and during hydration. */
export function useSeason(): Season | null {
  return useSyncExternalStore(subscribeSettings, () => seasonOf(today()), () => null);
}

/** Whether one part of the seasonal look is on. False during hydration. */
export function useDecor(part: DecorPart): boolean {
  return useSyncExternalStore(
    subscribeSettings,
    () => {
      const settings = getSettingsSnapshot();
      return settings.decor && settings[part];
    },
    () => false,
  );
}

/** Whether decorations may move at all: neither the device nor the settings ask for less. */
export function useMotionAllowed(): boolean {
  const deviceReduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => true,
  );
  const appReduced = useSyncExternalStore(
    subscribeSettings,
    () => getSettingsSnapshot().reduceMotion,
    () => true,
  );
  return !deviceReduced && !appReduced;
}
