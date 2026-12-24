'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Chart, sampleCurve, type Series } from '@/components/ui/chart';
import type { ExactSolution } from '@/lib/exact-ode';
import type { OdeProblem } from '@/lib/ode';

/** Numerical solutions y(x) over the exact one, when it exists. */
export function OdeChart({
  problem,
  exact,
  series,
}: {
  problem: OdeProblem;
  exact: ExactSolution;
  series: Series[];
}) {
  const { t } = useI18n();
  const all = useMemo(
    (): Series[] =>
      exact.found
        ? [
            { label: t('nb.exact'), color: 3, dashed: true, points: sampleCurve(exact.fn, problem.x0, problem.xEnd, 120) },
            ...series,
          ]
        : series,
    [exact, problem, series, t],
  );
  return (
    <>
      <Chart series={all} label={t('nb.chart_ode')} />
      {!exact.found && <p className="mt-3 text-[14px] leading-relaxed text-muted">{t(exact.reasonKey)}</p>}
    </>
  );
}
