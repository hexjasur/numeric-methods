import { InputError } from '@/lib/errors';
import { solveLinearSystem, type LinearSolution } from '@/lib/linear-system';
import { apply, identity, multiply, parseMatrix, type Matrix } from '@/lib/matrix';
import { polyDerivative, polyValue, type Polynomial } from '@/lib/polynomial';

// Danilevsky and Krylov both end with the same characteristic polynomial
// λᵏ − p₁λᵏ⁻¹ − … − pₖ, so its roots are found in one place.

export const MIN_SIZE = 2;
export const MAX_SIZE = 5;

export interface EigenInput {
  matrix: string[][];
}

export interface EigenPair {
  value: number;
  vector: number[];
  /** Largest |Ax − λx| */
  residual: number;
}

interface EigenBase {
  matrix: Matrix;
  /** p₁ … pₖ */
  p: number[];
  /** Characteristic polynomial by powers of λ. */
  polynomial: Polynomial;
  pairs: EigenPair[];
  /** Roots that are not real; they have no real eigenvector. */
  complexCount: number;
}

export const characteristic = (p: number[]): Polynomial => [...p.map((value) => -value).reverse(), 1];

/** Real roots of a polynomial with leading coefficient 1, largest first, without repeats. */
export function realRoots(polynomial: Polynomial): { roots: number[]; complexCount: number } {
  const degree = polynomial.length - 1;
  // Durand–Kerner: all roots at once, started on a circle that surrounds them
  const radius = 1 + Math.max(...polynomial.slice(0, -1).map(Math.abs));
  let points = Array.from({ length: degree }, (_, k) => {
    const angle = (2 * Math.PI * k) / degree + 0.4;
    return { re: radius * Math.cos(angle), im: radius * Math.sin(angle) };
  });
  for (let round = 0; round < 500; round += 1) {
    let change = 0;
    points = points.map((z, i) => {
      let [re, im] = [0, 0];
      for (let k = degree; k >= 0; k -= 1) {
        [re, im] = [re * z.re - im * z.im + polynomial[k], re * z.im + im * z.re];
      }
      let [dre, dim] = [1, 0];
      points.forEach((other, j) => {
        if (i === j) return;
        const [r, m] = [z.re - other.re, z.im - other.im];
        [dre, dim] = [dre * r - dim * m, dre * m + dim * r];
      });
      const size = dre * dre + dim * dim || 1e-300;
      const step = { re: (re * dre + im * dim) / size, im: (im * dre - re * dim) / size };
      change = Math.max(change, Math.hypot(step.re, step.im));
      return { re: z.re - step.re, im: z.im - step.im };
    });
    if (change < 1e-14 * radius) break;
  }

  const slope = polyDerivative(polynomial);
  // A double root is found less exactly and picks up a small imaginary part
  const isReal = ({ re, im }: { re: number; im: number }) => Math.abs(im) < 1e-5 * (1 + Math.abs(re));
  const roots = points
    .filter(isReal)
    .map(({ re }) => {
      let x = re;
      for (let k = 0; k < 4; k += 1) {
        const step = polyValue(polynomial, x) / polyValue(slope, x);
        if (Number.isFinite(step) && Math.abs(step) < 1e-3 * (1 + Math.abs(x))) x -= step;
      }
      return Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) + 0 : x;
    })
    .sort((p, q) => q - p);
  return {
    roots: roots.filter((x, k) => k === 0 || roots[k - 1] - x > 1e-5 * (1 + Math.abs(x))),
    complexCount: points.filter((point) => !isReal(point)).length,
  };
}

function pairOf(matrix: Matrix, value: number, vector: number[]): EigenPair {
  const image = apply(matrix, vector);
  const scale = Math.max(...vector.map(Math.abs)) || 1;
  return {
    value,
    vector,
    residual: Math.max(...image.map((y, i) => Math.abs(y - value * vector[i]))) / scale,
  };
}

// ───────── Danilevsky ─────────

export interface DanilevskyStep {
  /** Number of M: the row of Mₖ that is not from the identity matrix. */
  k: number;
  /** Row and column exchanged with k to get a pivot, or null. */
  swappedWith: number | null;
  /** Matrix before the step, after the exchange. */
  before: Matrix;
  M: Matrix;
  inverse: Matrix;
  after: Matrix;
}

export interface DanilevskyPair extends EigenPair {
  /** Eigenvector of the Frobenius matrix: (λⁿ⁻¹, …, λ, 1) */
  y: number[];
}

export interface DanilevskyResult extends EigenBase {
  steps: DanilevskyStep[];
  frobenius: Matrix;
  /** Product of all transformations. */
  transform: Matrix;
  pairs: DanilevskyPair[];
}

/** Turns A into the Frobenius form P = S⁻¹AS row by row, from the last one up. */
export function solveDanilevsky(input: EigenInput): DanilevskyResult {
  const matrix = parseMatrix(input.matrix, MIN_SIZE, MAX_SIZE);
  const n = matrix.length;
  const scale = Math.max(...matrix.flat().map(Math.abs));
  const steps: DanilevskyStep[] = [];
  let current = matrix;
  let transform = identity(n);

  for (let k = n - 2; k >= 0; k -= 1) {
    let swappedWith: number | null = null;
    if (Math.abs(current[k + 1][k]) <= scale * 1e-12) {
      swappedWith = current[k + 1].findIndex((value, j) => j < k && Math.abs(value) > scale * 1e-12);
      if (swappedWith < 0) throw new InputError('errors.danilevsky_pivot', { row: k + 2 });
      const exchange = identity(n);
      [exchange[k], exchange[swappedWith]] = [exchange[swappedWith], exchange[k]];
      current = multiply(multiply(exchange, current), exchange);
      transform = multiply(transform, exchange);
    }
    const row = current[k + 1];
    const M = identity(n);
    M[k] = row.map((value, j) => (j === k ? 1 : -value) / row[k]);
    const inverse = identity(n);
    inverse[k] = [...row];
    const after = multiply(multiply(inverse, current), M);
    // The finished row is exactly 0 … 1 … 0; rounding must not show there
    after[k + 1] = after[k + 1].map((_, j) => (j === k ? 1 : 0));
    steps.push({ k: k + 1, swappedWith, before: current, M, inverse, after });
    current = after;
    transform = multiply(transform, M);
  }

  const p = current[0];
  const polynomial = characteristic(p);
  const { roots, complexCount } = realRoots(polynomial);
  const pairs = roots.map((value): DanilevskyPair => {
    const y = Array.from({ length: n }, (_, i) => value ** (n - 1 - i));
    return { ...pairOf(matrix, value, apply(transform, y)), y };
  });
  return { matrix, p, polynomial, pairs, complexCount, steps, frobenius: current, transform };
}

// ───────── Krylov ─────────

export interface KrylovPair extends EigenPair {
  /** q₀ = 1, qⱼ = λqⱼ₋₁ − pⱼ */
  q: number[];
}

export interface KrylovResult extends EigenBase {
  /** c⁽⁰⁾, c⁽¹⁾, … c⁽ᵏ⁾ */
  vectors: number[][];
  /** Number of independent vectors; below n only a part of the eigenvalues is found. */
  order: number;
  /** Rows of the vector equation that make up the system for p. */
  rows: number[];
  system: { matrix: Matrix; rhs: number[]; solution: LinearSolution };
  pairs: KrylovPair[];
}

export function solveKrylov(input: EigenInput): KrylovResult {
  const matrix = parseMatrix(input.matrix, MIN_SIZE, MAX_SIZE);
  const n = matrix.length;
  const vectors = [identity(n)[0]];
  // Reduced copies of the vectors: a vector with nothing left depends on the previous ones
  const reduced: Array<{ vector: number[]; pivot: number }> = [];
  for (;;) {
    const vector = vectors[vectors.length - 1];
    const rest = [...vector];
    for (const { vector: base, pivot } of reduced) {
      const factor = rest[pivot] / base[pivot];
      base.forEach((value, i) => (rest[i] -= factor * value));
      rest[pivot] = 0;
    }
    const pivot = rest.reduce((best, value, i) => (Math.abs(value) > Math.abs(rest[best]) ? i : best), 0);
    if (Math.abs(rest[pivot]) <= 1e-9 * Math.max(...vector.map(Math.abs), 1e-300)) break;
    reduced.push({ vector: rest, pivot });
    vectors.push(apply(matrix, vector));
  }

  const order = reduced.length;
  const rows = order === n ? matrix.map((_, i) => i) : reduced.map(({ pivot }) => pivot).sort((a, b) => a - b);
  const system = {
    matrix: rows.map((i) => Array.from({ length: order }, (_, j) => vectors[order - 1 - j][i])),
    rhs: rows.map((i) => vectors[order][i]),
  };
  const solution = solveLinearSystem(system.matrix, system.rhs);
  const p = solution.x;
  const polynomial = characteristic(p);
  const { roots, complexCount } = realRoots(polynomial);
  const pairs = roots.map((value): KrylovPair => {
    const q = [1];
    for (let j = 1; j < order; j += 1) q.push(value * q[j - 1] - p[j - 1]);
    const vector = matrix.map((_, i) =>
      q.reduce((sum, factor, j) => sum + factor * vectors[order - 1 - j][i], 0),
    );
    return { ...pairOf(matrix, value, vector), q };
  });
  return {
    matrix, p, polynomial, pairs, complexCount, vectors, order, rows,
    system: { ...system, solution },
  };
}
