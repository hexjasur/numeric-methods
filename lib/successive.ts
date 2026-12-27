import { InputError } from '@/lib/errors';
import {
  add,
  degree,
  evaluate,
  inS,
  integrateS,
  multiply,
  negate,
  parseExactPolynomial,
  parseFrac,
  substituteS,
  type ExactPolynomial,
  type Frac,
} from '@/lib/exact-polynomial';
import { parseFunction, parseReal } from '@/lib/input';
import { parsePositive } from '@/lib/pde-grid';

// Successive approximations for a linear integral equation of the second kind:
//   u(x) = f(x) + λ∫K(x, s)u(s)ds
// The upper limit is b for a Fredholm equation and x for a Volterra equation.

export interface IntegralInput {
  f: string;
  kernel: string;
  lambda: string;
  a: string;
  b: string;
}
export interface SuccessiveInput extends IntegralInput {
  /** Empty: the free term f is taken. */
  u0: string;
  epsilon: string;
  exact: string;
}
export type EquationKind = 'fredholm' | 'volterra';

/** Written out exactly while everything is a polynomial. */
export interface ExactIteration {
  /** K(x, s)·uₖ₋₁(s) */
  integrand: ExactPolynomial;
  /** Its antiderivative with respect to s. */
  antiderivative: ExactPolynomial;
  /** The definite integral, without λ. */
  integral: ExactPolynomial;
  u: ExactPolynomial;
}

/** Trapezoid sums in the nodes, used for every other kernel and free term. */
export interface GridIteration {
  /** Weight × K(xᵢ, sⱼ) × uₖ₋₁(sⱼ) */
  products: number[][];
}

export interface Iteration {
  k: number;
  /** uₖ in the nodes. */
  values: number[];
  /** max|uₖ − uₖ₋₁| */
  delta: number;
  done: boolean;
  exact: ExactIteration | null;
  grid: GridIteration | null;
}

export interface SuccessiveResult {
  kind: EquationKind;
  a: number;
  b: number;
  lambda: number;
  epsilon: number;
  h: number;
  xs: number[];
  f: number[];
  start: number[];
  startExact: ExactPolynomial | null;
  /** u₀ as it was typed, or f when the field is empty. */
  startSource: string;
  iterations: Iteration[];
  /** |λ|·max∫|K(x, s)|ds, the rate of convergence of a Fredholm equation. */
  rate: number;
  exact: number[] | null;
  /** max|uₖ − u| of the last iteration when the exact solution is known. */
  error: number | null;
}

const INTERVALS = 20;
const MAX_ITERATIONS = 60;
/** A polynomial of a higher degree is neither readable nor fast. */
const MAX_POLYNOMIAL_DEGREE = 80;

export function parseInterval(input: Pick<IntegralInput, 'a' | 'b'>) {
  const a = parseReal(input.a, 'a');
  const b = parseReal(input.b, 'b');
  if (b <= a) throw new InputError('errors.order');
  return { a, b };
}

const maxDifference = (p: number[], q: number[]) =>
  p.reduce((max, value, i) => Math.max(max, Math.abs(value - q[i])), 0);

export function solveSuccessive(kind: EquationKind, input: SuccessiveInput): SuccessiveResult {
  const { a, b } = parseInterval(input);
  const lambda = parseReal(input.lambda, 'λ');
  const epsilon = parsePositive(input.epsilon, 'ε');
  const startSource = input.u0.trim() || input.f;
  const kernel = parseFunction(input.kernel, 'K(x, s)');
  const free = parseFunction(input.f, 'f(x)');
  const first = parseFunction(startSource, 'u₀(x)');

  const h = (b - a) / INTERVALS;
  const xs = Array.from({ length: INTERVALS + 1 }, (_, i) => a + i * h);
  const f = xs.map((x) => free({ x }));
  const start = xs.map((x) => first({ x }));
  // For Volterra only s ≤ x matters: the kernel need not exist above the diagonal
  const last = (i: number) => (kind === 'volterra' ? i : INTERVALS);
  const K = xs.map((x, i) => xs.slice(0, last(i) + 1).map((s) => kernel({ x, s })));
  const weight = (i: number, j: number) => (last(i) === 0 ? 0 : j === 0 || j === last(i) ? h / 2 : h);
  const rate = Math.abs(lambda) * Math.max(...K.map((row, i) => row.reduce((sum, value, j) => sum + weight(i, j) * Math.abs(value), 0)));

  const symbolic = exactData(kind, input, startSource);
  const iterations: Iteration[] = [];
  let previous = start;
  let previousExact = symbolic?.start ?? null;
  for (let k = 1; k <= MAX_ITERATIONS; k += 1) {
    let values: number[];
    let exact: ExactIteration | null = null;
    let grid: GridIteration | null = null;
    if (symbolic && previousExact) {
      exact = symbolic.next(previousExact);
      if (degree(exact.u) > MAX_POLYNOMIAL_DEGREE) throw new InputError('errors.int_no_convergence', { max: k });
      const { u } = exact;
      values = xs.map((x) => evaluate(u, x));
      previousExact = u;
    } else {
      const known = previous;
      const products = K.map((row, i) => row.map((value, j) => weight(i, j) * value * known[j]));
      grid = { products };
      values = products.map((row, i) => f[i] + lambda * row.reduce((sum, value) => sum + value, 0));
    }
    const delta = maxDifference(values, previous);
    if (!Number.isFinite(delta) || delta > 1e9) throw new InputError('errors.int_diverges');
    const done = delta < epsilon;
    iterations.push({ k, values, delta, done, exact, grid });
    if (done) break;
    previous = values;
  }
  const end = iterations[iterations.length - 1];
  if (!end.done) throw new InputError('errors.int_no_convergence', { max: MAX_ITERATIONS });

  const solution = input.exact.trim() ? parseFunction(input.exact, 'u(x)') : null;
  const exact = solution && xs.map((x) => solution({ x }));
  return {
    kind, a, b, lambda, epsilon, h, xs, f, start, startSource, iterations, rate, exact,
    startExact: symbolic?.start ?? null,
    error: exact && maxDifference(end.values, exact),
  };
}

function exactData(kind: EquationKind, input: SuccessiveInput, startSource: string) {
  const [f, K, start] = [input.f, input.kernel, startSource].map(parseExactPolynomial);
  const [lambda, a, b] = [input.lambda, input.a, input.b].map(parseFrac);
  if (!f || !K || !start || !lambda || !a || !b) return null;
  const factor: ExactPolynomial = [{ i: 0, j: 0, c: lambda }];
  const upper: Frac | 'x' = kind === 'volterra' ? 'x' : b;
  return {
    start,
    next(u: ExactPolynomial): ExactIteration {
      const integrand = multiply(K, inS(u));
      const antiderivative = integrateS(integrand);
      const integral = add(substituteS(antiderivative, upper), negate(substituteS(antiderivative, a)));
      return { integrand, antiderivative, integral, u: add(f, multiply(factor, integral)) };
    },
  };
}
