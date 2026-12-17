import { compileMath } from '@/lib/math';

/** One slope evaluation inside a step: where f was evaluated and what it returned. */
export interface RK4Stage {
  label: 'k0' | 'k1' | 'k2' | 'k3';
  /** Argument x at which f was evaluated. */
  x: number;
  /** Argument y at which f was evaluated. */
  y: number;
  /** Value of f(x, y) at this stage. The increment is k = h * slope. */
  slope: number;
}

export interface RK4Result {
  step: number;
  x: number;
  y: number;
  /** Actual step size used for this row (the last step may be shorter than h). */
  h: number;
  k0: number;
  k1: number;
  k2: number;
  k3: number;
  /** Four stages that produced k0..k3. Empty on the final row, where no step is taken. */
  stages: RK4Stage[];
}

export interface RK4Options {
  x0: number;
  y0: number;
  xEnd: number;
  h: number;
}

export function calculateRK4(expression: string, { x0, y0, xEnd, h }: RK4Options): RK4Result[] {
  if (![x0, y0, xEnd, h].every(Number.isFinite)) {
    throw new Error('Parameters must be finite numbers.');
  }
  if (h <= 0 || xEnd <= x0) {
    throw new Error('The step must be positive and the interval must increase.');
  }
  const compiled = compileMath(expression);
  if (!compiled) {
    throw new Error('Check the expression syntax.');
  }
  const evaluate = (x: number, y: number): number => {
    const value = compiled.evaluate({ x, y });
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error('The expression must return a finite real number.');
    }
    return value;
  };

  const stepCount = Math.ceil((xEnd - x0) / h - 1e-12);
  if (stepCount > 5000) {
    throw new Error('Choose a larger step or a shorter interval (maximum 5,000 steps).');
  }

  const results: RK4Result[] = [];
  let x = x0;
  let y = y0;

  for (let i = 0; i <= stepCount; i += 1) {
    const stepSize = Math.min(h, xEnd - x);
    let k0 = 0;
    let k1 = 0;
    let k2 = 0;
    let k3 = 0;
    const stages: RK4Stage[] = [];

    if (i < stepCount && stepSize > 0) {
      const xMid = x + stepSize / 2;

      const s0 = evaluate(x, y);
      k0 = stepSize * s0;
      stages.push({ label: 'k0', x, y, slope: s0 });

      const s1 = evaluate(xMid, y + k0 / 2);
      k1 = stepSize * s1;
      stages.push({ label: 'k1', x: xMid, y: y + k0 / 2, slope: s1 });

      const s2 = evaluate(xMid, y + k1 / 2);
      k2 = stepSize * s2;
      stages.push({ label: 'k2', x: xMid, y: y + k1 / 2, slope: s2 });

      const s3 = evaluate(x + stepSize, y + k2);
      k3 = stepSize * s3;
      stages.push({ label: 'k3', x: x + stepSize, y: y + k2, slope: s3 });
    }

    if (![y, k0, k1, k2, k3].every(Number.isFinite)) {
      throw new Error('The calculation produced a non-finite value.');
    }

    results.push({
      step: i,
      x: Number(x.toFixed(8)),
      y: Number(y.toFixed(10)),
      h: Number(stepSize.toFixed(10)),
      k0: Number(k0.toFixed(10)),
      k1: Number(k1.toFixed(10)),
      k2: Number(k2.toFixed(10)),
      k3: Number(k3.toFixed(10)),
      stages,
    });

    if (i < stepCount) {
      y += (k0 + 2 * k1 + 2 * k2 + k3) / 6;
      x = Math.min(x0 + (i + 1) * h, xEnd);
    }
  }

  return results;
}
