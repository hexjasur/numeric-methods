import {
  buildGrid,
  exactLayers,
  layerErrors,
  maxAbs,
  parsePositive,
  spaceTimeFn,
  type Grid,
  type GridInput,
  type SpaceTimeFn,
} from '@/lib/pde-grid';
import { solveTridiagonal, type SweepRow } from '@/lib/tridiagonal';

// Parabolic problem: u_t = c² u_xx + f(x, t), x in [a, b], t in [0, T]
export interface HeatInput extends GridInput {
  c2: string;
  f: string;
  u0: string;
  left: string;
  right: string;
  exact: string;
}

export interface HeatResult extends Grid {
  c2: number;
  r: number;
  /** Largest τ for which the explicit scheme is stable. */
  tauLimit: number;
  f: SpaceTimeFn;
  explicit: number[][];
  implicit: number[][];
  exact: number[][] | null;
  explicitStable: boolean;
  explicitDivergedAt: number | null;
  /** Tridiagonal system that gives implicit layer j + 1, already solved. */
  implicitSweep: (j: number) => SweepRow[];
  explicitMax: number[];
  implicitMax: number[];
  explicitError: number[] | null;
  implicitError: number[] | null;
  cornerGaps: { left: number; right: number };
}

export function solveHeat(input: HeatInput): HeatResult {
  const c2 = parsePositive(input.c2, 'c²');
  const grid = buildGrid(input, 1);
  const { a, b, n, m, h, tau, xs, ts } = grid;
  const f = spaceTimeFn(input.f, 'f(x, t)');
  const u0 = spaceTimeFn(input.u0, 'u(x, 0)');
  const left = spaceTimeFn(input.left, 'u(a, t)');
  const right = spaceTimeFn(input.right, 'u(b, t)');
  const r = (c2 * tau) / (h * h);

  const first = xs.map((x) => u0(x, 0));
  const explicit = [first];
  const implicit = [first];
  let explicitDivergedAt: number | null = null;

  // Implicit scheme: −r·u_{i−1} + (1+2r)·u_i − r·u_{i+1} = u_i^j + τ·f(x_i, t_{j+1}).
  // Known boundary values move to the right-hand side.
  const implicitSweep = (j: number) =>
    solveTridiagonal(
      Array.from({ length: n - 1 }, (_, k) => {
        const i = k + 1;
        const fromLeft = i === 1 ? r * left(a, ts[j + 1]) : 0;
        const fromRight = i === n - 1 ? r * right(b, ts[j + 1]) : 0;
        return {
          a: i === 1 ? 0 : -r,
          b: 1 + 2 * r,
          c: i === n - 1 ? 0 : -r,
          d: implicit[j][i] + tau * f(xs[i], ts[j + 1]) + fromLeft + fromRight,
        };
      }),
    );

  for (let j = 0; j < m; j += 1) {
    const ends = [left(a, ts[j + 1]), right(b, ts[j + 1])] as const;
    const u = explicit[j];
    const next = xs.map((x, i) => {
      if (i === 0) return ends[0];
      if (i === n) return ends[1];
      return u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]) + tau * f(x, ts[j]);
    });
    if (explicitDivergedAt === null && !next.every(Number.isFinite)) explicitDivergedAt = j + 1;
    explicit.push(explicitDivergedAt === null ? next : xs.map(() => Number.NaN));
    implicit.push([ends[0], ...implicitSweep(j).map((row) => row.x), ends[1]]);
  }

  const exact = exactLayers(input.exact, grid);
  return {
    ...grid,
    c2,
    r,
    tauLimit: (h * h) / (2 * c2),
    f,
    explicit,
    implicit,
    exact,
    // Tolerance keeps r = 0.5 stable when it is computed as 0.5000000000000001
    explicitStable: r <= 0.5 + 1e-12,
    explicitDivergedAt,
    implicitSweep,
    explicitMax: explicit.map(maxAbs),
    implicitMax: implicit.map(maxAbs),
    explicitError: layerErrors(explicit, exact),
    implicitError: layerErrors(implicit, exact),
    cornerGaps: { left: first[0] - left(a, 0), right: first[n] - right(b, 0) },
  };
}

export const EMPTY_HEAT_INPUT: HeatInput = {
  c2: '',
  a: '',
  b: '',
  T: '',
  n: '',
  m: '',
  f: '',
  u0: '',
  left: '',
  right: '',
  exact: '',
};

export const DEFAULT_HEAT_INPUT: HeatInput = {
  c2: '1',
  a: '0',
  b: '1',
  T: '1',
  n: '5',
  m: '10',
  f: '2*t - 2',
  u0: '1 + x^2',
  left: 't^2',
  right: '1 + t^2',
  exact: '',
};

export const HEAT_PRESETS: Array<{ id: string; input: HeatInput }> = [
  {
    id: 'notebook',
    input: DEFAULT_HEAT_INPUT,
  },
  {
    id: 'task1',
    input: {
      c2: '1',
      a: '0',
      b: '1',
      T: '1',
      n: '5',
      m: '10',
      f: '2*cos(2*t) + 6*x*exp(t)',
      u0: 'x^3',
      left: 'sin(2*t)',
      right: 'sin(2*t) + exp(t)',
      exact: '',
    },
  },
  {
    id: 'task4',
    input: {
      c2: '1',
      a: '0',
      b: '1',
      T: '1',
      n: '5',
      m: '60',
      f: '4*t^3 - 12*x^2',
      u0: 'x^4',
      left: 't^4',
      right: '1 + t^4',
      exact: 'x^4 + t^4',
    },
  },
];
