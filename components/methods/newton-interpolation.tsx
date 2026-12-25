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
import { Segmented } from '@/components/ui/segmented';
import { formatTrimmed } from '@/lib/format';
import type { InputPoint } from '@/lib/lagrange';
import {
  calculateNewtonInterpolation,
  type NewtonInterpolationMode,
  type NewtonInterpolationResult,
} from '@/lib/newton-interpolation';
import { newtonInterpolationNotebook } from '@/lib/notebook/interpolation';
import { polyValue } from '@/lib/polynomial';
import { polynomialTex } from '@/lib/tex';

interface Input {
  points: InputPoint[];
  target: string;
  mode: NewtonInterpolationMode;
}

const pairs = (...values: Array<[string, string]>): InputPoint[] => values.map(([x, y]) => ({ x, y }));

const EXAMPLES: Input[] = [
  { points: pairs(['1', '1'], ['2', '4'], ['3', '9']), target: '1.5', mode: 'finite' },
  { points: pairs(['0', '0'], ['1', '1'], ['3', '10']), target: '2', mode: 'divided' },
  { points: pairs(['-1', '0'], ['0', '2'], ['1/2', '1.125'], ['1', '0']), target: '1/4', mode: 'divided' },
];

const solve = ({ points, target, mode }: Input) => calculateNewtonInterpolation(points, target, mode);

export function NewtonInterpolationMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solve, EXAMPLES[0], {
    accepts: ({ mode }) => mode === 'divided' || mode === 'finite',
  });
  return (
    <MethodPage
      id="newton-interpolation"
      calc={calc}
      map={[null, String.raw`\Delta y_i=y_{i+1}-y_i`, String.raw`P_n(x)=\sum a_k\prod_{j<k}(x-x_j)`]}
      form={
        <>
          <Examples
            items={EXAMPLES}
            label={(item) => t('nb.example_points', { count: item.points.length, x: item.target })}
            onPick={calc.run}
          />
          <div className="mb-4">
            <Segmented
              label={t('newtonInterpolation.mode')}
              value={calc.input.mode}
              onChange={(mode) => calc.change({ mode })}
              options={[
                { value: 'divided', label: t('newtonInterpolation.mode_divided') },
                { value: 'finite', label: t('newtonInterpolation.mode_finite') },
              ]}
            />
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              {t(`newtonInterpolation.hint_${calc.input.mode}`)}
            </p>
          </div>
          <PointsEditor points={calc.input.points} onChange={(points) => calc.change({ points })} />
          <Field className="mb-4" label={t('nb.f_target')} {...calc.field('target')} />
        </>
      }
    >
      {(_, result) => <Result result={result} />}
    </MethodPage>
  );
}

function Result({ result }: { result: NewtonInterpolationResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => newtonInterpolationNotebook(result, t), [result, t]);
  const { targetX, interpolatedValue, points, differenceTable, mode, direction } = result;
  const at = `P(${formatTrimmed(targetX)})`;
  const orderHead = (order: number) => {
    if (mode === 'divided') return `f[x_i,\\dots,x_{i+${order}}]`;
    return `${direction === 'backward' ? '\\nabla' : '\\Delta'}^{${order}}y_i`;
  };
  return (
    <Solution
      answer={{
        label: t('nb.value_at', { x: formatTrimmed(targetX) }),
        value: `${at} ≈ ${formatTrimmed(interpolatedValue, 8)}`,
      }}
      stats={[{ label: t('nb.polynomial'), value: <Tex tex={polynomialTex(result.expandedCoefficients)} /> }]}
      summary={`${t('nav.newtonInterpolation')}: ${at} ≈ ${formatTrimmed(interpolatedValue, 8)}`}
      fileName="newton-interpolation"
      steps={steps}
      chartTitle={t('nb.chart_interpolation')}
      chart={
        <InterpolationChart
          points={points}
          curve={(x) => polyValue(result.expandedCoefficients, x)}
          target={targetX}
          value={interpolatedValue}
        />
      }
      table={{
        title: t('nb.table_differences'),
        columns: [
          { head: 'i', cell: (row) => row.index },
          { head: 'xᵢ', tex: 'x_i', cell: (row) => row.x },
          { head: 'yᵢ', tex: 'y_i', cell: (row) => row.y },
          ...points.slice(1).map((_, k) => ({
            head: `${k + 1}`,
            tex: orderHead(k + 1),
            cell: (row: (typeof points)[number]) => differenceTable[row.index][k + 1] ?? null,
          })),
        ],
        rows: points,
      }}
    />
  );
}
