'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Solution, type Stat } from '@/components/method/results';
import { Chart, type Series } from '@/components/ui/chart';
import { Segmented } from '@/components/ui/segmented';
import { formatTrimmed } from '@/lib/format';
import type { Scheme } from '@/lib/notebook/pde';
import type { Step } from '@/lib/notebook/types';
import type { Grid } from '@/lib/pde-grid';

interface LayeredResult extends Grid {
  explicit: number[][];
  implicit: number[][];
  exact: number[][] | null;
  explicitError: number[] | null;
  implicitError: number[] | null;
}

/** Result of a grid method: two schemes, a slider over the time layers and all layers. */
export function LayersResult({
  result,
  build,
  stats,
  notes,
  stable,
  fileName,
  title,
}: {
  result: LayeredResult;
  build: (scheme: Scheme) => Step[];
  stats: Stat[];
  notes: string[];
  /** Whether the explicit scheme can be trusted; otherwise the implicit one opens first. */
  stable: boolean;
  fileName: string;
  title: string;
}) {
  const { t } = useI18n();
  const [scheme, setScheme] = useState<Scheme>(stable ? 'explicit' : 'implicit');
  const steps = useMemo(() => build(scheme), [build, scheme]);
  const layers = result[scheme];
  const error = scheme === 'explicit' ? result.explicitError : result.implicitError;
  const middle = Math.floor(result.n / 2);
  const value = `u(${formatTrimmed(result.xs[middle])}; ${formatTrimmed(result.T)}) ≈ ${formatTrimmed(layers[result.m][middle])}`;
  const controls: ReactNode = (
    <Segmented
      label={t('nb.scheme')}
      value={scheme}
      onChange={setScheme}
      options={[
        { value: 'explicit', label: t('nb.explicit') },
        { value: 'implicit', label: t('nb.implicit') },
      ]}
    />
  );
  return (
    <Solution
      answer={{ label: t('nb.middle_value'), value }}
      stats={[
        ...stats,
        ...(error ? [{ label: t('nb.max_error'), value: error[result.m].toExponential(2) }] : []),
      ]}
      summary={`${title}: ${layers[result.m].map((u, i) => `u(${formatTrimmed(result.xs[i])}) ≈ ${formatTrimmed(u)}`).join('; ')}, t = ${formatTrimmed(result.T)}`}
      fileName={fileName}
      notes={notes}
      steps={steps}
      notebookControls={controls}
      chartTitle={t('nb.chart_layers')}
      chart={<LayerChart key={scheme} result={result} scheme={scheme} />}
      table={{
        title: `${t('nb.table_layers')} · ${t(`nb.${scheme}`)}`,
        columns: [
          { head: 'j', cell: (row) => row.j },
          { head: 't', cell: (row) => result.ts[row.j] },
          ...result.xs.map((x, i) => ({
            head: `x = ${formatTrimmed(x, 4)}`,
            cell: (row: { j: number }) => layers[row.j][i],
          })),
        ],
        rows: result.ts.map((_, j) => ({ j })),
        isMarked: ({ j }) => j === result.m,
      }}
    />
  );
}

/** u(x) at one moment. The scale of y is fixed, so moving the slider shows real growth. */
function LayerChart({ result, scheme }: { result: LayeredResult; scheme: Scheme }) {
  const { t } = useI18n();
  const [j, setJ] = useState(result.m);
  const series = useMemo((): Series[] => {
    const line = (layer: number[]) => layer.map((u, i) => [result.xs[i], u] as const);
    return [
      { label: t(`nb.${scheme}`), color: 1, dots: true, points: line(result[scheme][j]) },
      ...(result.exact
        ? [{ label: t('nb.exact'), color: 3 as const, dashed: true, points: line(result.exact[j]) }]
        : []),
    ];
  }, [result, scheme, j, t]);
  const yDomain = useMemo(() => {
    const values = result[scheme].flat().filter(Number.isFinite);
    return [
      values.reduce((min, value) => Math.min(min, value), Infinity),
      values.reduce((max, value) => Math.max(max, value), -Infinity),
    ] as const;
  }, [result, scheme]);
  return (
    <>
      <Chart series={series} label={t('nb.chart_layers')} yDomain={yDomain} />
      <label className="no-export mt-4 flex items-center gap-3 font-mono text-[14px] text-ink-2">
        <span className="shrink-0">t = {formatTrimmed(result.ts[j], 4)}</span>
        <input
          type="range"
          min={0}
          max={result.m}
          value={j}
          onChange={(event) => setJ(Number(event.target.value))}
          className="w-full accent-[var(--brand)]"
          aria-label={t('nb.time_layer')}
        />
        <span className="w-16 shrink-0 text-right">j = {j}</span>
      </label>
    </>
  );
}
