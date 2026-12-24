import { InputError } from '@/lib/errors';
import { parseFunction, parseReal } from '@/lib/input';
import { polyAdd, polyMultiply, polyValue, type Polynomial } from '@/lib/polynomial';
import { formulaOf, type Formula } from '@/lib/tex';

export interface InputPoint {
  x: string;
  y: string;
}
export interface Point {
  x: number;
  y: number;
}

export interface LagrangeBasis {
  denominator: number;
  /** Expanded numerator ∏(x − xⱼ) */
  numerator: Polynomial;
  /** ∏(x* − xⱼ) */
  numeratorAtTarget: number;
  /** ℓᵢ(x*) */
  atTarget: number;
}

export interface LagrangeResult {
  points: Point[];
  bases: LagrangeBasis[];
  polynomial: Polynomial;
  target: number;
  value: number;
  exact: { formula: Formula; value: number; error: number } | null;
}

export const MIN_POINTS = 2;
export const MAX_POINTS = 12;
const MAX_MAGNITUDE = 1e6;

/** Checks shared by both interpolation methods: count, numbers, distinct x. */
export function parsePoints(input: InputPoint[]): Point[] {
  if (input.length < MIN_POINTS) throw new InputError('errors.lag_points_min');
  if (input.length > MAX_POINTS) throw new InputError('errors.lag_points_max', { max: MAX_POINTS });
  const points = input.map((point, index) => {
    const parsed = {
      x: parseReal(point.x, `x_${index}`),
      y: parseReal(point.y, `y_${index}`),
    };
    if (Math.max(Math.abs(parsed.x), Math.abs(parsed.y)) > MAX_MAGNITUDE) {
      throw new InputError('errors.lag_point_value', { point: index });
    }
    return parsed;
  });
  if (new Set(points.map((point) => point.x)).size !== points.length) {
    throw new InputError('errors.lag_duplicate');
  }
  return points;
}

export function calculateLagrange(
  inputPoints: InputPoint[],
  targetInput: string,
  exactExpression: string,
): LagrangeResult {
  const points = parsePoints(inputPoints);
  const target = parseReal(targetInput, 'x*');

  const bases = points.map((point, i): LagrangeBasis => {
    const others = points.filter((_, j) => j !== i);
    const denominator = others.reduce((product, other) => product * (point.x - other.x), 1);
    const numeratorAtTarget = others.reduce((product, other) => product * (target - other.x), 1);
    return {
      denominator,
      numerator: others.reduce<Polynomial>((p, other) => polyMultiply(p, [-other.x, 1]), [1]),
      numeratorAtTarget,
      atTarget: numeratorAtTarget / denominator,
    };
  });
  const polynomial = bases
    .reduce<Polynomial>(
      (sum, basis, i) => polyAdd(sum, basis.numerator, points[i].y / basis.denominator),
      [0],
    )
    .map((c) => (Math.abs(c) < 1e-12 ? 0 : c));
  const value = polyValue(polynomial, target);

  let exact: LagrangeResult['exact'] = null;
  if (exactExpression.trim()) {
    const exactValue = parseFunction(exactExpression, 'f(x)')({ x: target });
    exact = {
      formula: formulaOf(exactExpression),
      value: exactValue,
      error: Math.abs(exactValue - value),
    };
  }
  return { points, bases, polynomial, target, value, exact };
}
