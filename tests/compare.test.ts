import { describe, expect, test } from 'bun:test';
import { compareOde, compareQuadrature, compareRoots } from '@/lib/compare';

describe('comparison of methods', () => {
  test('finds the same root with every method', () => {
    const { methods, best } = compareRoots({ expression: 'x^3 + x - 1', a: '0', b: '1', epsilon: '1e-6' });
    expect(methods.map((method) => method.id)).toEqual(['bisection', 'chord', 'newton', 'iteration']);
    for (const { value, error } of methods) {
      expect(value).toBeCloseTo(0.6823278, 4);
      expect(error).toBeLessThan(1e-4);
    }
    expect(best?.id).toBe('newton');
    expect(methods[0].href).toStartWith('/methods/bisection?expression=x');
  });

  test('keeps the other answers when one method fails', () => {
    // f′ is infinite at the left end, so only the methods without a derivative work
    const { methods } = compareRoots({ expression: 'sqrt(x) - 1/2', a: '0', b: '1', epsilon: '0.001' });
    expect(methods[0].value).toBeCloseTo(0.25, 2);
    expect(methods.some((method) => method.cause !== null)).toBe(true);
  });

  test('throws when no method can start', () => {
    expect(() => compareRoots({ expression: 'x^2 + 1', a: '0', b: '1', epsilon: '0.01' })).toThrow();
  });

  test('Simpson has the smallest error of the integration rules', () => {
    const { methods, best, reference } = compareQuadrature({ expression: 'exp(x)', a: '0', b: '1', n: '8' });
    expect(reference).toBeCloseTo(Math.E - 1, 10);
    expect(best?.id).toBe('simpson');
    // Halving h divides the error of the trapezoid rule by four
    const [, second, third] = methods[2].errors;
    expect(second[1] / third[1]).toBeCloseTo(4, 0);
  });

  test.each([
    ['x - 2*y', true],
    ['sin(x) - y^2', false],
  ])("measures y' = %s at every node", (expression) => {
    const { methods, best, reference } = compareOde({ expression, x0: '0', xEnd: '1', y0: '1', h: '0.1' });
    expect(reference).not.toBeNull();
    expect(best?.id).toBe('runge-kutta');
    for (const { errors, error } of methods) {
      expect(errors).toHaveLength(10);
      expect(errors[9][1]).toBeCloseTo(error as number, 12);
    }
    expect(methods.map((method) => method.work)).toEqual([10, 20, 40, 19]);
  });
});
