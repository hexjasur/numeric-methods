import { solveDegenerate, type DegenerateResult } from '@/lib/degenerate-kernel';
import { parseFunction, parseInteger, parseReal } from '@/lib/input';
import { solveLinearSystem, type LinearSolution } from '@/lib/linear-system';
import { parseInterval, solveSuccessive, type SuccessiveInput, type SuccessiveResult } from '@/lib/successive';

// Fredholm equation of the second kind: u(x) = f(x) + λ∫K(x, s)u(s)ds, s from a to b.

export const FREDHOLM_METHODS = ['degenerate', 'iteration', 'quadrature'] as const;
export type FredholmMethodId = (typeof FREDHOLM_METHODS)[number];
export const QUADRATURE_RULES = ['trapezoid', 'simpson'] as const;
export type QuadratureRule = (typeof QUADRATURE_RULES)[number];

export interface FredholmInput extends SuccessiveInput {
  method: FredholmMethodId;
  /** Taylor terms of the kernel. */
  terms: string;
  rule: QuadratureRule;
  /** Number of intervals of the quadrature formula. */
  n: string;
}

export interface QuadratureResult {
  a: number;
  b: number;
  lambda: number;
  h: number;
  n: number;
  /** True when an odd n was raised for Simpson's formula. */
  madeEven: boolean;
  rule: QuadratureRule;
  xs: number[];
  weights: number[];
  kernel: number[][];
  f: number[];
  matrix: number[][];
  system: LinearSolution;
  /** Interpolation formula that gives u between the nodes. */
  u: (x: number) => number;
  /** Largest difference in the nodes from the solution with half the step. */
  refinement: number;
  exact: ((x: number) => number) | null;
}

export type FredholmResult =
  | { method: 'degenerate'; data: DegenerateResult }
  | { method: 'iteration'; data: SuccessiveResult }
  | { method: 'quadrature'; data: QuadratureResult };

const ruleWeights = (rule: QuadratureRule, n: number, h: number) =>
  Array.from({ length: n + 1 }, (_, j) => {
    const end = j === 0 || j === n;
    if (rule === 'trapezoid') return end ? h / 2 : h;
    return (h / 3) * (end ? 1 : j % 2 ? 4 : 2);
  });

function solveQuadrature(input: FredholmInput): QuadratureResult {
  const { a, b } = parseInterval(input);
  const lambda = parseReal(input.lambda, 'λ');
  const typed = parseInteger(input.n, 'n', 1, 12);
  const { rule } = input;
  const madeEven = rule === 'simpson' && typed % 2 === 1;
  const n = madeEven ? typed + 1 : typed;
  const kernelAt = parseFunction(input.kernel, 'K(x, s)');
  const free = parseFunction(input.f, 'f(x)');

  const solve = (count: number) => {
    const h = (b - a) / count;
    const xs = Array.from({ length: count + 1 }, (_, i) => a + i * h);
    const weights = ruleWeights(rule, count, h);
    const kernel = xs.map((x) => xs.map((s) => kernelAt({ x, s })));
    const f = xs.map((x) => free({ x }));
    const matrix = kernel.map((row, i) =>
      row.map((value, j) => (i === j ? 1 : 0) - lambda * weights[j] * value),
    );
    return { h, xs, weights, kernel, f, matrix, system: solveLinearSystem(matrix, f) };
  };
  const main = solve(n);
  const fine = solve(2 * n).system.x;
  const solution = input.exact.trim() ? parseFunction(input.exact, 'u(x)') : null;
  return {
    a, b, lambda, n, madeEven, rule, ...main,
    u: (x) =>
      main.xs.reduce(
        (sum, s, j) => sum + lambda * main.weights[j] * kernelAt({ x, s }) * main.system.x[j],
        free({ x }),
      ),
    refinement: Math.max(...main.system.x.map((value, i) => Math.abs(value - fine[2 * i]))),
    exact: solution && ((x) => solution({ x })),
  };
}

export function solveFredholm(input: FredholmInput): FredholmResult {
  if (input.method === 'degenerate') return { method: 'degenerate', data: solveDegenerate(input) };
  if (input.method === 'iteration') return { method: 'iteration', data: solveSuccessive('fredholm', input) };
  return { method: 'quadrature', data: solveQuadrature(input) };
}

export const EMPTY_FREDHOLM_INPUT: FredholmInput = {
  method: 'degenerate', f: '', kernel: '', lambda: '1', a: '0', b: '1',
  terms: '3', u0: '', epsilon: '0.001', rule: 'simpson', n: '2', exact: '',
};

/** Variant 10 of the course tasks. A shorter list is counted again from its first problem. */
export const FREDHOLM_PRESETS: Array<{ method: FredholmMethodId; task: number; input: FredholmInput }> = [
  {
    method: 'degenerate',
    task: 10,
    input: { ...EMPTY_FREDHOLM_INPUT, f: 'sin(x)', kernel: '2 - 1/(1 - x*s)' },
  },
  {
    method: 'iteration',
    task: 4,
    input: {
      ...EMPTY_FREDHOLM_INPUT, method: 'iteration', f: '5/6*x', kernel: 'x*s', lambda: '1/2', u0: '0', exact: 'x',
    },
  },
  {
    method: 'quadrature',
    task: 2,
    input: {
      ...EMPTY_FREDHOLM_INPUT, method: 'quadrature', f: 'cos(pi*x)', kernel: '1/(4 + tan(x + s))', lambda: '-1', b: '0.5',
    },
  },
];
