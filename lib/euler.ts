import { InputError } from '@/lib/errors';
import type { OdeProblem } from '@/lib/ode';

export interface EulerStep {
  h: number;
  /** Simple method */
  slope: number;
  next: number;
  /** Improved method (Heun): slope at the start, predicted y, slope at the end */
  k1: number;
  predicted: number;
  k2: number;
  nextImproved: number;
}

export interface EulerRow {
  x: number;
  y: number;
  improved: number;
  /** Step from this node to the next one; null at the last node. */
  step: EulerStep | null;
}

export function solveEuler({ f, xs, y0 }: OdeProblem): EulerRow[] {
  let y = y0;
  let improved = y0;
  return xs.map((x, i) => {
    const row: EulerRow = { x, y, improved, step: null };
    if (i === xs.length - 1) return row;
    const h = xs[i + 1] - x;
    const slope = f(x, y);
    const k1 = f(x, improved);
    const predicted = improved + h * k1;
    const k2 = f(xs[i + 1], predicted);
    row.step = {
      h,
      slope,
      next: y + h * slope,
      k1,
      predicted,
      k2,
      nextImproved: improved + (h / 2) * (k1 + k2),
    };
    y = row.step.next;
    improved = row.step.nextImproved;
    if (!Number.isFinite(y) || !Number.isFinite(improved)) {
      throw new InputError('errors.elr_overflow');
    }
    return row;
  });
}
