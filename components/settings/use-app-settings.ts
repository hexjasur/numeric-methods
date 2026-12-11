'use client';

import { useSyncExternalStore } from 'react';
import {
  DEFAULT_SETTINGS,
  getSettingsSnapshot,
  subscribeSettings,
  type AppSettings,
} from '@/lib/settings';

/** Current user settings. Server and first client render use the defaults. */
export function useAppSettings(): AppSettings {
  return useSyncExternalStore(subscribeSettings, getSettingsSnapshot, () => DEFAULT_SETTINGS);
}
