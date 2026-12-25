'use client';

import { ArrowUpRight, BookOpenText } from 'lucide-react';
import Link from 'next/link';
import {
  PsHero,
  PsStrip,
  PsPanel,
} from '@/components/ui/print-stream';
import { useI18n } from '@/components/i18n-provider';
import { WelcomeCard } from '@/components/dashboard/welcome-card';
import { RecentExamples } from '@/components/dashboard/recent-examples';
import { SeasonCard } from '@/components/season/season-card';
import { MethodsHub } from '@/components/dashboard/methods-hub';

export function DashboardView() {
  const { t } = useI18n();

  return (
    <div className="relative max-w-290 mx-auto px-4 pb-12">
      <PsStrip eyebrow="DSH-000" id="MAIN" name={t('dashboard.strip')} />

      <WelcomeCard />

      <PsHero
        eyebrow={t('dashboard.hero_eyebrow')}
        title={
          <>
            {t('dashboard.hero_title_1')}{' '}
            <em className="not-italic text-cyan relative after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-[.06em] after:h-[.07em] after:bg-brand">
              {t('dashboard.hero_title_em')}
            </em>
            <br />
            {t('dashboard.hero_title_2')}
          </>
        }
        titleHighlight=""
        lead={t('dashboard.hero_lead')}
      />

      <SeasonCard />
      <RecentExamples />
      <MethodsHub />

      <PsPanel>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-7">
          <div>
            <span className="block font-mono text-xs font-semibold tracking-[.14em] uppercase text-muted leading-[1.2]">
              {t('dashboard.next_step')}
            </span>
            <h2 className="mt-2 text-[22px] font-[650] tracking-[-.035em]">
              {t('dashboard.next_title')}
            </h2>
            <p className="mt-2 max-w-[600px] text-[14px] leading-[1.6] text-muted">
              {t('dashboard.next_desc')}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/learn"
              className="flex min-h-12 items-center gap-2 rounded-lg border border-line bg-panel px-4 font-sans text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              <BookOpenText aria-hidden="true" size={17} />
              {t('dashboard.learn_cta')}
            </Link>
            <Link
              href="/methods/bisection"
              className="flex min-h-12 items-center gap-3 rounded-lg border border-ink bg-ink px-5 font-sans text-[15px] font-[650] tracking-[-.01em] text-brand-ink transition-all hover:-translate-y-0.5 hover:border-brand hover:bg-brand hover:text-white hover:shadow-[0_10px_22px_-10px_var(--brand)] active:translate-y-0"
            >
              {t('dashboard.start_lab')} <ArrowUpRight aria-hidden="true" size={18} />
            </Link>
          </div>
        </div>
      </PsPanel>
    </div>
  );
}
