'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, ExpressionField, Field, FieldGrid } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { RootChart } from '@/components/method/root-chart';
import { useCalculator } from '@/components/method/use-calculator';
import { calculateBisection, type BisectionResult } from '@/lib/bisection';
import { formatTrimmed } from '@/lib/format';
import { bisectionNotebook } from '@/lib/notebook/roots';

const EXAMPLES = [
  { expression: 'x^3 + x - 1', a: '0', b: '1', epsilon: '0.01' },
  { expression: 'cos(x) - x', a: '0', b: '1', epsilon: '0.001' },
  { expression: 'exp(x) - 3*x', a: '0', b: '1', epsilon: '0.001' },
];
type Input = (typeof EXAMPLES)[number];

const solve = ({ expression, a, b, epsilon }: Input) => calculateBisection(expression, a, b, epsilon);

export function BisectionMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solve, EXAMPLES[0]);
  return (
    <MethodPage
      id="bisection"
      calc={calc}
      map={[null, String.raw`c=\frac{a+b}{2}`, String.raw`f(a)\cdot f(c)<0`]}
      form={
        <>
          <Examples items={EXAMPLES} label={(item) => item.expression} onPick={calc.run} />
          <ExpressionField label={t('nb.f_x')} symbol="f(x)" {...calc.field('expression')} />
          <FieldGrid>
            <Field label={t('nb.f_a')} {...calc.field('a')} />
            <Field label={t('nb.f_b')} {...calc.field('b')} />
          </FieldGrid>
          <Field className="mb-4" label={t('nb.f_eps')} hint="0.01, 1e-6" {...calc.field('epsilon')} />
        </>
      }
    >
      {(input, result) => <Result input={input} result={result} />}
    </MethodPage>
  );
}

function Result({ input, result }: { input: Input; result: BisectionResult }) {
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
