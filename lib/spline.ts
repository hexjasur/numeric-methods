import { InputError } from '@/lib/errors';
import { parseReal } from '@/lib/input';
import { parsePoints, type InputPoint, type Point } from '@/lib/lagrange';
import { polyAdd, polyMultiply, polyValue, type Polynomial } from '@/lib/polynomial';
import { solveTridiagonal, type SweepRow } from '@/lib/tridiagonal';

/** Piece Sᵢ(x) on [xᵢ, xᵢ₊₁]. */
export interface SplinePiece {
  i: number;
  from: Point;
  to: Point;
  h: number;
  /** Expanded in powers of x. */
  polynomial: Polynomial;
}

export interface QuadraticPiece extends SplinePiece {
  /** S′ at the left end, carried over from the previous piece. */
  slope: number;
  /** S′ at the right end. */
  nextSlope: number;
}

export interface Spline<Piece extends SplinePiece> {
  points: Point[];
  pieces: Piece[];
  target: number;
  /** Piece that holds x*; the outer pieces continue beyond the table. */
  active: Piece;
  value: number;
}

function sortedPoints(input: InputPoint[]): Point[] {
  return parsePoints(input).sort((p, q) => p.x - q.x);
}

export function pieceAt<Piece extends SplinePiece>(pieces: Piece[], x: number): Piece {
  return pieces.find((piece) => x <= piece.to.x) ?? pieces[pieces.length - 1];
}

export const splineValue = (pieces: SplinePiece[], x: number) =>
  polyValue(pieceAt(pieces, x).polynomial, x);

function finish<Piece extends SplinePiece>(points: Point[], pieces: Piece[], targetInput: string) {
  const target = parseReal(targetInput, 'x*');
  const active = pieceAt(pieces, target);
  return { points, pieces, target, active, value: polyValue(active.polynomial, target) };
}

/** Quadratic spline from the values of f and f′(x₀): each piece passes its slope on. */
export function solveQuadraticSpline(
  input: InputPoint[],
  slopeInput: string,
  targetInput: string,
): Spline<QuadraticPiece> {
  const points = sortedPoints(input);
  let slope = parseReal(slopeInput, "f'(x₀)");
  const pieces = points.slice(0, -1).map((from, i): QuadraticPiece => {
    const to = points[i + 1];
    const h = to.x - from.x;
    const a2 = (to.y - from.y - slope * h) / h ** 2;
    const a1 = slope - 2 * a2 * from.x;
    const a0 = from.y - a1 * from.x - a2 * from.x ** 2;
    const nextSlope = a1 + 2 * a2 * to.x;
    const piece = { i, from, to, h, slope, nextSlope, polynomial: [a0, a1, a2] };
    slope = nextSlope;
    return piece;
  });
  return finish(points, pieces, targetInput);
}

export interface CubicSpline extends Spline<SplinePiece> {
  /** Second derivatives Mᵢ = S″(xᵢ); M₀ = Mₙ = 0. */
  moments: number[];
  /** Sweep for M₁ … Mₙ₋₁. */
  rows: SweepRow[];
}

/** Natural cubic spline: the moments come from a tridiagonal system. */
export function solveCubicSpline(input: InputPoint[], targetInput: string): CubicSpline {
  const points = sortedPoints(input);
  if (points.length < 3) throw new InputError('errors.spline_points');
  const h = points.slice(1).map((point, i) => point.x - points[i].x);
  const slope = h.map((step, i) => (points[i + 1].y - points[i].y) / step);
  const last = h.length - 1;
  const rows = solveTridiagonal(
    Array.from({ length: last }, (_, k) => ({
      a: k === 0 ? 0 : h[k],
      b: 2 * (h[k] + h[k + 1]),
      c: k === last - 1 ? 0 : h[k + 1],
      d: 6 * (slope[k + 1] - slope[k]),
    })),
  );
  const moments = [0, ...rows.map((row) => row.x), 0];
  const cube = (p: Polynomial) => polyMultiply(polyMultiply(p, p), p);
  const pieces = h.map((step, i): SplinePiece => {
    const [from, to] = [points[i], points[i + 1]];
    const right: Polynomial = [to.x, -1];
    const left: Polynomial = [-from.x, 1];
    const terms: Array<[Polynomial, number]> = [
      [cube(right), moments[i] / (6 * step)],
      [cube(left), moments[i + 1] / (6 * step)],
      [right, from.y / step - (moments[i] * step) / 6],
      [left, to.y / step - (moments[i + 1] * step) / 6],
    ];
    const polynomial = terms.reduce<Polynomial>((sum, [p, factor]) => polyAdd(sum, p, factor), [0]);
    return { i, from, to, h: step, polynomial };
  });
  return { ...finish(points, pieces, targetInput), moments, rows };
}
