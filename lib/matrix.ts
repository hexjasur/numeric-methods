import { InputError } from '@/lib/errors';
import { parseReal } from '@/lib/input';

export type Matrix = number[][];

export function parseMatrix(cells: string[][], min: number, max: number): Matrix {
  if (cells.length < min || cells.length > max) {
    throw new InputError('errors.sweep_rows', { min, max });
  }
  return cells.map((row, i) => row.map((value, j) => parseReal(value, `a_${i + 1}${j + 1}`)));
}

export const identity = (size: number): Matrix =>
  Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => (i === j ? 1 : 0)));

export const multiply = (p: Matrix, q: Matrix): Matrix =>
  p.map((row) => q[0].map((_, j) => row.reduce((sum, value, k) => sum + value * q[k][j], 0)));

export const apply = (matrix: Matrix, vector: number[]): number[] =>
  matrix.map((row) => row.reduce((sum, value, k) => sum + value * vector[k], 0));
