'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Chart, sampleCurve, type Series } from '@/components/ui/chart';
import { polyValue, type Polynomial } from '@/lib/polynomial';

/** The polynomial through the nodes, the wanted point and f(x) when it is known. */
export function InterpolationChart({
  points,
  polynomial,
  target,
  value,
  exact,
}: {
  points: Array<{ x: number; y: number }>;
  polynomial: Polynomial;
  target: number;
  value: number;
  exact?: (x: number) => number;
}) {
  const { t } = useI18n();
  const series = useMemo((): Series[] => {
    const xs = [...points.map((point) => point.x), target];
    const [low, high] = [Math.min(...xs), Math.max(...xs)];
    const pad = (high - low) * 0.08;
    const curve = (f: (x: number) => number) => sampleCurve(f, low - pad, high + pad);
    return [
      { label: 'P(x)', color: 1, points: curve((x) => polyValue(polynomial, x)) },
      ...(exact ? [{ label: 'f(x)', color: 3 as const, dashed: true, points: curve(exact) }] : []),
    ];
  }, [points, polynomial, target, exact]);
  return (
    <Chart
      series={series}
      label={t('nb.chart_interpolation')}
      foreground={({ x, y, bottom }) => (
        <>
          <line x1={x(target)} x2={x(target)} y1={y(value)} y2={bottom} stroke="var(--chart-2)" strokeDasharray="4 4" />
          {points.map((point) => (
            <circle key={point.x} cx={x(point.x)} cy={y(point.y)} r={5} fill="var(--ink)" stroke="var(--bg-2)" strokeWidth={2} />
          ))}
          <circle cx={x(target)} cy={y(value)} r={7} fill="var(--chart-2)" stroke="var(--panel)" strokeWidth={2.5} />
        </>
      )}
    />
  );
}
