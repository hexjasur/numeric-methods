import { InputError } from '@/lib/errors';

/** One equation a·x_{k−1} + b·x_k + c·x_{k+1} = d. */
export interface TridiagonalRow {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface SweepRow extends TridiagonalRow {
  /** m = b + a·u_{k−1} */
  pivot: number;
  /** u = −c / m */
  u: number;
  /** v = (d − a·v_{k−1}) / m */
  v: number;
  x: number;
  residual: number;
}

/** Thomas algorithm (forward and backward sweep) in O(n). */
export function solveTridiagonal(input: readonly TridiagonalRow[]): SweepRow[] {
  const rows: SweepRow[] = [];
  input.forEach((row, k) => {
    const previous = rows[k - 1];
    const carried = previous ? row.a * previous.u : 0;
    const pivot = row.b + carried;
    const scale = Math.abs(row.b) + Math.abs(carried);
    if (!Number.isFinite(pivot) || Math.abs(pivot) <= scale * Number.EPSILON * 64) {
      throw new InputError('errors.sweep_pivot', { row: k + 1 });
    }
    const u = row.c === 0 ? 0 : -row.c / pivot;
    const v = (row.d - (previous ? row.a * previous.v : 0)) / pivot;
    if (!Number.isFinite(u) || !Number.isFinite(v)) {
      throw new InputError('errors.sweep_overflow', { row: k + 1 });
    }
    rows.push({ ...row, pivot, u, v, x: 0, residual: 0 });
  });

  for (let k = rows.length - 1; k >= 0; k -= 1) {
    const next = rows[k + 1];
    rows[k].x = next ? rows[k].u * next.x + rows[k].v : rows[k].v;
    if (!Number.isFinite(rows[k].x)) throw new InputError('errors.sweep_overflow', { row: k + 1 });
  }
  rows.forEach((row, k) => {
    row.residual =
      row.d - (row.a * (rows[k - 1]?.x ?? 0) + row.b * row.x + row.c * (rows[k + 1]?.x ?? 0));
  });
  return rows;
}
