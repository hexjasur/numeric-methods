import { InputError } from '@/lib/errors';
import { parseFunction, parseReal } from '@/lib/input';
import { derivativeOf, formulaOf, type Formula } from '@/lib/tex';

export type NewtonEndpoint = 'a' | 'b';

export interface NewtonStep {
  iteration: number;
  x: number;
  fx: number;
  derivative: number;
  nextX: number;
  delta: number;
  done: boolean;
}

export interface NewtonResult {
  formula: Formula;
  /** Symbolic f′ and f″; null when they had to be replaced by finite differences. */
  first: Formula | null;
  second: Formula | null;
  a: number;
  b: number;
  epsilon: number;
  fa: number;
  fb: number;
  secondAtA: number;
  start: NewtonEndpoint;
  exactEndpoint: NewtonEndpoint | null;
  root: number;
  residual: number;
  steps: NewtonStep[];
}

const MAX_ITERATIONS = 100;

export function calculateNewton(
  expression: string,
  aInput: string,
  bInput: string,
  epsilonInput: string,
): NewtonResult {
  const a = parseReal(aInput, 'a');
  const b = parseReal(bInput, 'b');
  const epsilon = parseReal(epsilonInput, 'ε');
  if (a >= b || epsilon <= 0) throw new InputError('errors.nwt_params');

  const evaluate = parseFunction(expression, 'f(x)');
  const f = (x: number) => evaluate({ x });
  const formula = formulaOf(expression);
  const first = derivativeOf(formula);
  const second = first && derivativeOf(first);

  // Exact derivative when Math.js knows the rule, central difference otherwise
  const derivative = (x: number) => {
    const exact = first?.value({ x });
    if (exact !== undefined && Number.isFinite(exact)) return exact;
    const h = 1e-6 * Math.max(1, Math.abs(x));
    return (f(x + h) - f(x - h)) / (2 * h);
  };
  const secondDerivative = (x: number) => {
    const exact = second?.value({ x });
    if (exact !== undefined && Number.isFinite(exact)) return exact;
    const h = 1e-4 * Math.max(1, Math.abs(x));
    return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
  };

  const fa = f(a);
  const fb = f(b);
  const base = { formula, first, second, a, b, epsilon, fa, fb };
  if (fa === 0 || fb === 0) {
    const endpoint = fa === 0 ? 'a' : 'b';
    return {
      ...base,
      secondAtA: 0,
      start: endpoint,
      exactEndpoint: endpoint,
      root: fa === 0 ? a : b,
      residual: 0,
      steps: [],
    };
  }

  // Start from the end where f·f″ > 0: there the tangent cannot jump over the root
  const secondAtA = secondDerivative(a);
  const start: NewtonEndpoint = fa * secondAtA > 0 ? 'a' : 'b';
  const steps: NewtonStep[] = [];
  let x = start === 'a' ? a : b;
  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const fx = f(x);
    const slope = derivative(x);
    if (!Number.isFinite(slope) || Math.abs(slope) < 1e-10) {
      throw new InputError('errors.nwt_deriv_zero', { iter: iteration });
    }
    const nextX = x - fx / slope;
    const delta = Math.abs(nextX - x);
    const done = delta < epsilon;
    steps.push({ iteration, x, fx, derivative: slope, nextX, delta, done });
    if (done) {
      return {
        ...base,
        secondAtA,
        start,
        exactEndpoint: null,
        root: nextX,
        residual: f(nextX),
        steps,
      };
    }
    x = nextX;
  }
  throw new InputError('errors.nwt_no_root', { max: MAX_ITERATIONS });
}
