'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Solution } from '@/components/method/results';
import { RootChart } from '@/components/method/root-chart';
import { RootMethod } from '@/components/method/root-method';
import { calculateBisection, type BisectionResult } from '@/lib/bisection';
import { formatTrimmed } from '@/lib/format';
import { bisectionNotebook } from '@/lib/notebook/roots';
import type { RootInput } from '@/lib/root-problem';

const EXAMPLES: RootInput[] = [
  { expression: 'x^3 + x - 1', a: '0', b: '1', epsilon: '0.01' },
  { expression: 'cos(x) - x', a: '0', b: '1', epsilon: '0.001' },
  { expression: 'exp(x) - 3*x', a: '0', b: '1', epsilon: '0.001' },
];

const solve = ({ expression, a, b, epsilon }: RootInput) => calculateBisection(expression, a, b, epsilon);

export function BisectionMethod() {
  return (
    <RootMethod
      id="bisection"
      solve={solve}
      examples={EXAMPLES}
      map={[null, String.raw`c=\frac{a+b}{2}`, String.raw`f(a)\cdot f(c)<0`]}
    >
      {(input, result) => <Result input={input} result={result} />}
    </RootMethod>
  );
}

function Result({ input, result }: { input: RootInput; result: BisectionResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => bisectionNotebook(result, t), [result, t]);
  const root = formatTrimmed(result.root, 8);
  return (
    <Solution
      answer={{ label: t('nb.root'), value: `x ≈ ${root}` }}
      stats={[
        { label: t('nb.iterations'), value: result.steps.length },
        { label: 'f(x)', value: result.formula.value({ x: result.root }).toExponential(2) },
      ]}
      summary={`${t('nav.bisection')}: f(x) = ${input.expression}, [${input.a}, ${input.b}], ε = ${input.epsilon} → x ≈ ${root}`}
      fileName="bisection"
      steps={steps}
      chartTitle={t('nb.chart_root')}
      chart={<RootChart formula={result.formula} a={result.a} b={result.b} root={result.root} marks={result.steps.map((s) => s.c)} />}
      table={{
        title: t('nb.table_iterations'),
        columns: [
          { head: 'n', cell: (s) => s.iteration },
          { head: 'a', cell: (s) => s.a },
          { head: 'b', cell: (s) => s.b },
          { head: 'c', cell: (s) => s.c, strong: true },
          { head: 'f(a)', cell: (s) => s.fa },
          { head: 'f(c)', cell: (s) => s.fc },
          { head: 'b − a', cell: (s) => s.width },
        ],
        rows: result.steps,
        isMarked: (_, index) => index === result.steps.length - 1,
      }}
    />
  );
}
