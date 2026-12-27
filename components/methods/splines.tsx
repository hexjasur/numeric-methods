'use client';

import { useMemo, type ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, Field } from '@/components/method/fields';
import { InterpolationChart } from '@/components/method/interpolation-chart';
import { MethodPage } from '@/components/method/method-page';
import { PointsEditor } from '@/components/method/points-editor';
import { Solution } from '@/components/method/results';
import { useCalculator, type Calculator } from '@/components/method/use-calculator';
import { formatTrimmed } from '@/lib/format';
import type { InputPoint } from '@/lib/lagrange';
import { cubicSplineNotebook, quadraticSplineNotebook } from '@/lib/notebook/spline';
import type { Step } from '@/lib/notebook/types';
import {
  solveCubicSpline,
  solveQuadraticSpline,
  splineValue,
  type Spline,
  type SplinePiece,
} from '@/lib/spline';

interface CubicInput {
  points: InputPoint[];
  target: string;
}
interface QuadraticInput extends CubicInput {
  slope: string;
}

/** '0 1, 2 3' → two points */
const points = (list: string): InputPoint[] =>
  list.split(',').map((pair) => {
    const [x, y] = pair.trim().split(' ');
    return { x, y };
  });

const QUADRATIC: QuadraticInput[] = [
  { points: points('1 2, 2 3, 3 5'), slope: '1', target: '2.5' },
  { points: points('-2.2 -2.8, -1.4 -2.2, -0.6 -1.4'), slope: '-1.2', target: '-2' },
  { points: points('0.78 2.5, 1.56 1.2, 2.34 1.12, 3.12 2.25, 3.81 4.28'), slope: '-2.5', target: '2' },
];
const CUBIC: CubicInput[] = [
  { points: points('0 0, 1 2, 2 1, 3 0'), target: '1.5' },
  { points: points('0 0, 1 1, 2 0.5'), target: '1.5' },
  { points: points('0.2 1.2214, 0.24 1.271, 0.27 1.31, 0.3 1.3499, 0.32 1.3771, 0.38 1.4623'), target: '0.22' },
];

const quadratic = (input: QuadraticInput) => solveQuadraticSpline(input.points, input.slope, input.target);
const cubic = (input: CubicInput) => solveCubicSpline(input.points, input.target);

function Form<Input extends CubicInput, Output>({
  calc,
  examples,
  children,
}: {
  calc: Calculator<Input, Output>;
  examples: Input[];
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const set = (values: Partial<CubicInput>) => calc.change(values as Partial<Input>);
  return (
    <>
      <Examples
        items={examples}
        label={(item) => t('nb.example_points', { count: item.points.length, x: item.target })}
        onPick={calc.run}
      />
      <PointsEditor points={calc.input.points} onChange={(next) => set({ points: next })} />
      <div className="mb-4 grid gap-3 sm:auto-cols-fr sm:grid-flow-col">
        {children}
        <Field label={t('nb.f_target')} value={calc.input.target} onChange={(target) => set({ target })} />
      </div>
    </>
  );
}

export function QuadraticSplineMethod() {
  const { t } = useI18n();
  const calc = useCalculator(quadratic, QUADRATIC[0]);
  return (
    <MethodPage
      id="quadratic-spline"
      calc={calc}
      map={['(x_i,\\,y_i),\\; f\'(x_0)', 'S_i(x)=a_0+a_1x+a_2x^2', "m_{i+1}=S_i'(x_{i+1})"]}
      form={
        <Form calc={calc} examples={QUADRATIC}>
          <Field label={t('nb.f_slope0')} {...calc.field('slope')} />
        </Form>
      }
    >
      {(_, result) => (
        <Result name="quadraticSpline" fileName="quadratic-spline" result={result} notebook={quadraticSplineNotebook} />
      )}
    </MethodPage>
  );
}

export function CubicSplineMethod() {
  const calc = useCalculator(cubic, CUBIC[0]);
  return (
    <MethodPage
      id="cubic-spline"
      calc={calc}
      map={[
        'h_{i-1}M_{i-1}+2(h_{i-1}+h_i)M_i+h_iM_{i+1}=d_i',
        "M_i=S''(x_i),\\; M_0=M_n=0",
        'S_i(x),\\; x\\in[x_i,x_{i+1}]',
      ]}
      form={<Form calc={calc} examples={CUBIC} />}
    >
      {(_, result) => (
        <Result name="cubicSpline" fileName="cubic-spline" result={result} notebook={cubicSplineNotebook} />
      )}
    </MethodPage>
  );
}

function Result<Answer extends Spline<SplinePiece>>({
  name,
  fileName,
  result,
  notebook,
}: {
  name: 'quadraticSpline' | 'cubicSpline';
  fileName: string;
  result: Answer;
  notebook: (result: Answer, t: ReturnType<typeof useI18n>['t']) => Step[];
}) {
  const { t } = useI18n();
  const steps = useMemo(() => notebook(result, t), [notebook, result, t]);
  const { target, value, pieces } = result;
  const answer = `S(${formatTrimmed(target)}) ≈ ${formatTrimmed(value, 8)}`;
  const degree = Math.max(...pieces.map((piece) => piece.polynomial.length)) - 1;
  return (
    <Solution
      answer={{ label: t('nb.value_at', { x: formatTrimmed(target) }), value: answer }}
      stats={[{ label: t('nb.steps'), value: pieces.length }]}
      summary={`${t(`nav.${name}`)}: ${answer}`}
      fileName={fileName}
      steps={steps}
      chartTitle={t('nb.chart_spline')}
      chart={
        <InterpolationChart
          points={result.points}
          curve={(x) => splineValue(pieces, x)}
          name="S(x)"
          target={target}
          value={value}
        />
      }
      table={{
        title: t('nb.coefficients'),
        columns: [
          { head: 'i', cell: (piece) => piece.i },
          { head: '[xᵢ; xᵢ₊₁]', tex: '[x_i;\\,x_{i+1}]', cell: ({ from, to }) => `[${from.x}; ${to.x}]` },
          ...Array.from({ length: degree + 1 }, (_, k) => ({
            head: `a${k}`,
            tex: `a_{${k}}`,
            cell: (piece: SplinePiece) => piece.polynomial[k] ?? 0,
          })),
        ],
        rows: pieces as SplinePiece[],
        isMarked: (piece) => piece.i === result.active.i,
      }}
    />
  );
}
