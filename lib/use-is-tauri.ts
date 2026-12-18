'use client';

import { useSyncExternalStore } from 'react';

// True inside the Tauri desktop/Android shell. Store-free: the value never changes at runtime.
const subscribe = () => () => {};

export function useIsTauri(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => '__TAURI_INTERNALS__' in window,
    () => false,
  );
}
