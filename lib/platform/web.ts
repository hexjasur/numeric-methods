import type { PlatformAdapter } from '@/lib/platform/adapter';

export const webAdapter: PlatformAdapter = {
  kind: 'web',
  async openExternal(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer');
  },
};
