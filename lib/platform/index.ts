import { isNativeShell } from '@/lib/platform/detect';
import { webAdapter } from '@/lib/platform/web';

export type { PlatformAdapter } from '@/lib/platform/adapter';
export type { PlatformKind } from '@/lib/platform/detect';
export {
  detectPlatform,
  isAndroidUserAgent,
  isNativeShell,
  isWindowsUserAgent,
} from '@/lib/platform/detect';

/**
 * Opens an external link on whichever platform the app is running on.
 * The web branch calls window.open synchronously, so browsers still treat it as a user click.
 */
export function openExternal(url: string): Promise<void> {
  if (!isNativeShell()) {
    return webAdapter.openExternal(url);
  }
  return import('@/lib/platform/tauri').then(({ tauriAdapter }) => tauriAdapter.openExternal(url));
}
