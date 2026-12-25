'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { ConvergenceChart } from '@/components/method/convergence-chart';
import { Examples, Field } from '@/components/method/fields';
import { MatrixEditor } from '@/components/method/matrix-editor';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { formatTrimmed } from '@/lib/format';
import {
  MAX_SIZE,
  MIN_SIZE,
  solveLinearIteration,
  type LinearIterationInput,
  type LinearIterationKind,
  type LinearIterationResult,
} from '@/lib/linear-iteration';
import { linearIterationNotebook } from '@/lib/notebook/systems';

const example = (rows: string, epsilon: string): LinearIterationInput => {
  const values = rows.split(';').map((row) => row.trim().split(/\s+/));
  return {
    matrix: values.map((row) => row.slice(0, -1)),
    rhs: values.map((row) => row[row.length - 1]),
    epsilon,
  };
};
const EXAMPLES: Record<LinearIterationKind, LinearIterationInput[]> = {
  jacobi: [
    example('3 1 1 5; 1 4 1 6; 1 1 5 7', '0.01'),
    example('10 -1 2 11; 1 8 1 10; 2 1 12 15', '0.001'),
    example('8 1 -1 2 10; 1 9 2 -1 11; 0 2 7 1 10; 1 -1 1 6 7', '0.001'),
  ],
  seidel: [
    example('5 -1 1 7; 1 4 -1 6; 1 -1 8 10', '0.001'),
    example('10 -1 2 11; 1 8 1 10; 2 1 12 15', '0.001'),
    example('8 1 -1 2 10; 1 9 2 -1 11; 0 2 7 1 10; 1 -1 1 6 7', '0.0001'),
  ],
};
const SOLVE = {
  jacobi: (input: LinearIterationInput) => solveLinearIteration(input, 'jacobi'),
  seidel: (input: LinearIterationInput) => solveLinearIteration(input, 'seidel'),
};

/** Jacobi and Seidel differ only in which values stand on the right-hand side. */
function LinearIterationMethod({ kind }: { kind: LinearIterationKind }) {
  const { t } = useI18n();
  const calc = useCalculator(SOLVE[kind], EXAMPLES[kind][0]);
  const { matrix, rhs } = calc.input;
  return (
    <MethodPage
      id={kind}
      calc={calc}
      map={[
        kind === 'jacobi'
          ? String.raw`x_i=\frac{b_i-\sum_{j\ne i}a_{ij}x_j}{a_{ii}}`
          : String.raw`x_i^{(0)}=\frac{b_i}{a_{ii}}`,
        kind === 'jacobi'
          ? String.raw`x_i^{(0)}=\frac{b_i}{a_{ii}}`
          : String.raw`x_i^{(k+1)}\leftarrow x_1^{(k+1)},\dots,x_{i-1}^{(k+1)}`,
        String.raw`\max_i|x_i^{(k+1)}-x_i^{(k)}|<\varepsilon`,
      ]}
      form={
        <>
          <Examples
            items={EXAMPLES[kind]}
            label={(item, i) => `${t('nb.example_n', { n: i + 1 })} (${item.rhs.length}×${item.rhs.length})`}
            onPick={calc.run}
          />
          <MatrixEditor matrix={matrix} rhs={rhs} min={MIN_SIZE} max={MAX_SIZE} onChange={calc.change} />
          <Field className="mb-4" label={t('nb.f_eps')} hint="0.01, 1e-6" {...calc.field('epsilon')} />
        </>
      }
    >
      {(_, result) => <Result result={result} />}
    </MethodPage>
  );
}

export const JacobiMethod = () => <LinearIterationMethod kind="jacobi" />;
export const SeidelMethod = () => <LinearIterationMethod kind="seidel" />;

function Result({ result }: { result: LinearIterationResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => linearIterationNotebook(result, t), [result, t]);
  const errors = useMemo(() => result.steps.map((s) => s.max), [result]);
  const value = `x = (${result.solution.map((x) => formatTrimmed(x)).join('; ')})`;
  const rows = [{ iteration: 0, x: result.start, max: null }, ...result.steps];
  return (
    <Solution
      answer={{ label: t('nb.solution'), value }}
      stats={[
        { label: t('nb.iterations'), value: result.steps.length },
        { label: t('nb.residual'), value: result.residual.toExponential(2) },
      ]}
      summary={`${t(`nav.${result.kind}`)}: ${value}`}
      fileName={result.kind}
      notes={result.diagonallyDominant ? [] : [t('nb.li_not_dominant')]}
      steps={steps}
      chartTitle={t('nb.chart_convergence')}
      chart={<ConvergenceChart errors={errors} label="max |Δx|" />}
      table={{
        title: t('nb.table_iterations'),
        columns: [
          { head: 'k', cell: (s) => s.iteration },
          ...result.start.map((_, i) => ({
            head: `x${i + 1}`,
            tex: `x_{${i + 1}}`,
            cell: (s: (typeof rows)[number]) => s.x[i],
            strong: true,
          })),
          { head: 'max |Δx|', cell: (s) => s.max },
        ],
        rows,
        isMarked: (_, index) => index === rows.length - 1,
      }}
    />
  );
}
