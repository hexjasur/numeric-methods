'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, X } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';

const STORAGE_KEY = 'sonli-welcome-dismissed';
const CHANGE_EVENT = 'sonli-welcome-change';

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDismissed(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Storage can be unavailable (private mode); the card simply reappears next visit.
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function WelcomeCard() {
  const { t } = useI18n();
  // Hidden on the server and during hydration, then shown on the client if not dismissed.
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => true);

  if (dismissed) return null;

  const close = () => {
    writeDismissed();
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return (
    <section className="relative mb-[18px] grid items-center gap-5 overflow-hidden rounded-xl border border-line bg-panel p-4 shadow-[var(--shadow)] sm:grid-cols-[1fr_220px] sm:p-5">
      <div className="min-w-0">
        <span className="block font-mono text-[11px] font-semibold uppercase tracking-[.12em] text-muted">
          {t('welcome.eyebrow')}
        </span>
        <h2 className="mt-1.5 text-xl font-bold leading-tight tracking-[-.02em] text-ink sm:text-2xl">
          {t('welcome.title')}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t('welcome.desc')}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link
            href="/methods/bisection"
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-brand-ink transition-colors hover:opacity-90"
          >
            {t('welcome.start')}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <Image
        src="/illustrations/about-banner.svg"
        alt=""
        aria-hidden
        width={960}
        height={240}
        className="hidden h-auto w-full rounded-lg sm:block"
      />

      <button
        type="button"
        onClick={close}
        aria-label={t('welcome.dismiss')}
        title={t('welcome.dismiss')}
        className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-bg-2 hover:text-ink cursor-pointer"
      >
        <X size={16} />
      </button>
    </section>
  );
}
