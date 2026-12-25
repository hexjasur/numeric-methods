'use client';

import { useId, useMemo, useState, type PointerEvent, type ReactNode } from 'react';
import { CoordinateAxes } from '@/components/ui/coordinate-axes';
import { formatTrimmedSigned } from '@/lib/format';

export type Point = readonly [x: number, y: number];

export interface Series {
  label: string;
  points: Point[];
  /** Fixed colour slot, so a series keeps its colour when others are hidden. */
  color: 1 | 2 | 3 | 4;
  dashed?: boolean;
  dots?: boolean;
}

export interface Scale {
  x: (value: number) => number;
  y: (value: number) => number;
  top: number;
  bottom: number;
}

const WIDTH = 640;
const HEIGHT = 340;
const PAD = { left: 68, right: 18, top: 22, bottom: 40 };
const colorOf = (series: Series) => `var(--chart-${series.color})`;

function range(values: number[]): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return Number.isFinite(min) ? [min, max] : [0, 1];
}

function padded(low: number, high: number): [number, number] {
  if (high - low < 1e-9) return [low - 1, high + 1];
  const pad = (high - low) * 0.1;
  return [low - pad, high + pad];
}

// A pole would flatten everything else, so the extreme 2% of a dense curve is cut off
function trimmedRange(series: Series[], includeZero: boolean): [number, number] {
  const values = series
    .flatMap((item) => item.points.map((point) => point[1]))
    .filter(Number.isFinite)
    .sort((p, q) => p - q);
  if (values.length === 0) return [0, 1];
  const cut = values.length > 150 ? Math.floor(values.length * 0.02) : 0;
  let low = values[cut];
  let high = values[values.length - 1 - cut];
  if (includeZero) [low, high] = [Math.min(low, 0), Math.max(high, 0)];
  return padded(low, high);
}

/** Line chart used by every method, with a crosshair that reads the values. */
export function Chart({
  series,
  label,
  includeZero = false,
  yDomain,
  background,
  foreground,
}: {
  series: Series[];
  /** What the picture shows, for screen readers. */
  label: string;
  includeZero?: boolean;
  /** Fixed range of y, for pictures that are compared with each other. */
  yDomain?: readonly [min: number, max: number];
  /** Shapes under and over the lines, e.g. trapezoids or the root. */
  background?: (scale: Scale) => ReactNode;
  foreground?: (scale: Scale) => ReactNode;
}) {
  const clip = useId();
  const [hovered, setHovered] = useState<number | null>(null);

  const { scale, bounds, paths, grid } = useMemo(() => {
    const [xMin, xMax] = range(series.flatMap((item) => item.points.map((point) => point[0])));
    const [yMin, yMax] = yDomain ? padded(...yDomain) : trimmedRange(series, includeZero);
    const width = WIDTH - PAD.left - PAD.right;
    const height = HEIGHT - PAD.top - PAD.bottom;
    const toScreen: Scale = {
      x: (value) => PAD.left + ((value - xMin) / (xMax - xMin || 1)) * width,
      y: (value) => PAD.top + (1 - (value - yMin) / (yMax - yMin)) * height,
      top: PAD.top,
      bottom: HEIGHT - PAD.bottom,
    };
    return {
      scale: toScreen,
      bounds: { xMin, xMax, yMin, yMax },
      paths: series.map((item) => {
        let d = '';
        let pen = false;
        for (const [x, y] of item.points) {
          // Far outside the frame counts as a break: the line must not connect across a pole
          const visible = Number.isFinite(y) && Math.abs(y) < (Math.abs(yMax) + Math.abs(yMin)) * 20;
          if (visible) d += `${pen ? 'L' : 'M'}${toScreen.x(x).toFixed(1)} ${toScreen.y(y).toFixed(1)}`;
          pen = visible;
        }
        return d;
      }),
      grid: [...new Set(series.flatMap((item) => item.points.map((point) => point[0])))].sort((p, q) => p - q),
    };
  }, [series, includeZero, yDomain]);

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * WIDTH;
    let nearest = grid[0];
    for (const x of grid) if (Math.abs(scale.x(x) - px) < Math.abs(scale.x(nearest) - px)) nearest = x;
    setHovered(nearest);
  };
  const readings =
    hovered === null
      ? []
      : series.flatMap((item) => {
          const point = item.points.find(([x]) => x === hovered);
          return point && Number.isFinite(point[1]) ? [{ item, y: point[1] }] : [];
        });
  const onRight = hovered !== null && scale.x(hovered) > WIDTH / 2;

  return (
    <figure className="chart mx-auto my-0 max-w-[820px]">
      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={label}
          className="block h-auto w-full touch-pan-y rounded-lg border border-line bg-bg-2"
          onPointerMove={onPointerMove}
          onPointerLeave={() => setHovered(null)}
        >
          <defs>
            <clipPath id={clip}>
              <rect x={PAD.left} y={PAD.top} width={WIDTH - PAD.left - PAD.right} height={HEIGHT - PAD.top - PAD.bottom} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clip})`}>{background?.(scale)}</g>
          <CoordinateAxes width={WIDTH} height={HEIGHT} bounds={PAD} {...bounds} scaleX={scale.x} scaleY={scale.y} />
          <g clipPath={`url(#${clip})`}>
            {series.map((item, index) => (
              <path
                key={item.label}
                d={paths[index]}
                fill="none"
                stroke={colorOf(item)}
                strokeWidth={2.2}
                strokeDasharray={item.dashed ? '7 5' : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {series
              .filter((item) => item.dots && item.points.length <= 41)
              .map((item) =>
                item.points
                  .filter(([, y]) => Number.isFinite(y))
                  .map(([x, y]) => (
                    <circle key={`${item.label}-${x}`} cx={scale.x(x)} cy={scale.y(y)} r={4.5} fill={colorOf(item)} stroke="var(--bg-2)" strokeWidth={2} />
                  )),
              )}
            {foreground?.(scale)}
            {hovered !== null && readings.length > 0 && (
              <g pointerEvents="none">
                <line x1={scale.x(hovered)} x2={scale.x(hovered)} y1={scale.top} y2={scale.bottom} stroke="var(--muted)" strokeDasharray="3 3" />
                {readings.map(({ item, y }) => (
                  <circle key={item.label} cx={scale.x(hovered)} cy={scale.y(y)} r={5} fill={colorOf(item)} stroke="var(--panel)" strokeWidth={2} />
                ))}
              </g>
            )}
          </g>
        </svg>
        {readings.length > 0 && (
          <div
            className={`pointer-events-none absolute top-3 rounded-lg border border-line bg-panel px-3 py-2 font-mono text-xs text-ink shadow-lg ${onRight ? 'left-[12%]' : 'right-3'}`}
          >
            <div className="mb-1 text-muted">x = {formatTrimmedSigned(hovered as number, 5)}</div>
            {readings.map(({ item, y }) => (
              <div key={item.label} className="flex items-center gap-2">
                <i className="h-0.5 w-3" style={{ background: colorOf(item) }} />
                <span>{item.label}</span>
                <b className="ml-auto pl-3">{formatTrimmedSigned(y, 6)}</b>
              </div>
            ))}
          </div>
        )}
      </div>
      {series.length > 1 && (
        <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[12.5px] text-ink-2">
          {series.map((item) => (
            <span key={item.label} className="flex items-center gap-2">
              <i
                className="w-5 border-t-[3px]"
                style={{ borderColor: colorOf(item), borderStyle: item.dashed ? 'dashed' : 'solid' }}
              />
              {item.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}

/** Evenly spaced points of a function; undefined points become gaps. */
export function sampleCurve(f: (x: number) => number, from: number, to: number, count = 240): Point[] {
  return Array.from({ length: count + 1 }, (_, k) => {
    const x = from + ((to - from) * k) / count;
    let y = Number.NaN;
    try {
      y = f(x);
    } catch {
      // A pole or a point outside the domain
    }
    return [x, y] as const;
  });
}
