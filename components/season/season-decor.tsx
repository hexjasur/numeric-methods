'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useDecor, useMotionAllowed, useSeason } from '@/components/season/use-season';
import { useAppSettings } from '@/components/settings/use-app-settings';
import { seasonOf, today } from '@/lib/season';
import { writeSettings } from '@/lib/settings';

// Not downloaded at all when it is switched off
const Particles = dynamic(
  () => import('@/components/season/particles').then((module) => module.Particles),
  { ssr: false },
);

// The condition is written out here, so that production builds leave the file out completely
const SeasonPreview =
  process.env.NEXT_PUBLIC_SEASON_PREVIEW === '1'
    ? dynamic(() => import('@/components/season/season-preview').then((module) => module.SeasonPreview), { ssr: false })
    : null;

/** What flies over the page, and the change of the season while the app stays open. */
export function SeasonDecor() {
  const season = useSeason();
  const moving = useMotionAllowed();
  const particles = useDecor('particles');
  const { amount } = useAppSettings();

  useEffect(() => {
    // The desktop app may stay open for weeks: coming back to it checks the date again
    const refresh = () => {
      if (document.hidden || document.documentElement.dataset.season === seasonOf(today())) return;
      writeSettings({});
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  return (
    <>
      {season && moving && particles && <Particles key={season} season={season} amount={amount} />}
      {SeasonPreview && <SeasonPreview />}
    </>
  );
}
