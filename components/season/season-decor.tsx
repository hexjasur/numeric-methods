'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { SeasonPreview } from '@/components/season/season-preview';
import { useDecor, useMotionAllowed, useSeason } from '@/components/season/use-season';
import { useAppSettings } from '@/components/settings/use-app-settings';
import { SEASON_PREVIEW, seasonOf, today } from '@/lib/season';
import { writeSettings } from '@/lib/settings';

// Not downloaded at all when it is switched off
const Particles = dynamic(
  () => import('@/components/season/particles').then((module) => module.Particles),
  { ssr: false },
);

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
      {SEASON_PREVIEW && <SeasonPreview />}
    </>
  );
}
