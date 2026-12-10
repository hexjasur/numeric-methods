'use client';

import { useSyncExternalStore } from 'react';
import { isWinterSeason } from '@/lib/winter-season';

const subscribe = () => () => {};
const getServerSnapshot = () => false;

/**
 * True while the winter season is active. Server and first client render
 * return false, so static HTML never disagrees with hydration.
 */
export function useWinterSeason(): boolean {
  return useSyncExternalStore(subscribe, isWinterSeason, getServerSnapshot);
}
