'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Chart, type Series } from '@/components/ui/chart';

/** How fast the error of an iteration falls. A straight line means a steady rate. */
export function ConvergenceChart({ errors, label }: { errors: number[]; label: string }) {
  const { t } = useI18n();
  const series = useMemo(
    (): Series[] => [
      {
        label: `lg ${label}`,
        color: 1,
        dots: true,
        points: errors.map((error, k) => [k + 1, error > 0 ? Math.log10(error) : Number.NaN]),
      },
    ],
    [errors, label],
  );
  return <Chart series={series} label={t('nb.chart_convergence')} />;
}
