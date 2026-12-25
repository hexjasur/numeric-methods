'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { useMotionAllowed, useSeason } from '@/components/season/use-season';
import { useAppSettings } from '@/components/settings/use-app-settings';
import type { Season } from '@/lib/season';
import { writeSettings } from '@/lib/settings';

const GLOBE: Record<Season, { sky: string; inside: ReactNode; dots: string }> = {
  winter: {
    sky: '#2c5d8a',
    dots: '#fff',
    inside: (
      <>
        <path d="M14 6l4 6h-2l3 5H9l3-5h-2Z" fill="#4fae7b" />
        <path d="M5.6 16.5a9.5 9.5 0 0 0 16.8 0Q14 13.5 5.6 16.5Z" fill="#fff" />
      </>
    ),
  },
  spring: {
    sky: '#c5ecf5',
    dots: '#ff8fb0',
    inside: (
      <>
        <path d="M14 18V11M14 16c-2 0-3.500-1.500-3.500-3M14 16c2 0 3.500-1.500 3.500-3" stroke="#3f8f4d" strokeWidth="1.300" fill="none" />
        <path d="M11 5.500C11 9.500 12.500 11 14 11S17 9.500 17 5.500L15.500 7.200 14 4.800 12.500 7.200Z" fill="#e8363c" />
        <path d="M5.600 16.500a9.500 9.500 0 0 0 16.800 0Q14 14 5.600 16.500Z" fill="#6dbb67" />
      </>
    ),
  },
  summer: {
    sky: '#9fdcf7',
    dots: '#fff',
    inside: (
      <>
        <circle cx="14" cy="10.500" r="3.800" fill="#ffc22e" />
        <path d="M14 4.800V3.400M9.800 6.300 8.800 5.300M18.200 6.300 19.200 5.300M8.300 10.500H6.900M19.700 10.500H21.100" stroke="#ffc22e" strokeWidth="1.300" strokeLinecap="round" />
        <path d="M5.600 16.500a9.500 9.500 0 0 0 16.800 0Q14 14 5.600 16.500Z" fill="#e2b840" />
      </>
    ),
  },
  autumn: {
    sky: '#ffe3bd',
    dots: '#e8740c',
    inside: (
      <>
        <path d="M14 4 15.300 6.700 17.200 5.500 16.900 8.200 19.400 7.700 18.300 9.700 19.400 10.700 16.500 12.200 14.400 12.300V17H13.600V12.300L11.500 12.200 8.600 10.700 9.700 9.700 8.600 7.700 11.100 8.200 10.800 5.500 12.700 6.700Z" fill="#e0601c" />
        <path d="M5.600 16.500a9.500 9.500 0 0 0 16.800 0Q14 14 5.600 16.500Z" fill="#c9822c" />
      </>
    ),
  },
};

/** Glass globe in the header: stops and starts what flies over the page. */
export function SeasonButton() {
  const { t } = useI18n();
  const { decor, particles } = useAppSettings();
  const season = useSeason();
  const moving = useMotionAllowed();
  if (!season || !moving || !decor) return null;
  const { sky, inside, dots } = GLOBE[season];
  const label = t(particles ? 'season.stop' : 'season.start');
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => writeSettings({ particles: !particles })}
      className="group inline-grid size-9 place-items-center rounded-lg border border-line bg-panel transition-colors hover:border-brand hover:bg-brand-soft sm:size-10"
    >
      <svg viewBox="0 0 28 28" className="size-6" aria-hidden>
        <g className={particles ? undefined : 'opacity-40 grayscale'}>
          <circle cx="14" cy="12" r="9.5" fill={sky} stroke="var(--muted)" strokeWidth="1.2" />
          {inside}
          <path d="M7 21.5h14l1.5 4h-17Z" fill="var(--brand)" />
        </g>
        {particles ? (
          <g fill={dots} className="season-globe-dots">
            <circle cx="9" cy="8" r=".9" />
            <circle cx="19" cy="7" r=".9" />
            <circle cx="20.5" cy="12" r=".8" />
            <circle cx="7.5" cy="13" r=".8" />
          </g>
        ) : (
          <path d="M5 24 23 4" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}
