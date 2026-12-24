'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { OdeChart } from '@/components/method/ode-chart';
import { OdePage, type OdeAnswer } from '@/components/method/ode-page';
import { Solution, type Column } from '@/components/method/results';
import type { Series } from '@/components/ui/chart';
import { formatTrimmed } from '@/lib/format';
import { rungeKuttaNotebook } from '@/lib/notebook/ode';
import { solveRungeKutta, type OdeInput, type RungeKuttaRow } from '@/lib/ode';

const INITIAL: OdeInput = { expression: 'x^2 + y', x0: '0', xEnd: '1', y0: '1', h: '0.1' };

export function RungeKuttaMethod() {
  return (
    <OdePage
      id="runge-kutta"
      initial={INITIAL}
      solve={solveRungeKutta}
      map={[
        String.raw`k_0,\;k_1,\;k_2,\;k_3`,
        String.raw`\Delta y=\tfrac16(k_0+2k_1+2k_2+k_3)`,
        String.raw`y_{i+1}=y_i+\Delta y_i`,
      ]}
    >
      {(input, answer) => <Result input={input} answer={answer} />}
    </OdePage>
  );
}

function Result({ input, answer }: { input: OdeInput; answer: OdeAnswer<RungeKuttaRow> }) {
  const { t } = useI18n();
  const { problem, exact, rows } = answer;
  const steps = useMemo(() => rungeKuttaNotebook(problem, rows, exact, t), [problem, rows, exact, t]);
  const series = useMemo(
    (): Series[] => [{ label: 'RK4', color: 1, dots: true, points: rows.map((row) => [row.x, row.y]) }],
    [rows],
  );
  const y = rows[rows.length - 1].y;
  const value = exact.found ? exact.fn(problem.xEnd) : null;
  const k = (index: 0 | 1 | 2 | 3): Column<RungeKuttaRow> => ({
    head: `k${index}`,
    tex: `k_${index}`,
    cell: (row) => row.step?.stages[index].k ?? null,
  });
  return (
    <Solution
      answer={{ label: t('nb.solution'), value: `y(${formatTrimmed(problem.xEnd)}) ≈ ${formatTrimmed(y, 8)}` }}
      stats={[
        ...(value === null
          ? []
          : [
              { label: t('nb.exact'), value: formatTrimmed(value, 8) },
              { label: t('nb.error'), value: Math.abs(value - y).toExponential(2) },
            ]),
        { label: t('nb.steps'), value: rows.length - 1 },
      ]}
      summary={`${t('nav.rungeKutta')}: y' = ${input.expression}, y(${input.x0}) = ${input.y0}, h = ${input.h} → y(${input.xEnd}) ≈ ${formatTrimmed(y, 8)}`}
      fileName="runge-kutta"
      steps={steps}
      chartTitle={t('nb.chart_ode')}
      chart={<OdeChart problem={problem} exact={exact} series={series} />}
      table={{
        title: t('nb.table_nodes'),
        columns: [
          { head: 'i', cell: (row) => rows.indexOf(row) },
          { head: 'xᵢ', tex: 'x_i', cell: (row) => row.x },
          { head: 'yᵢ', tex: 'y_i', cell: (row) => row.y, digits: 8, strong: true },
          k(0),
          k(1),
          k(2),
          k(3),
          { head: 'Δyᵢ', tex: String.raw`\Delta y_i`, cell: (row) => row.step?.delta ?? null },
          ...(exact.found
            ? [{ head: t('nb.exact'), cell: (row: RungeKuttaRow) => exact.fn(row.x), digits: 8 }]
            : []),
        ],
        rows,
      }}
    />
  );
}
