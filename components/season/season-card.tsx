'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/components/i18n-provider';
import { Epsi } from '@/components/mascot/epsi';
import { LAMPS, SeasonScene, SKY } from '@/components/season/season-scene';
import { useSeason } from '@/components/season/use-season';
import { Tex } from '@/components/ui/tex';
import { problemOfDay } from '@/lib/daily-problem';
import { today, type Season } from '@/lib/season';

const DAY = 86_400;

const everySecond = (callback: () => void) => {
  const timer = window.setInterval(callback, 1000);
  return () => window.clearInterval(timer);
};
/** Seconds since 1970 of the current moment; 0 on the server. */
const useSeconds = () =>
  useSyncExternalStore(everySecond, () => Math.floor(today().getTime() / 1000), () => 0);

/** Clock to the New Year. It is the only part that is drawn again every second. */
function Countdown({ year }: { year: number }) {
  const { t } = useI18n();
  const left = Math.max(0, Math.floor(new Date(year, 0, 1).getTime() / 1000) - useSeconds());
  const parts = [
    { value: Math.floor(left / DAY), label: t('season.days') },
    { value: Math.floor(left / 3600) % 24, label: t('season.hours') },
    { value: Math.floor(left / 60) % 60, label: t('season.minutes') },
    { value: left % 60, label: t('season.seconds') },
  ];
  return (
    <dl className="mt-3 flex gap-2" role="timer">
      {parts.map(({ value, label }) => (
        <div key={label} className="flex min-w-[58px] flex-col-reverse rounded-lg bg-white/15 px-2 py-1.5 text-center">
          <dt className="text-[12px] text-white/85">{label}</dt>
          <dd className="m-0 font-mono text-[22px] font-bold leading-tight tabular-nums">
            {String(value).padStart(2, '0')}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Headline of the card: a holiday when there is one, otherwise a line about the season. */
function useHeadline(season: Season, now: Date): { title: string; extra?: ReactNode; lamps?: number } {
  const { t } = useI18n();
  const [month, day, year] = [now.getMonth() + 1, now.getDate(), now.getFullYear()];
  if (month === 12) {
    return {
      title: t('season.new_year_until', { year: year + 1 }),
      extra: (
        <>
          <Countdown year={year + 1} />
          <p className="mt-2.5 max-w-[320px] text-[13.5px] leading-snug text-white/90">
            {t('season.lamps', { lit: day, total: LAMPS })}
          </p>
        </>
      ),
      lamps: day,
    };
  }
  if (month === 1 && day <= 14) return { title: t('season.new_year', { year }), lamps: LAMPS };
  if (month === 3 && day < 21) return { title: t('season.navruz_soon', { days: 21 - day }) };
  if (month === 3 && day <= 25) return { title: t('season.navruz') };
  if (month === 9 && day <= 10) return { title: t('season.school') };
  return { title: t(`season.${season}_card`) };
}

/** Landscape of the season with Epsi and the problem of the day. */
export function SeasonCard() {
  const season = useSeason();
  // The card needs the date of the visitor, so the static page only keeps its place
  if (!season) return <div className="mb-[18px] h-[430px] rounded-xl border border-line bg-panel sm:h-[330px]" />;
  return <Card season={season} />;
}

function Card({ season }: { season: Season }) {
  const { t } = useI18n();
  const now = today();
  const { title, extra, lamps } = useHeadline(season, now);
  const { method, tex, href } = problemOfDay(now);
  return (
    <section
      className={`relative mb-[18px] flex min-h-[430px] flex-col overflow-hidden rounded-xl border border-line shadow-[var(--shadow)] sm:min-h-[330px] ${SKY[season]}`}
    >
      <SeasonScene season={season} lamps={lamps} className="absolute inset-x-0 bottom-0 h-[150px] w-full sm:h-full" />
      <Epsi mood="happy" className="absolute bottom-0.5 left-4 w-[86px] sm:left-auto sm:right-4 sm:w-28" />
      <div className="relative w-full max-w-[440px] p-4 max-sm:pb-[150px] sm:p-7">
        <span className="font-mono text-[12px] font-semibold uppercase tracking-[.14em] opacity-80">
          {t(`season.${season}`)}
        </span>
        <h2 className="mt-1 text-[22px] font-bold leading-tight tracking-[-.02em] sm:text-[27px]">{title}</h2>
        {extra}
        <div className="mt-4 rounded-xl border border-line bg-panel/95 p-4 text-ink shadow-lg">
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <b className="font-semibold text-brand">{t('season.problem')}</b>
            <span className="truncate text-muted">{t(`nav.${method.key}`)}</span>
          </div>
          <div className="my-3 overflow-x-auto whitespace-nowrap text-[16.5px]">
            <Tex tex={tex} />
          </div>
          <Link
            href={href}
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-[14px] font-semibold text-panel transition-colors hover:bg-brand hover:text-brand-ink"
          >
            {t('season.solve')} <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
