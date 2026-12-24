import {
  linearWith,
  parseBoundary,
  polynomialBoundary,
  type BoundaryConditions,
  type BoundaryInput,
} from '@/lib/boundary';
import { InputError } from '@/lib/errors';
import { parseFunction, parseReal } from '@/lib/input';
import { solveLinearSystem, type LinearSolution } from '@/lib/linear-system';
import { polyAdd, polyDerivative, polyValue, type Polynomial } from '@/lib/polynomial';

export interface CollocationInput extends BoundaryInput {
  n: number;
  points: string[];
}

/** A polynomial with its first and second derivatives. */
export interface Basis {
  p: Polynomial;
  d1: Polynomial;
  d2: Polynomial;
}

export interface CollocationEquation {
  /** Point as typed, e.g. 1/4 */
  label: string;
  x: number;
  a2: number;
  a1: number;
  a0: number;
  f: number;
  /** A₂φᵢ″ + A₁φᵢ′ + A₀φᵢ at x */
  coefficients: number[];
  /** L(φ₀) at x */
  known: number;
  rhs: number;
}

export interface CollocationResult {
  conditions: BoundaryConditions;
  phi0: Basis;
  basis: Basis[];
  equations: CollocationEquation[];
  system: LinearSolution;
  /** Final solution expanded in powers of x. */
  solution: Polynomial;
}

const withDerivatives = (p: Polynomial): Basis => {
  const d1 = polyDerivative(p);
  return { p, d1, d2: polyDerivative(d1) };
};

export function solveCollocation(input: CollocationInput): CollocationResult {
  const conditions = parseBoundary(input);
  const { a, b, A, B } = conditions;
  if (input.n < 2 || input.n > 6) {
    throw new InputError('errors.integer', { label: 'n', min: 2, max: 6 });
  }
  const xs = input.points.map((point, i) => parseReal(point, `x_${i + 1}`));
  if (xs.length !== input.n || xs.some((x) => x < a || x > b)) {
    throw new InputError('collocation.err_points');
  }

  const [a2, a1, a0, f] = (
    [
      [input.a2, 'A₂(x)'],
      [input.a1, 'A₁(x)'],
      [input.a0, 'A₀(x)'],
      [input.f, 'f(x)'],
    ] as const
  ).map(([source, label]) => parseFunction(source, label));

  // φ₀ carries the boundary values; every φᵢ = xⁱ⁺¹ minus a line satisfies the zero conditions
  const phi0 = withDerivatives(linearWith(conditions, A, B));
  const basis = Array.from({ length: input.n }, (_, index) => {
    const power = [...new Array<number>(index + 2).fill(0), 1];
    const { left, right } = polynomialBoundary(conditions, power);
    return withDerivatives(polyAdd(power, linearWith(conditions, left, right), -1));
  });

  const equations = xs.map((x, row): CollocationEquation => {
    const [v2, v1, v0, vf] = [a2, a1, a0, f].map((fn) => fn({ x }));
    if (Math.abs(v2) < 1e-10) throw new InputError('collocation.err_leading');
    const apply = (item: Basis) =>
      v2 * polyValue(item.d2, x) + v1 * polyValue(item.d1, x) + v0 * polyValue(item.p, x);
    const known = apply(phi0);
    return {
      label: input.points[row].trim(),
      x,
      a2: v2,
      a1: v1,
      a0: v0,
      f: vf,
      coefficients: basis.map(apply),
      known,
      rhs: vf - known,
    };
  });
  const system = solveLinearSystem(
    equations.map((equation) => equation.coefficients),
    equations.map((equation) => equation.rhs),
  );
  return {
    conditions,
    phi0,
    basis,
    equations,
    system,
    solution: basis.reduce((sum, item, i) => polyAdd(sum, item.p, system.x[i]), phi0.p),
  };
}
