'use client';

import Link from 'next/link';
import { ArrowLeft, HelpCircle, Home } from 'lucide-react';
import { MethodCard } from '@/components/dashboard/methods-hub';
import { Epsi } from '@/components/mascot/epsi';
import { AppShell } from '@/components/app-shell';
import { PsPanel, PsStrip } from '@/components/ui/print-stream';
import { useI18n } from '@/components/i18n-provider';
import { methodById } from '@/lib/methods';

const SUGGESTED = ['bisection', 'newton', 'euler', 'runge-kutta', 'simpson', 'sweep'] as const;

export function NotFoundView() {
  const { t } = useI18n();

  return (
    <AppShell>
      <div className="relative max-w-290 mx-auto px-4 pb-16">
        <PsStrip
          eyebrow={t('not_found.eyebrow')}
          id="ERR-404"
          name={t('not_found.code_val')}
        />

        {/* 404 Hero Banner */}
        <section className="my-10 relative overflow-hidden rounded-xl border border-line bg-panel p-8 sm:p-12 shadow-[var(--shadow)]">
          <div className="absolute right-0 top-0 -mr-16 -mt-16 h-72 w-72 rounded-full bg-brand/5 blur-3xl pointer-events-none" />
          <div className="absolute left-1/2 bottom-0 -ml-20 -mb-20 h-64 w-64 rounded-full bg-cyan/5 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between gap-8">
          <div className="min-w-0 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-md border border-brand/20 bg-brand-soft px-3 py-1 font-mono text-xs font-bold text-brand mb-4">
              <HelpCircle size={14} />
              <span>{t('not_found.code_label')}: 404_PAGE_MISSING</span>
            </div>

            <div className="flex items-baseline gap-4">
              <h1 className="text-6xl sm:text-8xl font-black font-mono tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-brand via-cyan to-ink">
                {t('not_found.title_main')}
              </h1>
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                {t('not_found.title_sub')}
              </span>
            </div>

            <p className="mt-4 text-base sm:text-lg text-muted leading-relaxed">
              {t('not_found.desc')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 rounded-lg bg-brand px-5 py-3 font-sans text-sm font-bold text-brand-ink transition-colors hover:bg-brand/90 hover:shadow-[0_8px_20px_-6px_var(--brand)] active:translate-y-0.5"
              >
                <Home size={16} />
                <span>{t('not_found.back_home')}</span>
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-bg-2 px-4 py-3 font-sans text-sm font-semibold text-ink transition-colors hover:border-brand/60 hover:text-brand"
              >
                <ArrowLeft size={16} />
                <span>{t('nav.about')}</span>
              </Link>
            </div>
          </div>
          <Epsi mood="sad" className="hidden w-56 shrink-0 lg:block" />
          </div>
        </section>

        {/* Suggested Methods Panel */}
        <PsPanel>
          <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                02 / NAVIGATION RECOVERY
              </span>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-ink">
                {t('not_found.popular_title')}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SUGGESTED.map((id) => (
              <MethodCard key={id} method={methodById(id)} />
            ))}
          </div>
        </PsPanel>
      </div>
    </AppShell>
  );
}
