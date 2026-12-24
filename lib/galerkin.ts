import type { MathNode } from 'mathjs';
import {
  boundaryValues,
  linearWith,
  parseBoundary,
  polynomialBoundary,
  type BoundaryConditions,
  type BoundaryInput,
} from '@/lib/boundary';
import { InputError } from '@/lib/errors';
import { formatTrimmed } from '@/lib/format';
import { solveLinearSystem, type LinearSolution } from '@/lib/linear-system';
import { math } from '@/lib/math';
import {
  polyAdd,
  polyDerivative,
  polyIntegral,
  polyMultiply,
  polynomialOf,
  polyValue,
  type Polynomial,
} from '@/lib/polynomial';
import { fraction, nodeTerm, normalizeInput, polynomialTex, type TexTerm } from '@/lib/tex';

export interface GalerkinInput extends BoundaryInput {
  phi0: string;
  basis: string[];
  // Blackboard method: basis need not vanish at the boundary (boundary may not hold exactly)
  allowNonHomogeneousBasis?: boolean;
  // Number of basis functions to generate automatically when no template is given
  autoCount?: number;
}

type RealFn = (x: number) => number;

export interface GalerkinFunction extends TexTerm {
  d1Tex: string;
  d2Tex: string;
  value: RealFn;
  d1: RealFn;
  d2: RealFn;
  /** Expanded form when the function is a polynomial. */
  poly: Polynomial | null;
}

export interface GalerkinIntegral {
  /** Test function φ_k, from 0 */
  row: number;
  /** Basis function φ_i, or null for the right-hand side */
  col: number | null;
  /** Expanded integrand and its antiderivative; null when it has to be done numerically. */
  integrand: Polynomial | null;
  antiderivative: Polynomial | null;
  value: number;
  /** Composite Simpson with five nodes, shown when there is no antiderivative. */
  samples: Array<{ x: number; value: number }>;
}

export interface GalerkinResult {
  conditions: BoundaryConditions;
  a2: GalerkinFunction;
  a1: GalerkinFunction;
  a0: GalerkinFunction;
  f: GalerkinFunction;
  phi0: GalerkinFunction;
  basis: GalerkinFunction[];
  /** L(φ₀), L(φ₁), … expanded; null when not polynomial. */
  images: Array<Polynomial | null>;
  integrals: GalerkinIntegral[];
  matrix: number[][];
  rhs: number[];
  system: LinearSolution;
  /** Final solution expanded in powers of x; null when the basis is not polynomial. */
  solution: Polynomial | null;
  u: RealFn;
  residual: RealFn;
  residualMax: number;
  orthogonality: number[];
  boundaryErrors: { left: number; right: number };
}

const ALLOWED_SYMBOLS = new Set(['x', 'pi', 'e', 'E', 'tau']);
const FORBIDDEN_FUNCTIONS = new Set([
  'import',
  'createUnit',
  'config',
  'evaluate',
  'parse',
  'compile',
]);
const TOLERANCE = 1e-7;
const SAMPLE_COUNT = 201;
const SIMPSON_N = 800;

const fail = (code: string, params: Record<string, string | number> = {}) =>
  new InputError(`galerkin.errors.${code}`, params);

// Legendre polynomials P0, P1, … in t, where t maps [a, b] to [-1, 1]
const LEGENDRE = [
  '1',
  't',
  '(3*t^2-1)/2',
  '(5*t^3-3*t)/2',
  '(35*t^4-30*t^2+3)/8',
  '(63*t^5-70*t^3+15*t)/8',
  '(231*t^6-315*t^4+105*t^2-5)/16',
  '(429*t^7-693*t^5+315*t^3-35*t)/16',
];

// Legendre-type basis: φᵢ = (x − a)(b − x)·P_{i−1}(t). The factor makes every φᵢ
// vanish at both ends, so the basis fits Dirichlet conditions.
export function legendreBasis(a: string, b: string, count: number): string[] {
  const t = `((2*x-(${a})-(${b}))/((${b})-(${a})))`;
  return LEGENDRE.slice(0, count).map(
    (p) => `((x-(${a}))*((${b})-x))*${p.split('t').join(t)}`,
  );
}

function parseOrThrow(source: string, label: string): MathNode {
  const text = normalizeInput(source.trim());
  if (!text) throw fail('empty', { label });
  let node: MathNode;
  try {
    node = math.parse(text);
  } catch {
    throw fail('parse', { label, text });
  }
  node.traverse((child) => {
    if (child.type !== 'SymbolNode') return;
    const name = child.toString();
    const isFunctionName = name in math && typeof Reflect.get(math, name) === 'function';
    if (ALLOWED_SYMBOLS.has(name) || (isFunctionName && !FORBIDDEN_FUNCTIONS.has(name))) return;
    if (name in math && !isFunctionName) return;
    throw fail('unknownSymbol', { label, name });
  });
  return node;
}

function makeFunction(source: string, label: string): GalerkinFunction {
  const node = parseOrThrow(source, label);
  const d1 = math.derivative(node, 'x');
  const d2 = math.derivative(d1, 'x');
  const evaluator = (tree: MathNode): RealFn => {
    const compiled = tree.compile();
    return (x) => {
      const value = Number(compiled.evaluate({ x }));
      if (!Number.isFinite(value)) throw fail('notFinite', { label, x: formatTrimmed(x) });
      return value;
    };
  };
  return {
    ...nodeTerm(node),
    d1Tex: nodeTerm(d1).tex,
    d2Tex: nodeTerm(d2).tex,
    value: evaluator(node),
    d1: evaluator(d1),
    d2: evaluator(d2),
    poly: polynomialOf(node),
  };
}

function polynomialFunction(p: Polynomial): GalerkinFunction {
  const first = polyDerivative(p);
  const second = polyDerivative(first);
  return {
    tex: polynomialTex(p, fraction),
    atomic: p.filter((c) => c !== 0).length <= 1,
    d1Tex: polynomialTex(first, fraction),
    d2Tex: polynomialTex(second, fraction),
    value: (x) => polyValue(p, x),
    d1: (x) => polyValue(first, x),
    d2: (x) => polyValue(second, x),
    poly: p,
  };
}

function simpson(g: RealFn, a: number, b: number): number {
  const h = (b - a) / SIMPSON_N;
  let sum = g(a) + g(b);
  for (let i = 1; i < SIMPSON_N; i += 1) sum += g(a + i * h) * (i % 2 ? 4 : 2);
  return (sum * h) / 3;
}

export function solveGalerkin(input: GalerkinInput): GalerkinResult {
  const conditions = parseBoundary(input);
  const { a, b, A, B } = conditions;

  // Empty coefficients have defaults: u″ → 1, the others → 0
  const a2 = makeFunction(input.a2.trim() || '1', 'a₂(x)');
  const a1 = makeFunction(input.a1.trim() || '0', 'a₁(x)');
  const a0 = makeFunction(input.a0.trim() || '0', 'a₀(x)');
  const f = makeFunction(input.f.trim() || '0', 'f(x)');

  const phi0 = input.phi0.trim()
    ? makeFunction(input.phi0, 'φ₀(x)')
    : polynomialFunction(linearWith(conditions, A, B));

  // Without a template: (x − a)^(i+1) minus the line with the same boundary values.
  // Powers start at 2, otherwise the correction would cancel the function itself.
  const basis =
    input.basis.length > 0
      ? input.basis.map((source, i) => makeFunction(source, `φ${i + 1}(x)`))
      : Array.from({ length: input.autoCount ?? 0 }, (_, i) => {
          let power: Polynomial = [1];
          for (let k = 0; k < i + 2; k += 1) power = polyMultiply(power, [-a, 1]);
          const { left, right } = polynomialBoundary(conditions, power);
          return polynomialFunction(polyAdd(power, linearWith(conditions, left, right), -1));
        });
  if (basis.length < 1) throw fail('noBasis');

  const start = boundaryValues(conditions, phi0.value, phi0.d1);
  if (Math.abs(start.left - A) > TOLERANCE) {
    throw fail('phi0Left', { value: formatTrimmed(start.left), target: formatTrimmed(A) });
  }
  if (Math.abs(start.right - B) > TOLERANCE) {
    throw fail('phi0Right', { value: formatTrimmed(start.right), target: formatTrimmed(B) });
  }
  if (!input.allowNonHomogeneousBasis) {
    basis.forEach((phi, i) => {
      const { left, right } = boundaryValues(conditions, phi.value, phi.d1);
      if (Math.abs(left) > TOLERANCE || Math.abs(right) > TOLERANCE) {
        throw fail('basisBoundary', {
          index: i + 1,
          left: formatTrimmed(left),
          right: formatTrimmed(right),
        });
      }
    });
  }

  const operator = (u: Pick<GalerkinFunction, 'value' | 'd1' | 'd2'>): RealFn => (x) =>
    a2.value(x) * u.d2(x) + a1.value(x) * u.d1(x) + a0.value(x) * u.value(x);
  const image = ({ poly }: GalerkinFunction): Polynomial | null => {
    if (!poly || !a2.poly || !a1.poly || !a0.poly) return null;
    const d1 = polyDerivative(poly);
    return [
      polyMultiply(a2.poly, polyDerivative(d1)),
      polyMultiply(a1.poly, d1),
      polyMultiply(a0.poly, poly),
    ].reduce((sum, term) => polyAdd(sum, term));
  };
  const images = [phi0, ...basis].map(image);
  const operators = [phi0, ...basis].map(operator);

  const integrate = (row: number, col: number | null): GalerkinIntegral => {
    const phi = basis[row];
    // Right-hand side: f − L(φ₀); matrix: L(φᵢ)
    const factorPoly =
      col === null
        ? f.poly && images[0] && polyAdd(f.poly, images[0], -1)
        : images[col + 1];
    const integrand = phi.poly && factorPoly ? polyMultiply(phi.poly, factorPoly) : null;
    const antiderivative = integrand && polyIntegral(integrand);
    const g: RealFn = (x) =>
      phi.value(x) * (col === null ? f.value(x) - operators[0](x) : operators[col + 1](x));
    return {
      row,
      col,
      integrand,
      antiderivative,
      value: antiderivative
        ? polyValue(antiderivative, b) - polyValue(antiderivative, a)
        : simpson(g, a, b),
      samples: Array.from({ length: 5 }, (_, k) => {
        const x = a + ((b - a) * k) / 4;
        return { x, value: g(x) };
      }),
    };
  };
  const integrals = basis.flatMap((_, row) => [
    ...basis.map((__, col) => integrate(row, col)),
    integrate(row, null),
  ]);
  const matrix = basis.map((_, row) =>
    integrals.filter((item) => item.row === row && item.col !== null).map((item) => item.value),
  );
  const rhs = integrals.filter((item) => item.col === null).map((item) => item.value);
  const system = solveLinearSystem(matrix, rhs);

  const combine = (pick: (phi: GalerkinFunction) => RealFn): RealFn => {
    const base = pick(phi0);
    const parts = basis.map(pick);
    return (x) => parts.reduce((sum, part, i) => sum + system.x[i] * part(x), base(x));
  };
  const u = combine((phi) => phi.value);
  const du = combine((phi) => phi.d1);
  const applied = operator({ value: u, d1: du, d2: combine((phi) => phi.d2) });
  const residual: RealFn = (x) => applied(x) - f.value(x);
  const ends = boundaryValues(conditions, u, du);

  return {
    conditions,
    a2,
    a1,
    a0,
    f,
    phi0,
    basis,
    images,
    integrals,
    matrix,
    rhs,
    system,
    solution: basis.reduce<Polynomial | null>(
      (sum, phi, i) => sum && phi.poly && polyAdd(sum, phi.poly, system.x[i]),
      phi0.poly,
    ),
    u,
    residual,
    residualMax: Array.from({ length: SAMPLE_COUNT }, (_, k) =>
      Math.abs(residual(a + ((b - a) * k) / (SAMPLE_COUNT - 1))),
    ).reduce((max, value) => Math.max(max, value), 0),
    orthogonality: basis.map((phi) => simpson((x) => phi.value(x) * residual(x), a, b)),
    boundaryErrors: { left: ends.left - A, right: ends.right - B },
  };
}
