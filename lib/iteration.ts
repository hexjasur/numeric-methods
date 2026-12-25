import { InputError } from '@/lib/errors';
import { bracket } from '@/lib/root-problem';
import { derivativeOf, type Formula } from '@/lib/tex';

export interface IterationStep {
  iteration: number;
  x: number;
  fx: number;
  /** x − f(x)/M; the last step is only a check, so it has no next value. */
  next: number | null;
}

export interface IterationResult {
  formula: Formula;
  /** Symbolic f′, or null when it had to be replaced by a finite difference. */
  derivative: Formula | null;
  a: number;
  b: number;
  fa: number;
  fb: number;
  epsilon: number;
  slopeA: number;
  slopeB: number;
  /** Has the sign of f′ and is larger than |f′| at both ends. */
  M: number;
  /** |φ′| = |1 − f′/M| at a and b. */
  phiA: number;
  phiB: number;
  root: number;
  steps: IterationStep[];
}

const MAX_ITERATIONS = 200;

/** Fixed-point iteration x = φ(x) with φ(x) = x − f(x)/M. */
export function calculateIteration(
  expression: string,
  aInput: string,
  bInput: string,
  epsilonInput: string,
): IterationResult {
  const { f, endpoint, ...base } = bracket(expression, aInput, bInput, epsilonInput);
  const { a, b, fa, fb, formula, epsilon } = base;
  const derivative = derivativeOf(formula);
  const slope = (x: number) => {
    const exact = derivative?.value({ x });
    if (exact !== undefined && Number.isFinite(exact)) return exact;
    const h = 1e-6 * Math.max(1, Math.abs(x));
    return (f(x + h) - f(x - h)) / (2 * h);
  };
  const [slopeA, slopeB] = [slope(a), slope(b)];
  const size = Math.ceil(Math.max(Math.abs(slopeA), Math.abs(slopeB))) + 1;
  const M = fb > fa ? size : -size;
  const common = {
    ...base,
    derivative,
    slopeA,
    slopeB,
    M,
    phiA: Math.abs(1 - slopeA / M),
    phiB: Math.abs(1 - slopeB / M),
  };
  if (endpoint !== null) return { ...common, root: endpoint, steps: [] };

  const steps: IterationStep[] = [];
  let x = b;
  for (let iteration = 0; iteration <= MAX_ITERATIONS; iteration += 1) {
    const fx = f(x);
    const next = Math.abs(fx) <= epsilon ? null : x - fx / M;
    steps.push({ iteration, x, fx, next });
    if (next === null) return { ...common, root: x, steps };
    x = next;
  }
  throw new InputError('errors.no_convergence', { max: MAX_ITERATIONS });
}
