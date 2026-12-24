'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { OdeChart } from '@/components/method/ode-chart';
import { OdePage, type OdeAnswer } from '@/components/method/ode-page';
import { Solution } from '@/components/method/results';
import { Segmented } from '@/components/ui/segmented';
import type { Series } from '@/components/ui/chart';
import { solveEuler, type EulerRow } from '@/lib/euler';
import { formatTrimmed } from '@/lib/format';
import { eulerNotebook } from '@/lib/notebook/ode';
import type { OdeInput } from '@/lib/ode';

export function EulerMethod() {
  return (
    <OdePage
      id="euler"
      solve={solveEuler}
      map={['x_{i+1}=x_i+h', 'y_{i+1}=y_i+h\\,f(x_i,y_i)', String.raw`y_{i+1}=y_i+\tfrac h2(k_1+k_2)`]}
    >
      {(input, answer) => <Result input={input} answer={answer} />}
    </OdePage>
  );
}

function Result({ input, answer }: { input: OdeInput; answer: OdeAnswer<EulerRow> }) {
  const { t } = useI18n();
  const { problem, exact, rows } = answer;
  const [variant, setVariant] = useState<'simple' | 'improved'>('simple');
  const steps = useMemo(
    () => eulerNotebook(problem, rows, exact, variant === 'improved', t),
    [problem, rows, exact, variant, t],
  );
  const series = useMemo(
    (): Series[] => [
      { label: t('nb.euler_simple'), color: 1, dots: true, points: rows.map((row) => [row.x, row.y]) },
      { label: t('nb.euler_improved'), color: 2, dots: true, points: rows.map((row) => [row.x, row.improved]) },
    ],
    [rows, t],
  );
  const last = rows[rows.length - 1];
  const value = exact.found ? exact.fn(problem.xEnd) : null;
  const improved = formatTrimmed(last.improved);
  return (
    <Solution
      answer={{ label: t('nb.euler_improved'), value: `y(${formatTrimmed(problem.xEnd)}) ≈ ${improved}` }}
      stats={[
        { label: t('nb.euler_simple'), value: formatTrimmed(last.y) },
        ...(value === null ? [] : [{ label: t('nb.exact'), value: formatTrimmed(value) }]),
        { label: t('nb.steps'), value: rows.length - 1 },
      ]}
      summary={`${t('nav.euler')}: y' = ${input.expression}, y(${input.x0}) = ${input.y0}, h = ${input.h} → y(${input.xEnd}) ≈ ${improved}`}
      fileName="euler"
      steps={steps}
      notebookControls={
        <Segmented
          label={t('nav.euler')}
          value={variant}
          onChange={setVariant}
          options={[
            { value: 'simple', label: t('nb.euler_simple') },
            { value: 'improved', label: t('nb.euler_improved') },
          ]}
        />
      }
      chartTitle={t('nb.chart_ode')}
      chart={<OdeChart problem={problem} exact={exact} series={series} />}
      table={{
        title: t('nb.table_nodes'),
        columns: [
          { head: 'i', cell: (row) => rows.indexOf(row) },
          { head: 'xᵢ', tex: 'x_i', cell: (row) => row.x },
          { head: t('nb.euler_simple'), cell: (row) => row.y },
          { head: t('nb.euler_improved'), cell: (row) => row.improved, strong: true },
          ...(exact.found
            ? [
                { head: t('nb.exact'), cell: (row: EulerRow) => exact.fn(row.x) },
                { head: t('nb.error'), cell: (row: EulerRow) => Math.abs(exact.fn(row.x) - row.improved) },
              ]
            : []),
        ],
        rows,
      }}
    />
  );
}
