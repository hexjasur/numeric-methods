'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Solution } from '@/components/method/results';
import { RootChart } from '@/components/method/root-chart';
import { RootMethod } from '@/components/method/root-method';
import { formatTrimmed } from '@/lib/format';
import { calculateIteration, type IterationResult } from '@/lib/iteration';
import { iterationNotebook } from '@/lib/notebook/roots';
import type { RootInput } from '@/lib/root-problem';

const EXAMPLES: RootInput[] = [
  { expression: 'x^3 + x - 1', a: '0', b: '1', epsilon: '0.01' },
  { expression: 'sqrt(x+1) - 1/x', a: '0.5', b: '2', epsilon: '0.01' },
  { expression: 'x - 1 - sin(x)/10', a: '1', b: '1.1', epsilon: '0.001' },
  { expression: 'x - asin((x+1)/4)', a: '0', b: '0.5', epsilon: '0.01' },
];

const solve = ({ expression, a, b, epsilon }: RootInput) => calculateIteration(expression, a, b, epsilon);

export function IterationMethod() {
  return (
    <RootMethod
      id="iteration"
      solve={solve}
      examples={EXAMPLES}
      map={[
        String.raw`|M|=\lceil\max|f'|\rceil+1`,
        String.raw`|\varphi'(x)|=\left|1-\frac{f'(x)}{M}\right|<1`,
        String.raw`x_{k+1}=x_k-\frac{f(x_k)}{M}`,
      ]}
    >
      {(input, result) => <Result input={input} result={result} />}
    </RootMethod>
  );
}

function Result({ input, result }: { input: RootInput; result: IterationResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => iterationNotebook(result, t), [result, t]);
  const root = formatTrimmed(result.root, 8);
  const q = Math.max(result.phiA, result.phiB);
  return (
    <Solution
      answer={{ label: t('nb.root'), value: `x ≈ ${root}` }}
      stats={[
        { label: t('nb.iterations'), value: Math.max(0, result.steps.length - 1) },
        { label: 'M', value: result.M },
        { label: 'max |φ′|', value: formatTrimmed(q, 4) },
      ]}
      summary={`${t('nav.iteration')}: f(x) = ${input.expression}, [${input.a}, ${input.b}], ε = ${input.epsilon} → x ≈ ${root}`}
      fileName="iteration"
      notes={q < 1 ? [] : [t('nb.it_bad')]}
      steps={steps}
      chartTitle={t('nb.chart_iteration')}
      chart={
        <RootChart
          formula={result.formula}
          a={result.a}
          b={result.b}
          root={result.root}
          title={t('nb.chart_iteration')}
          marks={result.steps.map((s) => s.x)}
        />
      }
      table={{
        title: t('nb.table_iterations'),
        columns: [
          { head: 'k', cell: (s) => s.iteration },
          { head: 'xₖ', tex: 'x_k', cell: (s) => s.x, digits: 8, strong: true },
          { head: 'f(xₖ)', tex: 'f(x_k)', cell: (s) => s.fx, digits: 8 },
          { head: 'xₖ₊₁', tex: 'x_{k+1}', cell: (s) => s.next, digits: 8 },
        ],
        rows: result.steps,
        isMarked: (_, index) => index === result.steps.length - 1,
      }}
    />
  );
}
