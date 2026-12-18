'use client';

import { useSyncExternalStore } from 'react';
import { isNativeShell } from '@/lib/platform/detect';

// The value never changes at runtime, so no subscription is needed.
const subscribe = () => () => {};

/** Server and static prerender render as web; the native shell flips this on the client. */
export function useIsNative(): boolean {
  return useSyncExternalStore(subscribe, isNativeShell, () => false);
}
