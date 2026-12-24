import { InputError } from '@/lib/errors';
import { solveTridiagonal, type SweepRow, type TridiagonalRow } from '@/lib/tridiagonal';

export type SweepInputRow = Record<keyof TridiagonalRow, string>;

export interface SweepResult {
  rows: SweepRow[];
  maxResidual: number;
  relativeResidual: number;
  diagonallyDominant: boolean;
}

export const MIN_SIZE = 2;
export const MAX_SIZE = 10;

export function calculateSweep(inputs: readonly SweepInputRow[]): SweepResult {
  const size = inputs.length;
  if (size < MIN_SIZE || size > MAX_SIZE) {
    throw new InputError('errors.sweep_rows', { min: MIN_SIZE, max: MAX_SIZE });
  }
  const system = inputs.map((row, index): TridiagonalRow => {
    const read = (field: keyof TridiagonalRow) => {
      // a₁ and cₙ do not exist in a tridiagonal system
      if ((index === 0 && field === 'a') || (index === size - 1 && field === 'c')) return 0;
      const value = row[field].trim() ? Number(row[field]) : Number.NaN;
      if (!Number.isFinite(value)) throw new InputError('errors.sweep_number', { row: index + 1 });
      return value;
    };
    return { a: read('a'), b: read('b'), c: read('c'), d: read('d') };
  });

  const rows = solveTridiagonal(system);
  const largest = (pick: (row: SweepRow) => number) => Math.max(...rows.map(pick));
  const maxResidual = largest((row) => Math.abs(row.residual));
  const scale =
    largest((row) => Math.abs(row.a) + Math.abs(row.b) + Math.abs(row.c)) *
      largest((row) => Math.abs(row.x)) +
    largest((row) => Math.abs(row.d));
  return {
    rows,
    maxResidual,
    relativeResidual: scale === 0 ? maxResidual : maxResidual / scale,
    diagonallyDominant: system.every(
      (row) => Math.abs(row.b) >= Math.abs(row.a) + Math.abs(row.c),
    ),
  };
}
