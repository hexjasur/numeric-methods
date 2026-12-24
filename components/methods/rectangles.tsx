'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { AreaChart } from '@/components/method/area-chart';
import { QuadratureMethod } from '@/components/method/quadrature-method';
import { Solution } from '@/components/method/results';
import { Segmented } from '@/components/ui/segmented';
import { formatTrimmed } from '@/lib/format';
import { rectangleNotebook } from '@/lib/notebook/integrals';
import { solveRectangle, type QuadratureInput, type RectangleResult } from '@/lib/quadrature';

export function RectangleMethod() {
  return (
    <QuadratureMethod
      id="rectangles"
      solve={solveRectangle}
      map={[String.raw`h=\frac{b-a}{n}`, 'y_i=f(a+ih)', String.raw`I_M=\frac{I_L+I_R}{2}`]}
    >
      {(input, result) => <Result input={input} result={result} />}
    </QuadratureMethod>
  );
}

function Result({ input, result }: { input: QuadratureInput; result: RectangleResult }) {
  const { t } = useI18n();
  const [shape, setShape] = useState<'left' | 'right'>('left');
  const steps = useMemo(() => rectangleNotebook(result, t), [result, t]);
  const mean = formatTrimmed(result.mean, 8);
  return (
    <Solution
      answer={{ label: t('nb.rect_answer'), value: `I ≈ ${mean}` }}
      stats={[
        { label: t('nb.left'), value: formatTrimmed(result.left, 6) },
        { label: t('nb.right'), value: formatTrimmed(result.right, 6) },
        { label: t('nb.error'), value: Math.abs(result.reference - result.mean).toExponential(2) },
      ]}
      summary={`${t('nav.rectangles')}: ∫ ${input.expression}, [${input.a}, ${input.b}], n = ${result.n} → I ≈ ${mean}`}
      fileName="rectangles"
      steps={steps}
      chartTitle={t('nb.chart_area')}
      chart={
        <>
          <div className="mb-3">
            <Segmented
              label={t('nb.chart_area')}
              value={shape}
              onChange={setShape}
              options={[
                { value: 'left', label: t('nb.left') },
                { value: 'right', label: t('nb.right') },
              ]}
            />
          </div>
          <AreaChart result={result} shape={shape} />
        </>
      }
      table={{
        title: t('nb.table_nodes'),
        columns: [
          { head: 'i', cell: (node) => node.i },
          { head: 'xᵢ', tex: 'x_i', cell: (node) => node.x },
          { head: 'yᵢ', tex: 'y_i=f(x_i)', cell: (node) => node.y, strong: true, digits: 8 },
        ],
        rows: result.nodes,
      }}
    />
  );
}
