export type PlatformKind = 'web' | 'desktop' | 'android';

/** True inside the Tauri desktop or Android shell. Always false during static prerender. */
export function isNativeShell(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function isAndroidUserAgent(): boolean {
  return typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
}

export function isWindowsUserAgent(): boolean {
  return typeof navigator !== 'undefined' && /windows/i.test(navigator.userAgent);
}

export function detectPlatform(): PlatformKind {
  if (!isNativeShell()) return 'web';
  return isAndroidUserAgent() ? 'android' : 'desktop';
}
