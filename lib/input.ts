import { InputError } from '@/lib/errors';
import { compileMath, math } from '@/lib/math';

/** Reads a number or a constant expression such as 1/4 or pi/2. */
export function parseReal(value: string, label: string): number {
  const source = value.trim().replace(/\bpi\b/gi, 'pi');
  let result = Number.NaN;
  try {
    result = source ? Number(math.evaluate(source)) : Number.NaN;
  } catch {
    // Reported below together with the other invalid values
  }
  if (!Number.isFinite(result)) throw new InputError('errors.number', { label });
  return result;
}

export function parseInteger(value: string, label: string, min: number, max: number): number {
  const result = parseReal(value, label);
  if (!Number.isInteger(result) || result < min || result > max) {
    throw new InputError('errors.integer', { label, min, max });
  }
  return result;
}

export type RealFunction = (scope: Record<string, number>) => number;

/** Compiles an expression into a function that only ever returns finite numbers. */
export function parseFunction(expression: string, label: string): RealFunction {
  const compiled = expression.trim() ? compileMath(expression) : null;
  if (!compiled) throw new InputError('errors.expression', { label });
  return (scope) => {
    let value = Number.NaN;
    try {
      value = Number(compiled.evaluate({ ...scope }));
    } catch {
      // Unknown symbols and undefined points are reported the same way
    }
    if (!Number.isFinite(value)) {
      const point = Object.entries(scope)
        .map(([name, at]) => `${name} = ${Number(at.toFixed(6))}`)
        .join(', ');
      throw new InputError('errors.undefined_at', { label, point });
    }
    return value;
  };
}
