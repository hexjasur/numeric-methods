import { InputError } from '@/lib/errors';
import { parseReal } from '@/lib/input';
import { parseMatrix, type Matrix } from '@/lib/matrix';

export type LinearIterationKind = 'jacobi' | 'seidel';

export interface LinearIterationInput {
  matrix: string[][];
  rhs: string[];
  epsilon: string;
}

export interface LinearIterationStep {
  iteration: number;
  x: number[];
  /** |xᵢ − previous xᵢ| */
  deltas: number[];
  max: number;
}

export interface LinearIterationResult {
  kind: LinearIterationKind;
  matrix: Matrix;
  rhs: number[];
  epsilon: number;
  /** x⁽⁰⁾ = bᵢ / aᵢᵢ */
  start: number[];
  steps: LinearIterationStep[];
  solution: number[];
  /** Largest |Ax − b| */
  residual: number;
  diagonallyDominant: boolean;
}

export const MIN_SIZE = 2;
export const MAX_SIZE = 7;
const MAX_ITERATIONS = 200;

/** Jacobi takes every value from the previous step, Seidel uses the new ones at once. */
export function solveLinearIteration(
  input: LinearIterationInput,
  kind: LinearIterationKind,
): LinearIterationResult {
  const matrix = parseMatrix(input.matrix, MIN_SIZE, MAX_SIZE);
  const rhs = matrix.map((_, i) => parseReal(input.rhs[i] ?? '', `b_${i + 1}`));
  const epsilon = parseReal(input.epsilon, 'ε');
  if (epsilon <= 0) throw new InputError('errors.positive', { label: 'ε' });
  matrix.forEach((row, i) => {
    if (row[i] === 0) throw new InputError('errors.zero_diagonal', { row: i + 1 });
  });

  const others = (row: number[], i: number) =>
    row.reduce((sum, value, j) => (j === i ? sum : sum + Math.abs(value)), 0);
  const start = rhs.map((b, i) => b / matrix[i][i]);
  const base = {
    kind,
    matrix,
    rhs,
    epsilon,
    start,
    diagonallyDominant: matrix.every((row, i) => Math.abs(row[i]) > others(row, i)),
  };

  const steps: LinearIterationStep[] = [];
  let previous = start;
  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const x = [...previous];
    matrix.forEach((row, i) => {
      const source = kind === 'seidel' ? x : previous;
      const known = row.reduce((sum, value, j) => (j === i ? sum : sum + value * source[j]), 0);
      x[i] = (rhs[i] - known) / row[i];
    });
    const deltas = x.map((value, i) => Math.abs(value - previous[i]));
    const max = Math.max(...deltas);
    if (!Number.isFinite(max)) break;
    steps.push({ iteration, x, deltas, max });
    if (max < epsilon) {
      const residual = Math.max(
        ...matrix.map((row, i) => Math.abs(row.reduce((sum, value, j) => sum + value * x[j], -rhs[i]))),
      );
      return { ...base, steps, solution: x, residual };
    }
    previous = x;
  }
  throw new InputError('errors.linear_diverges', { max: MAX_ITERATIONS });
}
