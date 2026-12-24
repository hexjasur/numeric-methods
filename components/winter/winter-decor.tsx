'use client';

import dynamic from 'next/dynamic';
import { useAppSettings } from '@/components/settings/use-app-settings';
import { useSnowAllowed } from '@/components/winter/use-winter';

// Outside the season the code of the snowfall is not even downloaded
const Snow = dynamic(() => import('@/components/winter/snow').then((module) => module.Snow), {
  ssr: false,
});

export function WinterDecor() {
  const allowed = useSnowAllowed();
  const { snow, snowLevel } = useAppSettings();
  return allowed && snow ? <Snow level={snowLevel} /> : null;
}
