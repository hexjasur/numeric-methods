'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, Field } from '@/components/method/fields';
import { InterpolationChart } from '@/components/method/interpolation-chart';
import { MethodPage } from '@/components/method/method-page';
import { PointsEditor } from '@/components/method/points-editor';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { Tex } from '@/components/ui/tex';
import { formatTrimmed } from '@/lib/format';
import { calculateLagrange, type InputPoint, type LagrangeResult } from '@/lib/lagrange';
import { lagrangeNotebook } from '@/lib/notebook/interpolation';
import { polyValue } from '@/lib/polynomial';
import { polynomialTex } from '@/lib/tex';

interface Input {
  points: InputPoint[];
  target: string;
  exact: string;
}

const pairs = (...values: Array<[string, string]>): InputPoint[] => values.map(([x, y]) => ({ x, y }));

const EXAMPLES: Input[] = [
  { points: pairs(['-1', '0'], ['0', '2'], ['1/2', '9/8'], ['1', '0']), target: '1/4', exact: '' },
  { points: pairs(['1', '1'], ['2', '4'], ['3', '9']), target: '3/2', exact: 'x^2 + (x-1)*(x-2)*(x-3)' },
  { points: pairs(['1', '4'], ['3', '1'], ['4', '5']), target: '5/2', exact: '' },
];

const solve = ({ points, target, exact }: Input) => calculateLagrange(points, target, exact);

export function LagrangeMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solve, EXAMPLES[0]);
  return (
    <MethodPage
      id="lagrange"
      calc={calc}
      map={[null, String.raw`\ell_i(x)=\prod_{j\ne i}\frac{x-x_j}{x_i-x_j}`, String.raw`P_n(x)=\sum y_i\,\ell_i(x)`]}
      form={
        <>
          <Examples
            items={EXAMPLES}
            label={(item) => t('nb.example_points', { count: item.points.length, x: item.target })}
            onPick={calc.run}
          />
          <PointsEditor points={calc.input.points} onChange={(points) => calc.change({ points })} />
          <div className="mb-4 grid items-end gap-3 sm:grid-cols-2">
            <Field label={t('nb.f_target')} {...calc.field('target')} />
            <Field label={t('nb.f_exact_optional')} hint="f(x)" {...calc.field('exact')} />
          </div>
        </>
      }
    >
      {(_, result) => <Result result={result} />}
    </MethodPage>
  );
}

function Result({ result }: { result: LagrangeResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => lagrangeNotebook(result, t), [result, t]);
  const { target, value, exact } = result;
  const at = `P(${formatTrimmed(target, 6)})`;
  return (
    <Solution
      answer={{ label: t('nb.value_at', { x: formatTrimmed(target) }), value: `${at} ≈ ${formatTrimmed(value, 8)}` }}
      stats={[
        { label: t('nb.polynomial'), value: <Tex tex={polynomialTex(result.polynomial)} /> },
        ...(exact ? [{ label: t('nb.error'), value: exact.error.toExponential(2) }] : []),
      ]}
      summary={`${t('nav.lagrange')}: ${at} ≈ ${formatTrimmed(value, 8)}`}
      fileName="lagrange"
      steps={steps}
      chartTitle={t('nb.chart_interpolation')}
      chart={
        <InterpolationChart
          points={result.points}
          curve={(x) => polyValue(result.polynomial, x)}
          target={target}
          value={value}
          exact={exact ? (x) => exact.formula.value({ x }) : undefined}
        />
      }
      table={{
        title: t('nb.table_basis'),
        columns: [
          { head: 'i', cell: (row) => row.i },
          { head: 'xᵢ', tex: 'x_i', cell: (row) => row.x },
          { head: 'yᵢ', tex: 'y_i', cell: (row) => row.y },
          { head: 'ℓᵢ(x*)', tex: String.raw`\ell_i(x^*)`, cell: (row) => row.basis },
          { head: 'yᵢ·ℓᵢ(x*)', tex: String.raw`y_i\ell_i(x^*)`, cell: (row) => row.y * row.basis, strong: true },
        ],
        rows: result.points.map(({ x, y }, i) => ({ i, x, y, basis: result.bases[i].atTarget })),
      }}
    />
  );
}
