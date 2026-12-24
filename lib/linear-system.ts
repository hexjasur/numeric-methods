import { InputError } from '@/lib/errors';

export interface EliminationStep {
  /** Column being cleared (0-based). */
  column: number;
  /** Row swapped into the pivot position, or null when no swap was needed. */
  swappedWith: number | null;
  factors: Array<{ row: number; value: number }>;
  /** Augmented matrix [A|B] after the step. */
  matrix: number[][];
}

export interface LinearSolution {
  x: number[];
  steps: EliminationStep[];
}

const PIVOT_TOLERANCE = 1e-12;

/** Gaussian elimination with partial pivoting. Every step is kept for the written solution. */
export function solveLinearSystem(matrix: number[][], rhs: number[]): LinearSolution {
  const size = rhs.length;
  const m = matrix.map((row, i) => [...row, rhs[i]]);
  const steps: EliminationStep[] = [];

  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(m[row][column]) > Math.abs(m[pivot][column])) pivot = row;
    }
    if (Math.abs(m[pivot][column]) < PIVOT_TOLERANCE) throw new InputError('errors.singular');
    if (pivot !== column) [m[column], m[pivot]] = [m[pivot], m[column]];

    const factors: EliminationStep['factors'] = [];
    for (let row = column + 1; row < size; row += 1) {
      const value = m[row][column] / m[column][column];
      factors.push({ row, value });
      m[row][column] = 0;
      for (let k = column + 1; k <= size; k += 1) m[row][k] -= value * m[column][k];
    }
    if (column < size - 1) {
      steps.push({
        column,
        swappedWith: pivot === column ? null : pivot,
        factors,
        matrix: m.map((row) => [...row]),
      });
    }
  }

  const x = new Array<number>(size).fill(0);
  for (let row = size - 1; row >= 0; row -= 1) {
    let sum = m[row][size];
    for (let k = row + 1; k < size; k += 1) sum -= m[row][k] * x[k];
    x[row] = sum / m[row][row];
  }
  // A 1×1 system has no elimination, but the triangular matrix is still needed to write x₁
  if (steps.length === 0) steps.push({ column: 0, swappedWith: null, factors: [], matrix: m });
  return { x, steps };
}
