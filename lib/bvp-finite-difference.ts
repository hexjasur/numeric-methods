import { InputError } from '@/lib/errors';
import { parseFunction, parseInteger, parseReal } from '@/lib/input';
import { solveTridiagonal, type SweepRow, type TridiagonalRow } from '@/lib/tridiagonal';

// y″ + P(x)y′ + Q(x)y = f(x),  m₀y(a) + m₁y′(a) = m₂,  g₀y(b) + g₁y′(b) = g₂
export interface BvpInput {
  p: string;
  q: string;
  f: string;
  a: string;
  b: string;
  h: string;
  intervals: string;
  m0: string;
  m1: string;
  m2: string;
  g0: string;
  g1: string;
  g2: string;
}

export interface BvpRow extends SweepRow {
  /** Node number i = 0…n */
  i: number;
  at: number;
  /** P(xᵢ), Q(xᵢ), f(xᵢ); null in the boundary rows, which do not use them. */
  values: { p: number; q: number; f: number } | null;
}

export interface BvpResult {
  a: number;
  b: number;
  h: number;
  n: number;
  left: [number, number, number];
  right: [number, number, number];
  rows: BvpRow[];
  maxResidual: number;
}

export function solveBvp(input: BvpInput): BvpResult {
  const a = parseReal(input.a, 'a');
  const b = parseReal(input.b, 'b');
  if (b <= a) throw new InputError('errors.order');
  const n = parseInteger(input.intervals, 'n', 2, 80);
  const h = (b - a) / n;
  const left: BvpResult['left'] = [
    parseReal(input.m0, 'm₀'),
    parseReal(input.m1, 'm₁'),
    parseReal(input.m2, 'm₂'),
  ];
  const right: BvpResult['right'] = [
    parseReal(input.g0, 'g₀'),
    parseReal(input.g1, 'g₁'),
    parseReal(input.g2, 'g₂'),
  ];
  if (left[0] === 0 && left[1] === 0) throw new InputError('errors.boundary', { label: 'x = a' });
  if (right[0] === 0 && right[1] === 0) throw new InputError('errors.boundary', { label: 'x = b' });
  const P = parseFunction(input.p, 'P(x)');
  const Q = parseFunction(input.q, 'Q(x)');
  const F = parseFunction(input.f, 'f(x)');

  const nodes = Array.from({ length: n + 1 }, (_, i) => {
    const x = a + i * h;
    const inner = i > 0 && i < n;
    return { i, at: x, values: inner ? { p: P({ x }), q: Q({ x }), f: F({ x }) } : null };
  });
  const system = nodes.map(({ i, values }): TridiagonalRow => {
    if (values) {
      return {
        a: 1 - (h * values.p) / 2,
        b: -2 + h * h * values.q,
        c: 1 + (h * values.p) / 2,
        d: h * h * values.f,
      };
    }
    return i === 0
      ? { a: 0, b: left[0] - left[1] / h, c: left[1] / h, d: left[2] }
      : { a: -right[1] / h, b: right[0] + right[1] / h, c: 0, d: right[2] };
  });
  const rows = solveTridiagonal(system).map((row, k) => ({ ...row, ...nodes[k] }));
  return {
    a,
    b,
    h,
    n,
    left,
    right,
    rows,
    maxResidual: Math.max(...rows.map((row) => Math.abs(row.residual))),
  };
}
