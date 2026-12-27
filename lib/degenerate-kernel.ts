import type { MathNode } from 'mathjs';
import {
  antiderivative,
  elementaryOf,
  elementaryTex,
  elementaryValue,
  multiplyElementary,
  polynomialPart,
  type Elementary,
} from '@/lib/elementary';
import { InputError } from '@/lib/errors';
import { exactPolynomialOf, fracValue } from '@/lib/exact-polynomial';
import { parseFunction, parseInteger, parseReal } from '@/lib/input';
import { solveLinearSystem, type LinearSolution } from '@/lib/linear-system';
import { math, normalizeExpression } from '@/lib/math';
import { polyAdd, type Polynomial } from '@/lib/polynomial';
import { SERIES_ORDER, seriesOf } from '@/lib/power-series';
import { parseInterval, type IntegralInput } from '@/lib/successive';
import { formulaOf, joinSigned, nodeTerm } from '@/lib/tex';

// Replacing the kernel by a degenerate one: K(x, s) ≈ Σ αᵢ(x)βᵢ(s). The solution is then
// u(x) = f(x) + λΣCᵢαᵢ(x) and the numbers Cᵢ come from a system of linear equations.

/** Function of one variable that can be written with x or with s. */
export interface Factor {
  tex: (variable: 'x' | 's') => string;
  /** Safe to put next to another factor without brackets. */
  atomic: boolean;
  value: (at: number) => number;
  elementary: Elementary | null;
}

export interface KernelTerm {
  alpha: Factor;
  beta: Factor;
}

export interface KernelIntegral {
  /** Row of the system; `col` is null for the free term. */
  row: number;
  col: number | null;
  left: Factor;
  right: Factor;
  value: number;
  antiderivative: Elementary | null;
}

export interface TaylorPart {
  /** Part of the kernel that had to be expanded. */
  tex: string;
  /** The terms that were kept, as [coefficient, power of x, power of s]. */
  kept: Array<[value: number, i: number, j: number]>;
}

export interface DegenerateResult {
  a: number;
  b: number;
  lambda: number;
  f: Factor;
  terms: KernelTerm[];
  taylor: TaylorPart | null;
  integrals: KernelIntegral[];
  matrix: number[][];
  rhs: number[];
  system: LinearSolution;
  u: (x: number) => number;
  /** Polynomial λΣCᵢαᵢ(x) when every αᵢ is a polynomial. */
  correction: Polynomial | null;
  /** Largest |K − Kₙ| on a grid. Infinity when the kernel itself is not bounded. */
  kernelError: number;
  /** Difference from the solution with one more Taylor term. */
  nextDifference: number | null;
  /** max|u − f − λ∫K(x, s)u(s)ds| with the original kernel, null for an unbounded one. */
  residual: number | null;
  exact: ((x: number) => number) | null;
}

export interface DegenerateInput extends IntegralInput {
  /** Number of Taylor terms. */
  terms: string;
  exact: string;
}

interface Parts {
  args?: MathNode[];
  content?: MathNode;
  op?: string;
  name?: string;
}
const partsOf = (node: MathNode) => node as MathNode & Parts;

const unwrap = (node: MathNode): MathNode => {
  const { content } = partsOf(node);
  return node.type === 'ParenthesisNode' && content ? unwrap(content) : node;
};
const minus = (node: MathNode) => {
  const { op } = partsOf(node);
  return math.parse(op === '+' || op === '-' ? `-(${node.toString()})` : `-${node.toString()}`);
};
const uses = (node: MathNode, variable: string) =>
  node.filter((child) => child.type === 'SymbolNode' && partsOf(child).name === variable).length > 0;

/** a − (b + c) → a, −b, −c */
function summands(node: MathNode, sign: 1 | -1 = 1): MathNode[] {
  const inner = unwrap(node);
  const { op, args = [] } = partsOf(inner);
  if (op === '+' && args.length === 2) return args.flatMap((arg) => summands(arg, sign));
  if (op === '-' && args.length === 2) {
    return [...summands(args[0], sign), ...summands(args[1], sign === 1 ? -1 : 1)];
  }
  if (op === '-' && args.length === 1) return summands(args[0], sign === 1 ? -1 : 1);
  return [sign === 1 ? inner : minus(inner)];
}

/** Splits a product into factors with x and factors with s, or null when a factor has both. */
function separated(node: MathNode): { alpha: string; beta: string } | null {
  const alpha: string[] = [];
  const beta: string[] = [];
  const visit = (part: MathNode, inverse: boolean): boolean => {
    const inner = unwrap(part);
    const { op, args = [] } = partsOf(inner);
    if (op === '*' ) return args.every((arg) => visit(arg, inverse));
    if (op === '/') return visit(args[0], inverse) && visit(args[1], !inverse);
    if (op === '-' && args.length === 1) {
      alpha.push('(-1)');
      return visit(args[0], inverse);
    }
    if (uses(inner, 'x') && uses(inner, 's')) return false;
    const source = `(${inner.toString()})`;
    (uses(inner, 's') ? beta : alpha).push(inverse ? `(1/${source})` : source);
    return true;
  };
  return visit(node, false) ? { alpha: alpha.join('*') || '1', beta: beta.join('*') || '1' } : null;
}

const rename = (node: MathNode, to: string) =>
  node.transform((child) =>
    child.type === 'SymbolNode' && ['x', 's'].includes(partsOf(child).name ?? '') ? math.parse(to) : child,
  );

function expressionFactor(source: string, label: string): Factor {
  const parsed = math.parse(normalizeExpression(source));
  const simple = source.includes('(-1)') || source.includes('(1/') || source.startsWith('(') ? math.simplify(parsed) : parsed;
  const node = rename(simple, 'x');
  const evaluateAt = parseFunction(node.toString(), label);
  const elementary = elementaryOf(node, 'x');
  return {
    tex: (variable) => (elementary ? elementaryTex(elementary, variable) : nodeTerm(rename(node, variable)).tex),
    atomic: elementary ? isAtomic(elementary) : nodeTerm(node).atomic,
    value: (x) => evaluateAt({ x }),
    elementary,
  };
}

const isAtomic = (e: Elementary) => e.length === 1 && e[0].p.filter((value) => value !== 0).length === 1;

function polynomialFactor(p: Polynomial): Factor {
  const elementary = polynomialPart(p);
  return {
    tex: (variable) => elementaryTex(elementary, variable),
    atomic: isAtomic(elementary),
    value: (at) => elementaryValue(elementary, at),
    elementary,
  };
}

const monomial = (k: number): Polynomial => Array.from({ length: k + 1 }, (_, i) => (i === k ? 1 : 0));

/** Kₙ(x, s): what can be separated stays as it is, the rest is replaced by n Taylor terms. */
function degenerate(source: string, count: number): { terms: KernelTerm[]; taylor: TaylorPart | null } {
  const powers = new Map<number, Polynomial>();
  const addPower = (j: number, p: Polynomial) => powers.set(j, polyAdd(powers.get(j) ?? [0], p));
  const typed: KernelTerm[] = [];
  const mixed: string[] = [];
  for (const node of summands(math.parse(normalizeExpression(source)))) {
    const polynomial = exactPolynomialOf(node);
    const product = polynomial ? null : separated(node);
    if (polynomial) {
      for (const { i, j, c } of polynomial) addPower(j, monomial(i).map((value) => value * fracValue(c)));
    } else if (product) {
      typed.push({
        alpha: expressionFactor(product.alpha, 'K(x, s)'),
        beta: expressionFactor(product.beta, 'K(x, s)'),
      });
    } else mixed.push(node.toString());
  }

  let taylor: TaylorPart | null = null;
  if (mixed.length > 0) {
    const node = math.parse(mixed.map((item) => `(${item})`).join(' + '));
    const series = seriesOf(node);
    if (!series) throw new InputError('errors.kernel_series');
    const kept: TaylorPart['kept'] = [];
    let found = 0;
    for (let j = 0; j <= SERIES_ORDER && found < count; j += 1) {
      const column = series
        .map((row, i) => [row[j], i] as const)
        .filter(([value]) => Math.abs(value) > 1e-15)
        .slice(0, count);
      if (column.length === 0) continue;
      found += 1;
      for (const [value, i] of column) {
        kept.push([value, i, j]);
        addPower(j, monomial(i).map((item) => item * value));
      }
    }
    taylor = { tex: joinSigned(mixed.map((item) => formulaOf(item).tex)), kept };
  }
  const terms = [
    ...[...powers.entries()]
      .sort(([p], [q]) => p - q)
      .filter(([, p]) => p.some((value) => Math.abs(value) > 1e-15))
      .map(([j, p]) => ({ alpha: polynomialFactor(p), beta: polynomialFactor(monomial(j)) })),
    ...typed,
  ];
  if (terms.length === 0) throw new InputError('errors.kernel_zero');
  return { terms, taylor };
}

const GAUSS = [
  [0, 128 / 225],
  [Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, (322 + 13 * Math.sqrt(70)) / 900],
  [Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, (322 - 13 * Math.sqrt(70)) / 900],
];

/** Composite five-point Gauss rule: the ends of the interval are never touched. */
export function integrate(fn: (s: number) => number, a: number, b: number, parts = 40): number {
  const half = (b - a) / parts / 2;
  let sum = 0;
  for (let k = 0; k < parts; k += 1) {
    const middle = a + (2 * k + 1) * half;
    for (const [node, weight] of GAUSS) {
      sum += weight * half * (node === 0 ? fn(middle) : fn(middle - node * half) + fn(middle + node * half));
    }
  }
  return sum;
}

function solveFor(terms: KernelTerm[], f: Factor, lambda: number, a: number, b: number) {
  const integral = (row: number, col: number | null): KernelIntegral => {
    const left = terms[row].beta;
    const right = col === null ? f : terms[col].alpha;
    const product =
      left.elementary && right.elementary && multiplyElementary(left.elementary, right.elementary);
    const primitive = product && antiderivative(product);
    const value = primitive
      ? elementaryValue(primitive, b) - elementaryValue(primitive, a)
      : integrate((s) => left.value(s) * right.value(s), a, b);
    return { row, col, left, right, value, antiderivative: primitive };
  };
  const integrals = terms.flatMap((_, row) => [...terms.map((__, col) => integral(row, col)), integral(row, null)]);
  const matrix = terms.map((_, row) =>
    integrals
      .filter((item) => item.row === row && item.col !== null)
      .map((item) => (item.row === item.col ? 1 : 0) - lambda * item.value),
  );
  const rhs = integrals.filter((item) => item.col === null).map((item) => item.value);
  let system: LinearSolution;
  try {
    system = solveLinearSystem(matrix, rhs);
  } catch {
    throw new InputError('errors.int_characteristic');
  }
  const u = (x: number) =>
    terms.reduce((sum, { alpha }, i) => sum + lambda * system.x[i] * alpha.value(x), f.value(x));
  return { integrals, matrix, rhs, system, u };
}

const SAMPLES = 20;

export function solveDegenerate(input: DegenerateInput): DegenerateResult {
  const { a, b } = parseInterval(input);
  const lambda = parseReal(input.lambda, 'λ');
  const count = parseInteger(input.terms, 'n', 1, 6);
  // Reports a kernel that cannot be read before it is taken apart
  const kernel = parseFunction(input.kernel, 'K(x, s)');
  parseFunction(input.f, 'f(x)')({ x: a });
  const f = expressionFactor(input.f, 'f(x)');
  const { terms, taylor } = degenerate(input.kernel, count);
  const solved = solveFor(terms, f, lambda, a, b);
  const { u, system } = solved;

  const points = Array.from({ length: SAMPLES + 1 }, (_, i) => a + ((b - a) * i) / SAMPLES);
  let kernelError = 0;
  for (const x of points) {
    for (const s of points) {
      let value: number;
      try {
        value = kernel({ x, s });
      } catch {
        value = Infinity;
      }
      const approximate = terms.reduce((sum, { alpha, beta }) => sum + alpha.value(x) * beta.value(s), 0);
      kernelError = Math.max(kernelError, Math.abs(value - approximate));
    }
  }

  let following: ((x: number) => number) | null = null;
  try {
    if (taylor) following = solveFor(degenerate(input.kernel, count + 1).terms, f, lambda, a, b).u;
  } catch {
    // One more term may give a kernel without a unique solution; then there is nothing to compare
  }
  const next = following;
  const polynomials = terms.map(({ alpha }) => alpha.elementary);
  const correction = polynomials.reduce<Polynomial | null>((sum, e, i) => {
    if (!sum || !e || e.some(({ kind }) => kind !== '1')) return null;
    return polyAdd(sum, e[0]?.p ?? [0], lambda * system.x[i]);
  }, [0]);
  const solution = input.exact.trim() ? parseFunction(input.exact, 'u(x)') : null;

  return {
    a, b, lambda, f, terms, taylor, ...solved, correction, kernelError,
    nextDifference: next && Math.max(...points.map((x) => Math.abs(next(x) - u(x)))),
    residual: Number.isFinite(kernelError)
      ? Math.max(
          ...points.map((x) =>
            Math.abs(u(x) - f.value(x) - lambda * integrate((s) => kernel({ x, s }) * u(s), a, b)),
          ),
        )
      : null,
    exact: solution && ((x) => solution({ x })),
  };
}

