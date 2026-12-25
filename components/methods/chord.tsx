'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Solution } from '@/components/method/results';
import { RootChart } from '@/components/method/root-chart';
import { RootMethod } from '@/components/method/root-method';
import { calculateChord, type ChordResult } from '@/lib/chord';
import { formatTrimmed } from '@/lib/format';
import { chordNotebook } from '@/lib/notebook/roots';
import type { RootInput } from '@/lib/root-problem';

const EXAMPLES: RootInput[] = [
  { expression: 'x^3 + x - 1', a: '0', b: '1', epsilon: '0.01' },
  { expression: 'x - 1 - sin(x)/10', a: '1', b: '1.1', epsilon: '0.001' },
  { expression: 'x^2 - 2', a: '1', b: '2', epsilon: '0.01' },
  { expression: 'exp(x) - 3*x', a: '0', b: '1', epsilon: '0.01' },
  { expression: 'x - asin((x+1)/4)', a: '0', b: '1', epsilon: '0.01' },
];

const solve = ({ expression, a, b, epsilon }: RootInput) => calculateChord(expression, a, b, epsilon);

export function ChordMethod() {
  return (
    <RootMethod
      id="chord"
      solve={solve}
      examples={EXAMPLES}
      map={[String.raw`f(a)\cdot f(b)<0`, String.raw`x_n=b-\frac{b-a}{f(b)-f(a)}f(b)`, String.raw`|x_n-x_{n-1}|<\varepsilon`]}
    >
      {(input, result) => <Result input={input} result={result} />}
    </RootMethod>
  );
}

function Result({ input, result }: { input: RootInput; result: ChordResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => chordNotebook(result, t), [result, t]);
  const root = formatTrimmed(result.root, 8);
  return (
    <Solution
      answer={{ label: t('nb.root'), value: `x ≈ ${root}` }}
      stats={[
        { label: t('nb.iterations'), value: result.steps.length },
        { label: 'f(x)', value: result.formula.value({ x: result.root }).toExponential(2) },
      ]}
      summary={`${t('nav.chord')}: f(x) = ${input.expression}, [${input.a}, ${input.b}], ε = ${input.epsilon} → x ≈ ${root}`}
      fileName="chord"
      steps={steps}
      chartTitle={t('nb.chart_chord')}
      chart={
        <RootChart
          formula={result.formula}
          a={result.a}
          b={result.b}
          root={result.root}
          title={t('nb.chart_chord')}
          chords={result.steps.slice(0, 5).map((s) => [[s.a, s.fa], [s.b, s.fb]] as const)}
          marks={result.steps.map((s) => s.c)}
        />
      }
      table={{
        title: t('nb.table_iterations'),
        columns: [
          { head: 'n', cell: (s) => s.iteration },
          { head: 'a', cell: (s) => s.a },
          { head: 'b', cell: (s) => s.b },
          { head: 'xₙ', tex: 'x_n', cell: (s) => s.c, digits: 8, strong: true },
          { head: 'f(xₙ)', tex: 'f(x_n)', cell: (s) => s.fc, digits: 8 },
          { head: '|xₙ − xₙ₋₁|', tex: '|x_n-x_{n-1}|', cell: (s) => s.delta, digits: 8 },
        ],
        rows: result.steps,
        isMarked: (_, index) => index === result.steps.length - 1,
      }}
    />
  );
}
