import { InputError } from '@/lib/errors';
import { parseReal } from '@/lib/input';
import { polyDerivative, polyValue, type Polynomial } from '@/lib/polynomial';

// Boundary value problem shared by the collocation and Galerkin methods:
//   a₂(x)u″ + a₁(x)u′ + a₀(x)u = f(x)
//   α₀u(a) + α₁u′(a) = A,   β₀u(b) + β₁u′(b) = B
export interface BoundaryInput {
  a2: string;
  a1: string;
  a0: string;
  f: string;
  a: string;
  b: string;
  alpha0: string;
  alpha1: string;
  alphaValue: string;
  beta0: string;
  beta1: string;
  betaValue: string;
}

export interface BoundaryConditions {
  a: number;
  b: number;
  alpha0: number;
  alpha1: number;
  A: number;
  beta0: number;
  beta1: number;
  B: number;
}

/** What is known at one end: u itself, its derivative, or a combination of both. */
export type ConditionKind = 'value' | 'derivative' | 'mixed';

/** Coefficients of u and u′ for the two kinds that need no typing. */
export const CONDITION_COEFFICIENTS = {
  value: ['1', '0'],
  derivative: ['0', '1'],
} as const;

export function conditionKind(c0: string, c1: string): ConditionKind {
  const pair = `${c0.trim()},${c1.trim()}`;
  if (pair === CONDITION_COEFFICIENTS.value.join()) return 'value';
  return pair === CONDITION_COEFFICIENTS.derivative.join() ? 'derivative' : 'mixed';
}

export function parseBoundary(input: BoundaryInput): BoundaryConditions {
  const result = {
    a: parseReal(input.a, 'a'),
    b: parseReal(input.b, 'b'),
    alpha0: parseReal(input.alpha0, 'α₀'),
    alpha1: parseReal(input.alpha1, 'α₁'),
    A: parseReal(input.alphaValue, 'A'),
    beta0: parseReal(input.beta0, 'β₀'),
    beta1: parseReal(input.beta1, 'β₁'),
    B: parseReal(input.betaValue, 'B'),
  };
  if (result.a >= result.b) throw new InputError('errors.order');
  if (result.alpha0 === 0 && result.alpha1 === 0) {
    throw new InputError('errors.boundary', { label: 'x = a' });
  }
  if (result.beta0 === 0 && result.beta1 === 0) {
    throw new InputError('errors.boundary', { label: 'x = b' });
  }
  return result;
}

/** Left and right boundary expressions of a function given by its value and derivative. */
export function boundaryValues(
  { a, b, alpha0, alpha1, beta0, beta1 }: BoundaryConditions,
  value: (x: number) => number,
  derivative: (x: number) => number,
): { left: number; right: number } {
  return {
    left: alpha0 * value(a) + alpha1 * derivative(a),
    right: beta0 * value(b) + beta1 * derivative(b),
  };
}

export function polynomialBoundary(conditions: BoundaryConditions, p: Polynomial) {
  const d = polyDerivative(p);
  return boundaryValues(
    conditions,
    (x) => polyValue(p, x),
    (x) => polyValue(d, x),
  );
}

/** Straight line c₀ + c₁x whose boundary expressions equal `left` and `right`. */
export function linearWith(
  { a, b, alpha0, alpha1, beta0, beta1 }: BoundaryConditions,
  left: number,
  right: number,
): Polynomial {
  const [l1, r1] = [alpha0 * a + alpha1, beta0 * b + beta1];
  const determinant = alpha0 * r1 - l1 * beta0;
  if (Math.abs(determinant) < 1e-10) throw new InputError('errors.degenerate_boundary');
  return [
    (left * r1 - l1 * right) / determinant,
    (alpha0 * right - left * beta0) / determinant,
  ];
}
