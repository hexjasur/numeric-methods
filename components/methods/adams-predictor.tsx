'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { OdeChart } from '@/components/method/ode-chart';
import { OdePage, type OdeAnswer } from '@/components/method/ode-page';
import { Solution } from '@/components/method/results';
import type { Series } from '@/components/ui/chart';
import { formatTrimmed } from '@/lib/format';
import { adamsNotebook } from '@/lib/notebook/ode';
import { solveAdams, type AdamsRow, type OdeInput } from '@/lib/ode';

export function AdamsPredictorMethod() {
  return (
    <OdePage
      id="adams-predictor"
      solve={solveAdams}
      map={[
        String.raw`y_1,\,y_2,\,y_3\;(\mathrm{RK4})`,
        String.raw`q_i=h f(x_i,y_i),\;\Delta q,\;\Delta^2 q,\;\Delta^3 q`,
        String.raw`y_{i+1}=y_i+q_i+\tfrac12\Delta q_{i-1}+\cdots`,
      ]}
    >
      {(input, answer) => <Result input={input} answer={answer} />}
    </OdePage>
  );
}

function Result({ input, answer }: { input: OdeInput; answer: OdeAnswer<AdamsRow> }) {
  const { t } = useI18n();
  const { problem, exact, rows } = answer;
  const steps = useMemo(() => adamsNotebook(problem, rows, exact, t), [problem, rows, exact, t]);
  const series = useMemo(
    (): Series[] => [{ label: t('nav.adamsPredictor'), color: 1, dots: true, points: rows.map((row) => [row.x, row.y]) }],
    [rows, t],
  );
  const y = rows[rows.length - 1].y;
  const value = exact.found ? exact.fn(problem.xEnd) : null;
  return (
    <Solution
      answer={{ label: t('nb.solution'), value: `y(${formatTrimmed(problem.xEnd)}) ≈ ${formatTrimmed(y, 8)}` }}
      stats={[
        ...(value === null
          ? []
          : [
              { label: t('nb.exact'), value: formatTrimmed(value) },
              { label: t('nb.error'), value: Math.abs(value - y).toExponential(2) },
            ]),
        { label: t('nb.steps'), value: rows.length - 1 },
      ]}
      summary={`${t('nav.adamsPredictor')}: y' = ${input.expression}, y(${input.x0}) = ${input.y0}, h = ${input.h} → y(${input.xEnd}) ≈ ${formatTrimmed(y, 8)}`}
      fileName="adams"
      notes={rows.length <= 4 ? [t('nb.adams_few')] : []}
      steps={steps}
      chartTitle={t('nb.chart_ode')}
      chart={<OdeChart problem={problem} exact={exact} series={series} />}
      table={{
        title: t('nb.table_nodes'),
        columns: [
          { head: 'i', cell: (row) => rows.indexOf(row) },
          { head: 'xᵢ', tex: 'x_i', cell: (row) => row.x },
          { head: 'yᵢ', tex: 'y_i', cell: (row) => row.y, digits: 8, strong: true },
          { head: 'fᵢ', tex: 'f_i', cell: (row) => row.f },
          { head: 'qᵢ', tex: 'q_i', cell: (row) => row.q },
          { head: 'Δq', tex: String.raw`\Delta q_{i-2}`, cell: (row) => row.prediction?.delta1 ?? null },
          { head: 'Δ²q', tex: String.raw`\Delta^2 q_{i-3}`, cell: (row) => row.prediction?.delta2 ?? null },
          { head: 'Δ³q', tex: String.raw`\Delta^3 q_{i-4}`, cell: (row) => row.prediction?.delta3 ?? null },
          { head: t('nb.method'), cell: (row) => t(`nb.method_${row.method}`) },
          ...(exact.found ? [{ head: t('nb.exact'), cell: (row: AdamsRow) => exact.fn(row.x) }] : []),
        ],
        rows,
      }}
    />
  );
}
