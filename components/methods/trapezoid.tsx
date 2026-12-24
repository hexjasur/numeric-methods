'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { AreaChart } from '@/components/method/area-chart';
import { QuadratureMethod } from '@/components/method/quadrature-method';
import { Solution } from '@/components/method/results';
import { formatTrimmed } from '@/lib/format';
import { trapezoidNotebook } from '@/lib/notebook/integrals';
import { solveTrapezoid, type QuadratureInput, type TrapezoidResult } from '@/lib/quadrature';

export function TrapezoidMethod() {
  return (
    <QuadratureMethod
      id="trapezoid"
      solve={solveTrapezoid}
      map={[String.raw`h=\frac{b-a}{n}`, 'y_i=f(a+ih)', String.raw`A_i=h\cdot\frac{y_{i-1}+y_i}{2}`]}
    >
      {(input, result) => <Result input={input} result={result} />}
    </QuadratureMethod>
  );
}

function Result({ input, result }: { input: QuadratureInput; result: TrapezoidResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => trapezoidNotebook(result, t), [result, t]);
  const integral = formatTrimmed(result.integral, 8);
  return (
    <Solution
      answer={{ label: t('nb.integral'), value: `I ≈ ${integral}` }}
      stats={[
        { label: 'h', value: formatTrimmed(result.h, 6) },
        { label: t('nb.error'), value: Math.abs(result.reference - result.integral).toExponential(2) },
      ]}
      summary={`${t('nav.trapezoid')}: ∫ ${input.expression}, [${input.a}, ${input.b}], n = ${result.n} → I ≈ ${integral}`}
      fileName="trapezoid"
      steps={steps}
      chartTitle={t('nb.chart_area')}
      chart={<AreaChart result={result} shape="trapezoid" />}
      table={{
        title: t('nb.table_nodes'),
        columns: [
          { head: 'i', cell: (node) => node.i },
          { head: 'xᵢ', tex: 'x_i', cell: (node) => node.x },
          { head: 'yᵢ', tex: 'y_i=f(x_i)', cell: (node) => node.y, digits: 8 },
          { head: 'Aᵢ', tex: 'A_i', cell: (node) => (node.i === 0 ? null : result.areas[node.i - 1]), digits: 8, strong: true },
        ],
        rows: result.nodes,
      }}
    />
  );
}
