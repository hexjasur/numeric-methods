import { InputError } from '@/lib/errors';
import { parseFunction, parseInteger, parseReal } from '@/lib/input';

// Shared by the heat and wave problems: the grid, u(x, t) functions and layer errors.

export type SpaceTimeFn = (x: number, t: number) => number;

export interface GridInput {
  a: string;
  b: string;
  T: string;
  n: string;
  m: string;
}

export interface Grid {
  a: number;
  b: number;
  T: number;
  n: number;
  m: number;
  h: number;
  tau: number;
  xs: number[];
  ts: number[];
}

export function parsePositive(value: string, label: string): number {
  const result = parseReal(value, label);
  if (result <= 0) throw new InputError('errors.positive', { label });
  return result;
}

export function buildGrid(input: GridInput, minLayers: number): Grid {
  const a = parseReal(input.a, 'a');
  const b = parseReal(input.b, 'b');
  if (b <= a) throw new InputError('errors.order');
  const T = parsePositive(input.T, 'T');
  const n = parseInteger(input.n, 'n', 2, 60);
  const m = parseInteger(input.m, 'm', minLayers, 400);
  const h = (b - a) / n;
  const tau = T / m;
  return {
    a,
    b,
    T,
    n,
    m,
    h,
    tau,
    xs: Array.from({ length: n + 1 }, (_, i) => a + i * h),
    ts: Array.from({ length: m + 1 }, (_, j) => j * tau),
  };
}

export function spaceTimeFn(expression: string, label: string): SpaceTimeFn {
  const evaluate = parseFunction(expression, label);
  return (x, t) => evaluate({ x, t });
}

/** Exact solution on the grid, or null when the field is empty. */
export function exactLayers(expression: string, { xs, ts }: Grid): number[][] | null {
  if (!expression.trim()) return null;
  const exact = spaceTimeFn(expression, 'u(x, t)');
  return ts.map((t) => xs.map((x) => exact(x, t)));
}

export function maxAbs(values: number[]): number {
  return values.reduce(
    (max, value) => (Number.isFinite(value) ? Math.max(max, Math.abs(value)) : Number.NaN),
    0,
  );
}

/** Largest error of every layer, or null without an exact solution. */
export function layerErrors(layers: number[][], exact: number[][] | null): number[] | null {
  return exact && layers.map((layer, j) => maxAbs(layer.map((value, i) => value - exact[j][i])));
}
