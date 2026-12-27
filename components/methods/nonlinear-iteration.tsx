'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { ConvergenceChart } from '@/components/method/convergence-chart';
import { Examples, ExpressionField, Field, FieldGrid } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { formatTrimmed } from '@/lib/format';
import { solveNonlinear, type NonlinearInput, type NonlinearResult } from '@/lib/nonlinear-iteration';
import { nonlinearNotebook } from '@/lib/notebook/systems';

const EXAMPLES: NonlinearInput[] = [
  { f: '2*sin(x+1) - y - 0.5', g: '10*cos(y-1) - x + 0.4', x0: '-1', y0: '-0.7', epsilon: '0.001' },
  { f: 'sin(y-1) + x - 1.3', g: 'y - sin(x+1) - 0.8', x0: '0.6', y0: '1.8', epsilon: '0.001' },
];

export function NonlinearIterationMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solveNonlinear, EXAMPLES[0]);
  return (
    <MethodPage
      id="nonlinear-iteration"
      calc={calc}
      map={[
        String.raw`F'_x,\;F'_y,\;G'_x,\;G'_y`,
        String.raw`\left|1-\frac{F'_x}{M_1}\right|+\left|\frac{F'_y}{M_1}\right|<1`,
        String.raw`x_{k+1}=x_k-\frac{F(x_k,y_k)}{M_1}`,
      ]}
      form={
        <>
          <Examples items={EXAMPLES} label={(_, i) => t('nb.example_n', { n: i + 1 })} onPick={calc.run} />
          <div className="grid gap-x-3 sm:grid-cols-2">
            <div className="min-w-0">
              <ExpressionField label="F(x, y) = 0" symbol="F(x,y)" {...calc.field('f')} />
            </div>
            <div className="min-w-0">
              <ExpressionField label="G(x, y) = 0" symbol="G(x,y)" {...calc.field('g')} />
            </div>
          </div>
          <FieldGrid columns={3}>
            <Field label={t('nb.f_start_x')} {...calc.field('x0')} />
            <Field label={t('nb.f_start_y')} {...calc.field('y0')} />
            <Field className="col-span-2 sm:col-span-1" label={t('nb.f_eps')} hint="0.01, 1e-6" {...calc.field('epsilon')} />
          </FieldGrid>
        </>
      }
    >
      {(_, result) => <Result result={result} />}
    </MethodPage>
  );
}

function Result({ result }: { result: NonlinearResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => nonlinearNotebook(result, t), [result, t]);
  const errors = useMemo(() => result.steps.map((s) => Math.max(s.deltaX, s.deltaY)), [result]);
  const value = `x ≈ ${formatTrimmed(result.x, 8)}, y ≈ ${formatTrimmed(result.y, 8)}`;
  const converges = result.first.contraction < 1 && result.second.contraction < 1;
  return (
    <Solution
      answer={{ label: t('nb.solution'), value }}
      stats={[
        { label: t('nb.iterations'), value: result.steps.length },
        { label: 'M₁', value: result.first.M },
        { label: 'M₂', value: result.second.M },
      ]}
      summary={`${t('nav.nonlinearIteration')}: ${value}`}
      fileName="nonlinear-iteration"
      notes={converges ? [] : [t('nb.it_bad')]}
      steps={steps}
      chartTitle={t('nb.chart_convergence')}
      chart={<ConvergenceChart errors={errors} label="max(|Δx|, |Δy|)" />}
      table={{
        title: t('nb.table_iterations'),
        columns: [
          { head: 'k', cell: (s) => s.iteration },
          { head: 'xₖ', tex: 'x_k', cell: (s) => s.nextX, digits: 8, strong: true },
          { head: 'yₖ', tex: 'y_k', cell: (s) => s.nextY, digits: 8, strong: true },
          { head: '|Δx|', cell: (s) => s.deltaX, digits: 8 },
          { head: '|Δy|', cell: (s) => s.deltaY, digits: 8 },
        ],
        rows: result.steps,
        isMarked: (s) => s.done,
      }}
    />
  );
}
