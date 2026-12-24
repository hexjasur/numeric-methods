'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Chart, sampleCurve, type Scale } from '@/components/ui/chart';
import { getPlotXDomain } from '@/lib/plot';
import type { Quadrature } from '@/lib/quadrature';

export type AreaShape = 'left' | 'right' | 'trapezoid' | 'parabola';

/** Outline of the area between nodes i and i + 1 (or i + 2 for a parabola). */
function outline({ nodes }: Quadrature, shape: AreaShape, i: number, { x, y }: Scale): string {
  const [p, q] = [nodes[i], nodes[i + 1]];
  if (shape === 'parabola') {
    const r = nodes[i + 2];
    // Quadratic curve through three equally spaced points: the control point follows from them
    const control = 2 * q.y - (p.y + r.y) / 2;
    return `M${x(p.x)} ${y(0)}L${x(p.x)} ${y(p.y)}Q${x(q.x)} ${y(control)} ${x(r.x)} ${y(r.y)}L${x(r.x)} ${y(0)}Z`;
  }
  const left = shape === 'right' ? q.y : p.y;
  const right = shape === 'left' ? p.y : q.y;
  return `M${x(p.x)} ${y(0)}L${x(p.x)} ${y(left)}L${x(q.x)} ${y(right)}L${x(q.x)} ${y(0)}Z`;
}

/** f(x) with the figures whose areas are added up. */
export function AreaChart({ result, shape }: { result: Quadrature; shape: AreaShape }) {
  const { t } = useI18n();
  const series = useMemo(() => {
    const { min, max } = getPlotXDomain(result.a, result.b, 0.12);
    return [
      {
        label: 'f(x)',
        color: 2 as const,
        points: sampleCurve((x) => result.formula.value({ x }), min, max),
      },
    ];
  }, [result]);
  const span = shape === 'parabola' ? 2 : 1;
  const starts = Array.from({ length: result.n / span }, (_, k) => k * span);
  return (
    <Chart
      series={series}
      label={t('nb.chart_area')}
      includeZero
      background={(scale) =>
        starts.map((i) => (
          <path
            key={i}
            d={outline(result, shape, i, scale)}
            fill="var(--chart-1)"
            fillOpacity={(i / span) % 2 ? 0.16 : 0.28}
            stroke="var(--chart-1)"
            strokeWidth={starts.length > 80 ? 0 : 1.2}
          />
        ))
      }
      foreground={({ x, y }) =>
        result.n <= 40 &&
        result.nodes.map((node) => (
          <circle key={node.i} cx={x(node.x)} cy={y(node.y)} r={4} fill="var(--chart-2)" stroke="var(--bg-2)" strokeWidth={2} />
        ))
      }
    />
  );
}
