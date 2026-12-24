'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { AreaChart } from '@/components/method/area-chart';
import { QuadratureMethod } from '@/components/method/quadrature-method';
import { Solution } from '@/components/method/results';
import { formatTrimmed } from '@/lib/format';
import { simpsonNotebook } from '@/lib/notebook/integrals';
import {
  simpsonKind,
  SIMPSON_WEIGHT,
  solveSimpson,
  type QuadratureInput,
  type SimpsonResult,
} from '@/lib/quadrature';

export function SimpsonMethod() {
  return (
    <QuadratureMethod
      id="simpson"
      solve={solveSimpson}
      map={[
        String.raw`h=\frac{b-a}{n},\;n=2k`,
        String.raw`S_0,\;S_1,\;S_2`,
        String.raw`I=\frac h3\left[S_0+4S_1+2S_2\right]`,
      ]}
    >
      {(input, result) => <Result input={input} result={result} />}
    </QuadratureMethod>
  );
}

function Result({ input, result }: { input: QuadratureInput; result: SimpsonResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => simpsonNotebook(result, t), [result, t]);
  const integral = formatTrimmed(result.integral, 8);
  const weight = (i: number) => SIMPSON_WEIGHT[simpsonKind(i, result.n)];
  return (
    <Solution
      answer={{ label: t('nb.integral'), value: `I ≈ ${integral}` }}
      stats={[
        { label: 'h', value: formatTrimmed(result.h, 6) },
        { label: t('nb.error'), value: Math.abs(result.reference - result.integral).toExponential(2) },
      ]}
      summary={`${t('nav.simpson')}: ∫ ${input.expression}, [${input.a}, ${input.b}], n = ${result.n} → I ≈ ${integral}`}
      fileName="simpson"
      notes={String(result.n) === input.n.trim() ? [] : [t('nb.simp_made_even', { n: result.n })]}
      steps={steps}
      chartTitle={t('nb.chart_area')}
      chart={<AreaChart result={result} shape="parabola" />}
      table={{
        title: t('nb.table_nodes'),
        columns: [
          { head: 'i', cell: (node) => node.i },
          { head: 'xᵢ', tex: 'x_i', cell: (node) => node.x },
          { head: 'yᵢ', tex: 'y_i=f(x_i)', cell: (node) => node.y, digits: 8 },
          { head: t('nb.weight'), cell: (node) => weight(node.i) },
          { head: t('nb.weighted'), cell: (node) => weight(node.i) * node.y, digits: 8, strong: true },
        ],
        rows: result.nodes,
      }}
    />
  );
}
