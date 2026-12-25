import { describe, expect, test } from 'bun:test';
import { calculateChord } from '@/lib/chord';
import { realRoots, solveDanilevsky, solveKrylov } from '@/lib/eigen';
import { calculateIteration } from '@/lib/iteration';
import { solveLinearIteration } from '@/lib/linear-iteration';
import { solveNonlinear } from '@/lib/nonlinear-iteration';
import { solveCubicSpline, solveQuadraticSpline, splineValue } from '@/lib/spline';

const text = (matrix: number[][]) => matrix.map((row) => row.map(String));

describe('roots', () => {
  test.each([
    ['x^3 + x - 1', '0', '1', 0.6823278038280193],
    ['x - 1 - sin(x)/10', '1', '1.1', 1.0885977523978936],
    ['1 - x^3 - x', '0', '1', 0.6823278038280193],
  ])('chords and iteration solve %s', (expression, a, b, root) => {
    expect(calculateChord(expression, a, b, '1e-10').root).toBeCloseTo(root, 8);
    expect(calculateIteration(expression, a, b, '1e-10').root).toBeCloseTo(root, 8);
  });
  test('iteration follows the v2 rules: M = ceil(max|f′|) + 1 and x₀ = b', () => {
    const { M, phiA, phiB, steps } = calculateIteration('x^3 + x - 1', '0', '1', '0.01');
    expect(M).toBe(5);
    expect(phiA).toBeCloseTo(0.8);
    expect(phiB).toBeCloseTo(0.2);
    expect(steps[0]).toMatchObject({ x: 1, fx: 1, next: 0.8 });
  });
  test('a missing root and a slow process are reported', () => {
    expect(() => calculateChord('x^2 + 1', '0', '1', '0.01')).toThrow('errors.bis_same_sign');
    expect(() => calculateIteration('x^3 - 1e-9', '0', '30', '1e-12')).toThrow('errors.no_convergence');
  });
});

describe('linear systems by iteration', () => {
  const matrix = text([[3, 1, 1], [1, 4, 1], [1, 1, 5]]);
  test('Jacobi and Seidel agree and Seidel is faster', () => {
    const input = { matrix, rhs: ['5', '6', '7'], epsilon: '1e-10' };
    const jacobi = solveLinearIteration(input, 'jacobi');
    const seidel = solveLinearIteration(input, 'seidel');
    for (const { solution } of [jacobi, seidel]) solution.forEach((x) => expect(x).toBeCloseTo(1, 9));
    expect(seidel.steps.length).toBeLessThan(jacobi.steps.length);
    expect(jacobi.diagonallyDominant).toBe(true);
  });
  test('a zero on the diagonal and divergence are reported', () => {
    const solve = (m: number[][]) =>
      solveLinearIteration({ matrix: text(m), rhs: ['1', '2'], epsilon: '0.01' }, 'jacobi');
    expect(() => solve([[0, 1], [1, 1]])).toThrow('errors.zero_diagonal');
    expect(() => solve([[1, 5], [7, 1]])).toThrow('errors.linear_diverges');
  });
});

test('nonlinear systems', () => {
  const result = solveNonlinear({
    f: '2*sin(x+1)-y-0.5', g: '10*cos(y-1)-x+0.4', x0: '-1', y0: '-0.7', epsilon: '1e-10',
  });
  expect([result.first.M, result.second.M]).toEqual([2, 10]);
  expect(2 * Math.sin(result.x + 1) - result.y - 0.5).toBeCloseTo(0, 8);
  expect(10 * Math.cos(result.y - 1) - result.x + 0.4).toBeCloseTo(0, 8);
});

describe('splines', () => {
  const points = [['0', '0'], ['1', '2'], ['2', '1'], ['3', '0']].map(([x, y]) => ({ x, y }));
  test('the cubic spline is smooth and natural', () => {
    const { pieces, moments, value } = solveCubicSpline(points, '1.5');
    expect(moments[0]).toBe(0);
    expect(moments.at(-1)).toBe(0);
    expect(value).toBeCloseTo(splineValue(pieces, 1.5), 12);
    points.forEach(({ x, y }) => expect(splineValue(pieces, Number(x))).toBeCloseTo(Number(y), 10));
    const slope = (piece: number, x: number) => {
      const [, c1 = 0, c2 = 0, c3 = 0] = pieces[piece].polynomial;
      return c1 + 2 * c2 * x + 3 * c3 * x * x;
    };
    expect(slope(0, 1)).toBeCloseTo(slope(1, 1), 10);
    expect(slope(1, 2)).toBeCloseTo(slope(2, 2), 10);
  });
  test('the quadratic spline passes the slope on', () => {
    const { pieces } = solveQuadraticSpline(points, '1', '1.5');
    expect(pieces[0].slope).toBe(1);
    expect(pieces[1].slope).toBeCloseTo(pieces[0].nextSlope, 12);
    points.forEach(({ x, y }) => expect(splineValue(pieces, Number(x))).toBeCloseTo(Number(y), 10));
  });
  test('two points are not enough for a cubic spline', () => {
    expect(() => solveCubicSpline(points.slice(0, 2), '1')).toThrow('errors.spline_points');
  });
});

describe('eigenvalues', () => {
  test('roots of polynomials', () => {
    expect(realRoots([-6, 11, -6, 1]).roots).toEqual([3, 2, 1]);
    expect(realRoots([1, 0, 1])).toEqual({ roots: [], complexCount: 2 });
    const { roots } = realRoots([1, -2, 1]);
    expect(roots).toHaveLength(1);
    expect(roots[0]).toBeCloseTo(1, 5);
  });
  test.each([
    [[[16, 13, 18], [23, 24, 24], [23, 25, 25]]],
    [[[-1, 2, 2, 0], [2, 1, 3, 2], [2, -1, 2, 3], [0, 2, 1, -2]]],
    [[[2, 1, 0], [1, 3, 1], [0, 1, 4]]],
  ])('both methods agree on %j', (matrix) => {
    const input = { matrix: text(matrix) };
    const danilevsky = solveDanilevsky(input);
    const krylov = solveKrylov(input);
    danilevsky.p.forEach((value, i) => expect(krylov.p[i]).toBeCloseTo(value, 6));
    expect(danilevsky.pairs.length).toBeGreaterThan(0);
    for (const { residual } of [...danilevsky.pairs, ...krylov.pairs]) expect(residual).toBeLessThan(1e-6);
  });
  test('a zero pivot is avoided by an exchange', () => {
    const { steps, pairs } = solveDanilevsky({ matrix: text([[1, 2, 3], [4, 5, 6], [7, 0, 9]]) });
    expect(steps[0].swappedWith).toBe(0);
    for (const { residual } of pairs) expect(residual).toBeLessThan(1e-9);
  });
  test('a dependent Krylov vector lowers the order', () => {
    const { order, pairs } = solveKrylov({ matrix: text([[2, 0, 0], [0, 3, 0], [0, 0, 4]]) });
    expect(order).toBe(1);
    expect(pairs.map(({ value }) => value)).toEqual([2]);
    expect(() => solveDanilevsky({ matrix: text([[2, 0], [0, 3]]) })).toThrow('errors.danilevsky_pivot');
  });
});
