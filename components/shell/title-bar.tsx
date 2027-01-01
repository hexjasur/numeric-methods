'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { Copy, Minus, Square, X } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import logo from '@/public/logo.webp';

// Set before the first paint by the boot script in app/layout.tsx. It never changes afterwards.
const subscribe = () => () => {};
const hasTitleBar = () => document.documentElement.dataset.titlebar === 'true';

const BUTTON = 'grid h-full w-[46px] place-items-center text-muted transition-colors';

async function appWindow() {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow();
}

/** Replaces the native title bar in the Windows desktop app. Renders nothing elsewhere. */
export function TitleBar() {
  const enabled = useSyncExternalStore(subscribe, hasTitleBar, () => false);
  const [maximized, setMaximized] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let frame = 0;
    let unlisten: (() => void) | undefined;

    void appWindow().then(async (win) => {
      const sync = async () => {
        const value = await win.isMaximized();
        if (!disposed) setMaximized(value);
      };
      // Resizing fires many events: ask at most once per frame
      const stop = await win.onResized(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => void sync());
      });
      if (disposed) return stop();
      unlisten = stop;
      await sync();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      unlisten?.();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      data-tauri-drag-region
      className="no-print select-none fixed inset-x-0 top-0 z-[100001] flex h-[var(--titlebar-h)] items-center justify-between border-b border-line bg-panel"
    >
      {/* Clicks pass through to the drag region */}
      <div className="pointer-events-none flex items-center gap-2 pl-3">
        <Image src={logo} width={18} height={18} alt="" />
        <span className="font-mono text-[11.5px] font-semibold tracking-[.08em] text-muted">Numeric Methods</span>
      </div>

      <div className="flex h-full">
        <button
          type="button"
          className={`${BUTTON} hover:bg-bg-2 hover:text-ink`}
          onClick={() => void appWindow().then((win) => win.minimize())}
          aria-label={t('titlebar.minimize')}
          title={t('titlebar.minimize')}
        >
          <Minus size={16} aria-hidden />
        </button>
        <button
          type="button"
          className={`${BUTTON} hover:bg-bg-2 hover:text-ink`}
          onClick={() => void appWindow().then((win) => win.toggleMaximize())}
          aria-label={t(maximized ? 'titlebar.restore' : 'titlebar.maximize')}
          title={t(maximized ? 'titlebar.restore' : 'titlebar.maximize')}
        >
          {maximized ? <Copy size={13} className="-scale-x-100" aria-hidden /> : <Square size={13} aria-hidden />}
        </button>
        <button
          type="button"
          className={`${BUTTON} hover:bg-[#c42b1c] hover:text-white`}
          onClick={() => void appWindow().then((win) => win.close())}
          aria-label={t('titlebar.close')}
          title={t('titlebar.close')}
        >
          <X size={17} aria-hidden />
        </button>
      </div>
    </div>
  );
}
