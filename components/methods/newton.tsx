'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Solution } from '@/components/method/results';
import { RootChart } from '@/components/method/root-chart';
import { RootMethod } from '@/components/method/root-method';
import { formatTrimmed } from '@/lib/format';
import { calculateNewton, type NewtonResult } from '@/lib/newton';
import { newtonNotebook } from '@/lib/notebook/roots';
import type { RootInput } from '@/lib/root-problem';

const EXAMPLES: RootInput[] = [
  { expression: 'x^3 + x - 1', a: '0', b: '1', epsilon: '0.000001' },
  { expression: 'x^2 - 2', a: '1', b: '2', epsilon: '0.000001' },
  { expression: 'exp(x) - 3*x', a: '0', b: '2', epsilon: '0.000001' },
];

const solve = ({ expression, a, b, epsilon }: RootInput) => calculateNewton(expression, a, b, epsilon);

export function NewtonMethod() {
  return (
    <RootMethod
      id="newton"
      solve={solve}
      examples={EXAMPLES}
      map={[
        String.raw`f(x_0)\cdot f''(x_0)>0`,
        String.raw`x_{n+1}=x_n-\frac{f(x_n)}{f'(x_n)}`,
        String.raw`|x_{n+1}-x_n|<\varepsilon`,
      ]}
    >
      {(input, result) => <Result input={input} result={result} />}
    </RootMethod>
  );
}

function Result({ input, result }: { input: RootInput; result: NewtonResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => newtonNotebook(result, t), [result, t]);
  const root = formatTrimmed(result.root, 8);
  return (
    <Solution
      answer={{ label: t('nb.root'), value: `x ≈ ${root}` }}
      stats={[
        { label: t('nb.iterations'), value: result.steps.length },
        { label: 'f(x)', value: result.residual.toExponential(2) },
      ]}
      summary={`${t('nav.newton')}: f(x) = ${input.expression}, [${input.a}, ${input.b}], ε = ${input.epsilon} → x ≈ ${root}`}
      fileName="newton"
      steps={steps}
      chartTitle={t('nb.chart_newton')}
      chart={
        <RootChart
          formula={result.formula}
          a={result.a}
          b={result.b}
          root={result.root}
          tangents={result.steps.slice(0, 4).map((s) => ({ from: [s.x, s.fx], to: s.nextX }))}
        />
      }
      table={{
        title: t('nb.table_iterations'),
        columns: [
          { head: 'n', cell: (s) => s.iteration },
          { head: 'xₙ', tex: 'x_n', cell: (s) => s.x, digits: 8 },
          { head: 'f(xₙ)', tex: 'f(x_n)', cell: (s) => s.fx, digits: 8 },
          { head: 'f′(xₙ)', tex: "f'(x_n)", cell: (s) => s.derivative },
          { head: 'xₙ₊₁', tex: 'x_{n+1}', cell: (s) => s.nextX, digits: 8, strong: true },
          { head: '|xₙ₊₁ − xₙ|', tex: '|x_{n+1}-x_n|', cell: (s) => s.delta, digits: 8 },
        ],
        rows: result.steps,
        isMarked: (_, index) => index === result.steps.length - 1,
      }}
    />
  );
}
