import type { PlatformKind } from '@/lib/platform/detect';

/** Everything that differs between the website and the native shells goes through this interface. */
export interface PlatformAdapter {
  readonly kind: PlatformKind;
  /** Opens an external https link in the system browser or the default handler. */
  openExternal(url: string): Promise<void>;
}
