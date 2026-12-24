'use client';

import { useSyncExternalStore } from 'react';
import { getSettingsSnapshot, isWinterActive, subscribeSettings } from '@/lib/settings';

const subscribeMotion = (callback: () => void) => {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
};

/** True while the New Year look is on. False on the server and during hydration. */
export function useWinter(): boolean {
  return useSyncExternalStore(
    subscribeSettings,
    () => isWinterActive(getSettingsSnapshot()),
    () => false,
  );
}

/** Whether snow may move at all: neither the device nor the settings ask for less motion. */
export function useSnowAllowed(): boolean {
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
  return useWinter() && !deviceReduced && !appReduced;
}
