import type { PlatformAdapter } from '@/lib/platform/adapter';
import { detectPlatform } from '@/lib/platform/detect';

/** Tauri desktop and Android. The opener plugin is loaded only when this adapter is used. */
export const tauriAdapter: PlatformAdapter = {
  kind: detectPlatform() === 'android' ? 'android' : 'desktop',
  async openExternal(url: string) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
  },
};
