'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Chart, sampleCurve, type Point } from '@/components/ui/chart';
import { getPlotXDomain } from '@/lib/plot';
import type { Formula } from '@/lib/tex';

/** f(x) with the interval, the visited points and the root. `tangents` are Newton steps. */
export function RootChart({
  formula,
  a,
  b,
  root,
  marks = [],
  tangents = [],
  chords = [],
  title,
}: {
  formula: Formula;
  a: number;
  b: number;
  root: number;
  marks?: number[];
  tangents?: Array<{ from: Point; to: number }>;
  chords?: Array<readonly [Point, Point]>;
  /** What the picture shows, for screen readers. */
  title?: string;
}) {
  const { t } = useI18n();
  const series = useMemo(() => {
    const { min, max } = getPlotXDomain(a, b, 0.15);
    return [
      {
        label: 'f(x)',
        color: 1 as const,
        points: sampleCurve((x) => formula.value({ x }), Math.min(min, root), Math.max(max, root)),
      },
    ];
  }, [formula, a, b, root]);

  return (
    <Chart
      series={series}
      label={title ?? t('nb.chart_root')}
      includeZero
      background={({ x, top, bottom }) => (
        <rect x={x(a)} width={Math.max(0, x(b) - x(a))} y={top} height={bottom - top} fill="var(--chart-1)" opacity={0.08} />
      )}
      foreground={({ x, y }) => (
        <>
          {tangents.map(({ from, to }, index) => (
            <g key={index} stroke="var(--chart-2)" strokeWidth={1.6}>
              <line x1={x(from[0])} y1={y(from[1])} x2={x(to)} y2={y(0)} strokeDasharray="6 4" />
              <line x1={x(from[0])} y1={y(from[1])} x2={x(from[0])} y2={y(0)} opacity={0.5} strokeDasharray="2 4" />
            </g>
          ))}
          {chords.map(([from, to], index) => (
            <line
              key={index}
              x1={x(from[0])}
              y1={y(from[1])}
              x2={x(to[0])}
              y2={y(to[1])}
              stroke="var(--chart-2)"
              strokeWidth={1.6}
              strokeDasharray="6 4"
            />
          ))}
          {marks.map((mark, index) => (
            <circle key={index} cx={x(mark)} cy={y(0)} r={3.5} fill="var(--chart-3)" opacity={0.75} />
          ))}
          <circle cx={x(root)} cy={y(0)} r={7} fill="var(--chart-2)" stroke="var(--panel)" strokeWidth={2.5} />
        </>
      )}
    />
  );
}
