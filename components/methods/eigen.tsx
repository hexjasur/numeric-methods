'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples } from '@/components/method/fields';
import { MatrixEditor } from '@/components/method/matrix-editor';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { Chart, sampleCurve, type Series } from '@/components/ui/chart';
import { Tex } from '@/components/ui/tex';
import {
  MAX_SIZE,
  MIN_SIZE,
  solveDanilevsky,
  solveKrylov,
  type DanilevskyResult,
  type EigenInput,
  type KrylovResult,
} from '@/lib/eigen';
import { formatTrimmed } from '@/lib/format';
import { danilevskyNotebook, krylovNotebook } from '@/lib/notebook/eigen';
import type { Step } from '@/lib/notebook/types';
import { polyValue } from '@/lib/polynomial';
import { num, polynomialTex } from '@/lib/tex';

const example = (rows: string): EigenInput => ({
  matrix: rows.split(';').map((row) => row.trim().split(/\s+/)),
});
const THREE = example('16 13 18; 23 24 24; 23 25 25');
const FOUR = example('-1 2 2 0; 2 1 3 2; 2 -1 2 3; 0 2 1 -2');
const SYMMETRIC = example('2 1 0; 1 3 1; 0 1 4');

const label = ({ matrix }: EigenInput) => `${matrix.length} × ${matrix.length}: ${matrix[0].join(', ')}, …`;

export function DanilevskyMethod() {
  const calc = useCalculator(solveDanilevsky, THREE);
  return (
    <MethodPage
      id="danilevsky"
      calc={calc}
      map={[
        String.raw`m_{kk}=\frac{1}{a_{k+1,k}},\;m_{kj}=-\frac{a_{k+1,j}}{a_{k+1,k}}`,
        'P=M_1^{-1}M_2^{-1}A\\,M_2M_1',
        String.raw`X=M_2M_1\,y,\;y=(\lambda^2,\lambda,1)`,
      ]}
      form={<Form calc={calc} examples={[THREE, SYMMETRIC, FOUR]} />}
    >
      {(_, result) => <Result name="danilevsky" result={result} notebook={danilevskyNotebook} />}
    </MethodPage>
  );
}

export function KrylovMethod() {
  const calc = useCalculator(solveKrylov, FOUR);
  return (
    <MethodPage
      id="krylov"
      calc={calc}
      map={['c^{(k)}=A\\,c^{(k-1)}', String.raw`\sum p_jc^{(n-j)}=c^{(n)}`, String.raw`\lambda^n-p_1\lambda^{n-1}-\dots-p_n=0`]}
      form={<Form calc={calc} examples={[FOUR, THREE, SYMMETRIC]} />}
    >
      {(_, result) => <Result name="krylov" result={result} notebook={krylovNotebook} />}
    </MethodPage>
  );
}

function Form({
  calc,
  examples,
}: {
  calc: {
    input: EigenInput;
    run: (input: EigenInput) => void;
    change: (values: Partial<EigenInput>) => void;
  };
  examples: EigenInput[];
}) {
  return (
    <>
      <Examples items={examples} label={label} onPick={calc.run} />
      <MatrixEditor
        matrix={calc.input.matrix}
        min={MIN_SIZE}
        max={MAX_SIZE}
        onChange={({ matrix }) => calc.change({ matrix })}
      />
    </>
  );
}

function Result<Answer extends DanilevskyResult | KrylovResult>({
  name,
  result,
  notebook,
}: {
  name: 'danilevsky' | 'krylov';
  result: Answer;
  notebook: (result: Answer, t: ReturnType<typeof useI18n>['t']) => Step[];
}) {
  const { t } = useI18n();
  const steps = useMemo(() => notebook(result, t), [notebook, result, t]);
  const { polynomial, pairs } = result;
  const series = useMemo((): Series[] => {
    const values = pairs.map((pair) => pair.value);
    const [low, high] = [Math.min(...values, 0), Math.max(...values, 0)];
    const pad = (high - low) * 0.12 || 1;
    return [{ label: 'P(λ)', color: 1, points: sampleCurve((x) => polyValue(polynomial, x), low - pad, high + pad) }];
  }, [polynomial, pairs]);
  const values = pairs.map(({ value }) => formatTrimmed(value)).join('; ');
  return (
    <Solution
      answer={{ label: t('nb.eigenvalues'), value: values ? `λ = ${values}` : t('nb.eig_no_real') }}
      stats={[
        { label: 'P(λ)', value: <Tex tex={polynomialTex(polynomial, (value) => num(value, 4), '\\lambda')} /> },
      ]}
      summary={`${t(`nav.${name}`)}: λ = ${values}`}
      fileName={name}
      steps={steps}
      chartTitle={t('nb.chart_characteristic')}
      chart={
        <Chart
          series={series}
          label={t('nb.chart_characteristic')}
          includeZero
          foreground={({ x, y }) => (
            <>
              {pairs.map(({ value }) => (
                <circle key={value} cx={x(value)} cy={y(0)} r={6.5} fill="var(--chart-2)" stroke="var(--panel)" strokeWidth={2.5} />
              ))}
            </>
          )}
        />
      }
      table={{
        title: t('nb.table_vectors'),
        columns: [
          { head: 'i', cell: (pair) => pairs.findIndex((item) => item.value === pair.value) + 1 },
          { head: 'λ', tex: '\\lambda', cell: (pair) => pair.value, strong: true },
          ...result.matrix.map((_, k) => ({
            head: `x${k + 1}`,
            tex: `x_{${k + 1}}`,
            cell: (pair: Answer['pairs'][number]) => pair.vector[k],
          })),
          { head: 'max |AX − λX|', cell: (pair) => pair.residual.toExponential(1) },
        ],
        rows: pairs as Answer['pairs'][number][],
      }}
    />
  );
}
