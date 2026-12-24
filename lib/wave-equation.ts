import {
  buildGrid,
  exactLayers,
  layerErrors,
  parsePositive,
  spaceTimeFn,
  type Grid,
  type GridInput,
  type SpaceTimeFn,
} from '@/lib/pde-grid';
import { solveTridiagonal, type SweepRow } from '@/lib/tridiagonal';

// Hyperbolic (wave) problem:
//   u_tt = c² u_xx + f(x, t),  x ∈ [a, b],  t ∈ [0, T]
//   u(x, 0) = φ₁(x),  u_t(x, 0) = φ₂(x),  u(a, t) = ψ₁(t),  u(b, t) = ψ₂(t)
export interface WaveInput extends GridInput {
  c: string;
  f: string;
  phi1: string;
  phi2: string;
  left: string;
  right: string;
  exact: string;
}

export interface WaveResult extends Grid {
  c: number;
  /** Courant number c·τ/h */
  sigma: number;
  f: SpaceTimeFn;
  phi2: SpaceTimeFn;
  /** Rows are time layers j = 0…m, columns are the nodes x_i. */
  explicit: number[][];
  implicit: number[][];
  exact: number[][] | null;
  stable: boolean;
  /** Tridiagonal system that gives implicit layer j + 1 (j ≥ 1), already solved. */
  implicitSweep: (j: number) => SweepRow[];
  explicitError: number[] | null;
  implicitError: number[] | null;
  cornerGaps: { left: number; right: number };
}

/** Weight of the implicit scheme: second order, stable for every σ. */
export const THETA = 0.25;

export function solveWave(input: WaveInput): WaveResult {
  const c = parsePositive(input.c, 'c');
  const grid = buildGrid(input, 2);
  const { a, b, n, m, h, tau, xs, ts } = grid;
  const f = spaceTimeFn(input.f, 'f(x, t)');
  const phi1 = spaceTimeFn(input.phi1, 'u(x, 0)');
  const phi2 = spaceTimeFn(input.phi2, 'u_t(x, 0)');
  const psi1 = spaceTimeFn(input.left, 'u(a, t)');
  const psi2 = spaceTimeFn(input.right, 'u(b, t)');
  const sigma = (c * tau) / h;
  const s2 = sigma * sigma;

  const withEnds = (j: number, inner: (i: number) => number) =>
    xs.map((_, i) => {
      if (i === 0) return psi1(a, ts[j]);
      if (i === n) return psi2(b, ts[j]);
      return inner(i);
    });
  const laplacian = (u: number[], i: number) => u[i + 1] - 2 * u[i] + u[i - 1];

  // Layer 1 comes from u_t(x, 0) = φ₂(x) with first-order accuracy
  const layer0 = xs.map((x) => phi1(x, 0));
  const layer1 = withEnds(1, (i) => layer0[i] + tau * phi2(xs[i], 0));
  const explicit = [layer0, layer1];
  const implicit = [layer0, layer1];

  // u^{j+1} − 2u^j + u^{j−1} = σ²[θ·Δu^{j+1} + (1−2θ)·Δu^j + θ·Δu^{j−1}] + τ²·f^j
  const implicitSweep = (j: number) => {
    const [previous, current] = [implicit[j - 1], implicit[j]];
    const off = -s2 * THETA;
    return solveTridiagonal(
      Array.from({ length: n - 1 }, (_, k) => {
        const i = k + 1;
        const fromLeft = i === 1 ? -off * psi1(a, ts[j + 1]) : 0;
        const fromRight = i === n - 1 ? -off * psi2(b, ts[j + 1]) : 0;
        return {
          a: i === 1 ? 0 : off,
          b: 1 - 2 * off,
          c: i === n - 1 ? 0 : off,
          d:
            2 * current[i] -
            previous[i] +
            s2 * (1 - 2 * THETA) * laplacian(current, i) +
            s2 * THETA * laplacian(previous, i) +
            tau * tau * f(xs[i], ts[j]) +
            fromLeft +
            fromRight,
        };
      }),
    );
  };

  for (let j = 1; j < m; j += 1) {
    const [previous, current] = [explicit[j - 1], explicit[j]];
    explicit.push(
      withEnds(
        j + 1,
        (i) =>
          2 * current[i] - previous[i] + s2 * laplacian(current, i) + tau * tau * f(xs[i], ts[j]),
      ),
    );
    const solved = implicitSweep(j);
    implicit.push(withEnds(j + 1, (i) => solved[i - 1].x));
  }

  const exact = exactLayers(input.exact, grid);
  return {
    ...grid,
    c,
    sigma,
    f,
    phi2,
    explicit,
    implicit,
    exact,
    stable: sigma <= 1 + 1e-12,
    implicitSweep,
    explicitError: layerErrors(explicit, exact),
    implicitError: layerErrors(implicit, exact),
    cornerGaps: { left: layer0[0] - psi1(a, 0), right: layer0[n] - psi2(b, 0) },
  };
}

export const EMPTY_WAVE_INPUT: WaveInput = {
  c: '',
  a: '',
  b: '',
  T: '',
  n: '',
  m: '',
  f: '',
  phi1: '',
  phi2: '',
  left: '',
  right: '',
  exact: '',
};

// Notebook example (n = 6, m = 10)
const NOTEBOOK_WAVE: WaveInput = {
  c: '1',
  a: '0',
  b: '1',
  T: '1',
  n: '6',
  m: '10',
  f: 'cos(t) + 3*sin(x) - exp(x*t)*(t^2 - x^2)',
  phi1: '3*sin(x)',
  phi2: 'x',
  left: '1 - cos(t)',
  right: 'exp(t) + 3*sin(1) - cos(t)',
  exact: '',
};

// Standing wave with a known exact solution: u = sin(πx)·cos(πt)
const STANDING_WAVE: WaveInput = {
  c: '1',
  a: '0',
  b: '1',
  T: '2',
  n: '10',
  m: '40',
  f: '0',
  phi1: 'sin(pi*x)',
  phi2: '0',
  left: '0',
  right: '0',
  exact: 'sin(pi*x)*cos(pi*t)',
};

export const WAVE_PRESETS: Array<{ id: string; input: WaveInput }> = [
  { id: 'notebook', input: NOTEBOOK_WAVE },
  { id: 'standing', input: STANDING_WAVE },
];
