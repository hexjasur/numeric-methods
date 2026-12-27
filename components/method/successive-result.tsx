'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Solution } from '@/components/method/results';
import { Chart, type Series } from '@/components/ui/chart';
import { Tex } from '@/components/ui/tex';
import { exactTex } from '@/lib/exact-polynomial';
import { formatTrimmed, formatTrimmedSigned } from '@/lib/format';
import { successiveNotebook } from '@/lib/notebook/integral-equations';
import type { SuccessiveInput, SuccessiveResult as Result } from '@/lib/successive';

/** Successive approximations of a Fredholm or a Volterra equation. */
export function SuccessiveResult({ input, result, title }: { input: SuccessiveInput; result: Result; title: string }) {
  const { t } = useI18n();
  const { iterations, xs, start, exact, kind, rate, error } = result;
  const steps = useMemo(() => successiveNotebook(input, result, t), [input, result, t]);
  const last = iterations[iterations.length - 1];
  const series = useMemo((): Series[] => {
    const line = (values: number[]) => xs.map((x, i) => [x, values[i]] as const);
    return [
      { label: `u${subscript(last.k)}(x)`, color: 1, points: line(last.values) },
      ...(last.k > 1 ? [{ label: 'u₁(x)', color: 2 as const, points: line(iterations[0].values) }] : []),
      ...(last.k > 2 ? [{ label: 'u₂(x)', color: 4 as const, points: line(iterations[1].values) }] : []),
      ...(exact ? [{ label: t('nb.exact'), color: 3 as const, dashed: true, points: line(exact) }] : []),
    ];
  }, [iterations, last, xs, exact, t]);
  const shown = [0, 1, 2, 3, 4].map((k) => Math.round((k * (xs.length - 1)) / 4));
  const values = shown.map((i) => `u(${formatTrimmed(xs[i], 4)}) ≈ ${formatTrimmedSigned(last.values[i])}`).join('; ');
  return (
    <Solution
      answer={{
        label: t('nb.approx_solution'),
        value: last.exact ? <Tex tex={`u(x) \\approx ${exactTex(last.exact.u, 'x', 6)}`} /> : values.split('; ').at(-1),
      }}
      stats={[
        { label: t('nb.iterations'), value: last.k },
        ...(kind === 'fredholm' ? [{ label: t('nb.ie_rate'), value: formatTrimmed(rate, 4) }] : []),
        ...(error === null ? [] : [{ label: t('nb.max_error'), value: error.toExponential(2) }]),
      ]}
      summary={`${title}: ${values}`}
      fileName={`${kind}-iteration`}
      notes={kind === 'fredholm' && rate >= 1 ? [t('nb.it_bad')] : []}
      steps={steps}
      chartTitle={t('nb.chart_iteration')}
      chart={<Chart series={series} label={t('nb.chart_iteration')} />}
      table={{
        title: t('nb.table_ie'),
        columns: [
          { head: 'k', cell: (row) => row.k },
          ...shown.map((i) => ({
            head: `x = ${formatTrimmed(xs[i], 4)}`,
            cell: (row: { values: number[] }) => row.values[i],
          })),
          { head: 'max|uₖ − uₖ₋₁|', cell: (row) => row.delta, digits: 8 },
        ],
        rows: [{ k: 0, values: start, delta: null as number | null }, ...iterations],
        isMarked: (row) => row.k === last.k,
      }}
    />
  );
}

const subscript = (k: number) => String(k).replace(/\d/g, (digit) => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);
