'use client';

import { HolidayLights } from '@/components/winter/holiday-lights';
import { Snowfall } from '@/components/winter/snowfall';
import { useWinterSeason } from '@/components/winter/use-winter-season';

/** Mounts the winter decorations only while the season is active. */
export function WinterDecor() {
  const active = useWinterSeason();
  if (!active) return null;

  return (
    <>
      <HolidayLights />
      <Snowfall />
    </>
  );
}
