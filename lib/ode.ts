import { InputError } from '@/lib/errors';
import { parseFunction, parseReal } from '@/lib/input';
import { formulaOf, type Formula } from '@/lib/tex';

// Cauchy problem y′ = f(x, y), y(x₀) = y₀ — shared by Euler, Runge–Kutta and Adams.

export interface OdeInput {
  expression: string;
  x0: string;
  xEnd: string;
  y0: string;
  h: string;
}

export type Slope = (x: number, y: number) => number;

export interface OdeProblem {
  f: Slope;
  formula: Formula;
  x0: number;
  xEnd: number;
  y0: number;
  h: number;
  /** x₀ … x_end. The last step may be shorter than h. */
  xs: number[];
}

const MAX_STEPS = 1000;

export function parseOde(input: OdeInput): OdeProblem {
  const x0 = parseReal(input.x0, 'x₀');
  const xEnd = parseReal(input.xEnd, 'b');
  const y0 = parseReal(input.y0, 'y₀');
  const h = parseReal(input.h, 'h');
  if (xEnd <= x0 || h <= 0) throw new InputError('errors.elr_bounds');
  const steps = Math.ceil((xEnd - x0) / h - 1e-10);
  if (steps > MAX_STEPS) throw new InputError('errors.elr_max');
  const evaluate = parseFunction(input.expression, 'f(x, y)');
  return {
    f: (x, y) => evaluate({ x, y }),
    formula: formulaOf(input.expression),
    x0,
    xEnd,
    y0,
    h,
    // Rounding removes the noise of i·h, so x₃ is 0.3 and not 0.30000000000000004
    xs: Array.from({ length: steps + 1 }, (_, i) =>
      i === steps ? xEnd : Number((x0 + i * h).toPrecision(14)),
    ),
  };
}

export interface Stage {
  x: number;
  y: number;
  f: number;
  /** k = h·f */
  k: number;
}

export interface RungeKuttaStep {
  h: number;
  stages: [Stage, Stage, Stage, Stage];
  delta: number;
  next: number;
}

/** One classic fourth-order Runge–Kutta step. */
export function rungeKuttaStep(f: Slope, x: number, y: number, h: number): RungeKuttaStep {
  const stage = (sx: number, sy: number): Stage => {
    const value = f(sx, sy);
    return { x: sx, y: sy, f: value, k: h * value };
  };
  const s0 = stage(x, y);
  const s1 = stage(x + h / 2, y + s0.k / 2);
  const s2 = stage(x + h / 2, y + s1.k / 2);
  const s3 = stage(x + h, y + s2.k);
  const delta = (s0.k + 2 * s1.k + 2 * s2.k + s3.k) / 6;
  if (!Number.isFinite(y + delta)) throw new InputError('errors.elr_overflow');
  return { h, stages: [s0, s1, s2, s3], delta, next: y + delta };
}

export interface RungeKuttaRow {
  x: number;
  y: number;
  /** Step from this node to the next one; null at the last node. */
  step: RungeKuttaStep | null;
}

export function solveRungeKutta({ f, xs, y0 }: OdeProblem): RungeKuttaRow[] {
  let y = y0;
  return xs.map((x, i) => {
    const step = i < xs.length - 1 ? rungeKuttaStep(f, x, y, xs[i + 1] - x) : null;
    const row = { x, y, step };
    y = step?.next ?? y;
    return row;
  });
}

export interface AdamsPrediction {
  /** q_i, q_{i−1}, q_{i−2}, q_{i−3} */
  q: [number, number, number, number];
  delta1: number;
  delta2: number;
  delta3: number;
  terms: [number, number, number, number];
}

export interface AdamsRow {
  x: number;
  y: number;
  f: number;
  /** q = h·f(x, y) */
  q: number;
  /** How this node was found. */
  method: 'initial' | 'startup' | 'adams' | 'boundary';
  startup: RungeKuttaStep | null;
  prediction: AdamsPrediction | null;
}

/** Adams–Bashforth in backward differences; the first three nodes come from Runge–Kutta. */
export function solveAdams({ f, xs, y0, h }: OdeProblem): AdamsRow[] {
  const slope = f(xs[0], y0);
  const rows: AdamsRow[] = [
    { x: xs[0], y: y0, f: slope, q: h * slope, method: 'initial', startup: null, prediction: null },
  ];
  for (let i = 0; i < xs.length - 1; i += 1) {
    const { x, y } = rows[i];
    const size = xs[i + 1] - x;
    // Differences need equal spacing, so a shorter last step also uses Runge–Kutta
    const shorter = size < h * (1 - 1e-9);
    let startup: RungeKuttaStep | null = null;
    let prediction: AdamsPrediction | null = null;
    let next: number;
    if (i < 3 || shorter) {
      startup = rungeKuttaStep(f, x, y, size);
      next = startup.next;
    } else {
      const q: AdamsPrediction['q'] = [rows[i].q, rows[i - 1].q, rows[i - 2].q, rows[i - 3].q];
      const delta1 = q[0] - q[1];
      const delta2 = q[0] - 2 * q[1] + q[2];
      const delta3 = q[0] - 3 * q[1] + 3 * q[2] - q[3];
      prediction = {
        q,
        delta1,
        delta2,
        delta3,
        terms: [q[0], delta1 / 2, (5 / 12) * delta2, (3 / 8) * delta3],
      };
      next = y + prediction.terms.reduce((sum, term) => sum + term, 0);
    }
    if (!Number.isFinite(next)) throw new InputError('errors.elr_overflow');
    const value = f(xs[i + 1], next);
    rows.push({
      x: xs[i + 1],
      y: next,
      f: value,
      q: h * value,
      method: startup ? (i < 3 ? 'startup' : 'boundary') : 'adams',
      startup,
      prediction,
    });
  }
  return rows;
}
