'use client';

import { useSyncExternalStore } from 'react';
import { getSettingsSnapshot, isWinterActive, subscribeSettings } from '@/lib/settings';

const getServerSnapshot = () => false;

/**
 * True while winter decorations should show. Follows the season unless the
 * user overrides it in settings, and is always off when animations are reduced.
 * Server and first client render return false, so static HTML never disagrees
 * with hydration.
 */
export function useWinterSeason(): boolean {
  return useSyncExternalStore(
    subscribeSettings,
    () => isWinterActive(getSettingsSnapshot()),
    getServerSnapshot,
  );
}
