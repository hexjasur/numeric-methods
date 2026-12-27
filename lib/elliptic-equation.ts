import { InputError } from '@/lib/errors';
import { parseFunction, parseInteger, parseReal } from '@/lib/input';
import { maxAbs, parsePositive } from '@/lib/pde-grid';

// Dirichlet problem for Poisson's equation in a rectangle:
//   u_xx + u_yy = f(x, y),  x ∈ [a, b],  y ∈ [c, d],  u is given on all four sides.

export const ELLIPTIC_SCHEMES = ['libman', 'seidel'] as const;
export type EllipticScheme = (typeof ELLIPTIC_SCHEMES)[number];

export interface EllipticInput {
  scheme: EllipticScheme;
  f: string;
  a: string;
  b: string;
  c: string;
  d: string;
  n: string;
  m: string;
  left: string;
  right: string;
  bottom: string;
  top: string;
  epsilon: string;
  exact: string;
}

export interface EllipticStep {
  k: number;
  /** Largest change of a value in this pass. */
  delta: number;
  done: boolean;
}

export interface EllipticResult {
  scheme: EllipticScheme;
  a: number;
  b: number;
  c: number;
  d: number;
  n: number;
  m: number;
  hx: number;
  hy: number;
  epsilon: number;
  xs: number[];
  ys: number[];
  /** u = wx·(left + right) + wy·(lower + upper) − w0·f */
  weights: { wx: number; wy: number; w0: number };
  /** Right-hand side, f[j][i] */
  f: number[][];
  noSource: boolean;
  steps: EllipticStep[];
  /** Grid after pass k; 0 is the starting one. u[j][i] ≈ u(xᵢ, yⱼ) */
  gridAt: (k: number) => number[][];
  u: number[][];
  exact: number[][] | null;
  error: number | null;
  /** Largest residual of the difference equations. */
  residual: number;
  cornerGap: boolean;
}

const MAX_ITERATIONS = 3000;

export function solveElliptic(input: EllipticInput): EllipticResult {
  const [a, b] = [parseReal(input.a, 'a'), parseReal(input.b, 'b')];
  if (b <= a) throw new InputError('errors.order');
  const [c, d] = [parseReal(input.c, 'c'), parseReal(input.d, 'd')];
  if (d <= c) throw new InputError('errors.order_y');
  const n = parseInteger(input.n, 'n', 2, 20);
  const m = parseInteger(input.m, 'm', 2, 20);
  const epsilon = parsePositive(input.epsilon, 'ε');
  const { scheme } = input;
  const [hx, hy] = [(b - a) / n, (d - c) / m];
  const xs = Array.from({ length: n + 1 }, (_, i) => a + i * hx);
  const ys = Array.from({ length: m + 1 }, (_, j) => c + j * hy);
  const at = (expression: string, label: string) => {
    const evaluate = parseFunction(expression, label);
    return (x: number, y: number) => evaluate({ x, y });
  };
  const source = at(input.f, 'f(x, y)');
  const left = at(input.left, 'u(a, y)');
  const right = at(input.right, 'u(b, y)');
  const bottom = at(input.bottom, 'u(x, c)');
  const top = at(input.top, 'u(x, d)');

  const f = ys.map((y, j) => xs.map((x, i) => (i % n === 0 || j % m === 0 ? 0 : source(x, y))));
  const total = 2 / hx ** 2 + 2 / hy ** 2;
  const weights = { wx: 1 / hx ** 2 / total, wy: 1 / hy ** 2 / total, w0: 1 / total };

  const start = ys.map((y, j) =>
    xs.map((x, i) => {
      if (j === 0) return bottom(x, c);
      if (j === m) return top(x, d);
      if (i === 0) return left(a, y);
      return i === n ? right(b, y) : 0;
    }),
  );
  const pass = (grid: number[][]): number[][] => {
    const next = grid.map((row) => [...row]);
    // Seidel reads the values that were just found, Libman only those of the last pass
    const from = scheme === 'seidel' ? next : grid;
    for (let j = 1; j < m; j += 1) {
      for (let i = 1; i < n; i += 1) {
        next[j][i] =
          weights.wx * (from[j][i - 1] + from[j][i + 1]) +
          weights.wy * (from[j - 1][i] + from[j + 1][i]) -
          weights.w0 * f[j][i];
      }
    }
    return next;
  };

  const grids = [start];
  const steps: EllipticStep[] = [];
  while (steps.length < MAX_ITERATIONS) {
    const before = grids[grids.length - 1];
    const next = pass(before);
    const delta = maxAbs(next.flatMap((row, j) => row.map((value, i) => value - before[j][i])));
    if (!Number.isFinite(delta)) throw new InputError('errors.general');
    const done = delta < epsilon;
    grids.push(next);
    steps.push({ k: steps.length + 1, delta, done });
    if (done) break;
  }
  if (!steps[steps.length - 1].done) throw new InputError('errors.elliptic_slow', { max: MAX_ITERATIONS });
  const u = grids[grids.length - 1];

  const solution = input.exact.trim() ? at(input.exact, 'u(x, y)') : null;
  const exact = solution && ys.map((y) => xs.map((x) => solution(x, y)));
  const residuals = u.flatMap((row, j) =>
    row.map((value, i) =>
      i % n === 0 || j % m === 0
        ? 0
        : (row[i - 1] - 2 * value + row[i + 1]) / hx ** 2 +
          (u[j - 1][i] - 2 * value + u[j + 1][i]) / hy ** 2 -
          f[j][i],
    ),
  );
  const gaps = [
    left(a, c) - bottom(a, c),
    left(a, d) - top(a, d),
    right(b, c) - bottom(b, c),
    right(b, d) - top(b, d),
  ];
  return {
    scheme, a, b, c, d, n, m, hx, hy, epsilon, xs, ys, weights, f, steps, u, exact,
    noSource: f.every((row) => row.every((value) => value === 0)),
    gridAt: (k) => grids[k],
    error: exact && maxAbs(u.flatMap((row, j) => row.map((value, i) => value - exact[j][i]))),
    residual: maxAbs(residuals),
    cornerGap: maxAbs(gaps) > 1e-9,
  };
}

export const EMPTY_ELLIPTIC_INPUT: EllipticInput = {
  scheme: 'libman', f: '0', a: '0', b: '1', c: '0', d: '1', n: '4', m: '4',
  left: '', right: '', bottom: '', top: '', epsilon: '0.001', exact: '',
};

/** Variant 10 of the course tasks: there are 2 problems, so it is the second one. */
export const ELLIPTIC_PRESETS: Array<{ task: number; input: EllipticInput }> = [
  {
    task: 2,
    input: { ...EMPTY_ELLIPTIC_INPUT, left: '-y^3', right: '1 - y^3', bottom: 'x^3', top: 'x^3 - 1' },
  },
];
