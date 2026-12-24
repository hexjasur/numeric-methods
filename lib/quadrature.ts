import { InputError } from '@/lib/errors';
import { parseFunction, parseInteger, parseReal } from '@/lib/input';
import { formulaOf, num, type Formula } from '@/lib/tex';

// Rectangle, trapezoid and Simpson rules share one grid, one parser and one reference value.

export interface QuadratureInput {
  expression: string;
  a: string;
  b: string;
  n: string;
}

export interface QuadratureNode {
  i: number;
  x: number;
  y: number;
}

export interface Quadrature {
  a: number;
  b: number;
  n: number;
  h: number;
  nodes: QuadratureNode[];
  formula: Formula;
  /** ∫ₐᵇ f(x) dx in LaTeX */
  integralTex: string;
  /** Sum of the inner values y₁ … yₙ₋₁ */
  inner: number;
  /** Simpson rule on a very fine grid, used only to estimate the error. */
  reference: number;
}

export const MAX_INTERVALS = 1000;
export const REFERENCE_INTERVALS = 10_000;

/** `0.5*x dx`, `dx/(1+x)` and plain `0.5*x` all mean the same integrand. */
export function integrand(expression: string): string {
  return expression.replace(/\s*\*?\s*\bdx\s*$/i, '').replace(/\bdx\b/gi, '1');
}

function reference(f: (x: number) => number, a: number, b: number): number {
  const h = (b - a) / REFERENCE_INTERVALS;
  let sum = f(a) + f(b);
  for (let i = 1; i < REFERENCE_INTERVALS; i += 1) sum += (i % 2 ? 4 : 2) * f(a + i * h);
  return (sum * h) / 3;
}

export function prepareQuadrature(input: QuadratureInput, even = false): Quadrature {
  const a = parseReal(input.a, 'a');
  const b = parseReal(input.b, 'b');
  if (a >= b) throw new InputError('errors.order');
  const requested = parseInteger(input.n, 'n', 1, MAX_INTERVALS);
  const n = even ? requested + (requested % 2) : requested;
  const source = integrand(input.expression);
  const evaluate = parseFunction(source, 'f(x)');
  const f = (x: number) => evaluate({ x });
  const h = (b - a) / n;
  const nodes = Array.from({ length: n + 1 }, (_, i) => {
    const x = i === n ? b : a + i * h;
    return { i, x, y: f(x) };
  });
  const formula = formulaOf(source);
  const needsBrackets = 'op' in formula.node && ['+', '-'].includes(String(formula.node.op));
  let estimate: number;
  try {
    estimate = reference(f, a, b);
  } catch {
    // A pole between two nodes: the rule still has a value, the error estimate does not
    estimate = Number.NaN;
  }
  return {
    a,
    b,
    n,
    h,
    nodes,
    formula,
    integralTex: `\\int_{${num(a)}}^{${num(b)}} ${needsBrackets ? `\\left(${formula.tex}\\right)` : formula.tex}\\,dx`,
    inner: nodes.slice(1, -1).reduce((sum, node) => sum + node.y, 0),
    reference: estimate,
  };
}

export interface RectangleResult extends Quadrature {
  left: number;
  right: number;
  mean: number;
  trapezoid: number;
}

export function solveRectangle(input: QuadratureInput): RectangleResult {
  const q = prepareQuadrature(input);
  const left = q.h * (q.nodes[0].y + q.inner);
  const right = q.h * (q.inner + q.nodes[q.n].y);
  // The mean of the left and right sums is the trapezoid rule
  return { ...q, left, right, mean: (left + right) / 2, trapezoid: (left + right) / 2 };
}

export interface TrapezoidResult extends Quadrature {
  areas: number[];
  integral: number;
}

export function solveTrapezoid(input: QuadratureInput): TrapezoidResult {
  const q = prepareQuadrature(input);
  const areas = q.nodes.slice(1).map((node, i) => (q.h * (q.nodes[i].y + node.y)) / 2);
  return { ...q, areas, integral: areas.reduce((sum, area) => sum + area, 0) };
}

export type SimpsonKind = 'end' | 'odd' | 'even';

export interface SimpsonResult extends Quadrature {
  ends: number;
  odd: number;
  even: number;
  integral: number;
}

export const SIMPSON_WEIGHT: Record<SimpsonKind, number> = { end: 1, odd: 4, even: 2 };

export function simpsonKind(i: number, n: number): SimpsonKind {
  if (i === 0 || i === n) return 'end';
  return i % 2 ? 'odd' : 'even';
}

export function solveSimpson(input: QuadratureInput): SimpsonResult {
  const q = prepareQuadrature(input, true);
  const sums = { end: 0, odd: 0, even: 0 };
  q.nodes.forEach(({ i, y }) => (sums[simpsonKind(i, q.n)] += y));
  return {
    ...q,
    ends: sums.end,
    odd: sums.odd,
    even: sums.even,
    integral: (q.h / 3) * (sums.end + 4 * sums.odd + 2 * sums.even),
  };
}
