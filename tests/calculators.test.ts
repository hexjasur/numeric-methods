import { describe, expect, test } from 'bun:test';
import { calculateBisection } from '@/lib/bisection';
import { solveBvp } from '@/lib/bvp-finite-difference';
import { conditionKind } from '@/lib/boundary';
import { solveCollocation } from '@/lib/collocation';
import { solveEuler } from '@/lib/euler';
import { findExactSolution } from '@/lib/exact-ode';
import { solveGalerkin } from '@/lib/galerkin';
import { HEAT_PRESETS, solveHeat } from '@/lib/heat-equation';
import { calculateLagrange } from '@/lib/lagrange';
import { calculateNewton } from '@/lib/newton';
import { calculateNewtonInterpolation } from '@/lib/newton-interpolation';
import { parseOde, solveAdams, solveRungeKutta } from '@/lib/ode';
import { polyValue } from '@/lib/polynomial';
import { solveRectangle, solveSimpson, solveTrapezoid } from '@/lib/quadrature';
import { calculateSweep } from '@/lib/sweep';
import { solveWave, WAVE_PRESETS } from '@/lib/wave-equation';

const CUBIC_ROOT = 0.6823278038280193;

describe('roots', () => {
  test('bisection and Newton find the root of x³ + x − 1', () => {
    expect(calculateBisection('x^3 + x - 1', '0', '1', '1e-8').root).toBeCloseTo(CUBIC_ROOT, 7);
    const newton = calculateNewton('x^3 + x - 1', '0', '1', '1e-8');
    expect(newton.root).toBeCloseTo(CUBIC_ROOT, 10);
    expect(newton.first?.tex).toContain('3');
  });
  test('bisection refuses an interval without a sign change', () => {
    expect(() => calculateBisection('x^2 + 1', '0', '1', '0.01')).toThrow('errors.bis_same_sign');
  });
});

describe('integrals', () => {
  const input = { expression: 'x^2', a: '0', b: '3', n: '6' };
  test('the three rules', () => {
    expect(solveSimpson(input).integral).toBeCloseTo(9, 12);
    expect(solveTrapezoid(input).integral).toBeCloseTo(9.125, 12);
    expect(solveRectangle(input).left).toBeCloseTo(6.875, 12);
    expect(solveRectangle(input).right).toBeCloseTo(11.375, 12);
    expect(solveRectangle(input).reference).toBeCloseTo(9, 10);
  });
  test('dx in the integrand and odd n', () => {
    const result = solveSimpson({ expression: 'dx / (1 + x)', a: '0', b: '1', n: '9' });
    expect(result.n).toBe(10);
    expect(result.integral).toBeCloseTo(Math.LN2, 5);
  });
});

describe('interpolation', () => {
  const points = [
    { x: '0', y: '1' },
    { x: '1', y: '3' },
    { x: '3', y: '2' },
  ];
  test('Lagrange and Newton give the same polynomial', () => {
    const lagrange = calculateLagrange(points, '2', '');
    const newton = calculateNewtonInterpolation(points, '2', 'divided');
    expect(newton.interpolatedValue).toBeCloseTo(lagrange.value, 12);
    newton.expandedCoefficients.forEach((c, i) => expect(c).toBeCloseTo(lagrange.polynomial[i], 12));
  });
});

describe('Cauchy problems', () => {
  const problem = parseOde({ expression: 'x + y', x0: '0', xEnd: '1', y0: '1', h: '0.1' });
  const exact = 2 * Math.E - 2;
  test('Euler, Runge–Kutta and Adams approach the exact value', () => {
    const euler = solveEuler(problem).at(-1);
    expect(Math.abs(euler!.y - exact)).toBeLessThan(0.3);
    expect(Math.abs(euler!.improved - exact)).toBeLessThan(0.01);
    expect(Math.abs(solveRungeKutta(problem).at(-1)!.y - exact)).toBeLessThan(1e-5);
    expect(Math.abs(solveAdams(problem).at(-1)!.y - exact)).toBeLessThan(1e-3);
  });
  test('closed form', () => {
    for (const [expression, x, y] of [
      ['x + y', 1, exact],
      ['-2*y + x^2', 1, 0.25 + 0.75 * Math.exp(-2)],
      ['x*y', 1, Math.exp(0.5)],
      ['3*x^2', 2, 9],
    ] as const) {
      const p = parseOde({ expression, x0: '0', xEnd: '1', y0: '1', h: '0.5' });
      const solution = findExactSolution(p.formula, 0, 1);
      expect(solution.found && solution.fn(x)).toBeCloseTo(y, 10);
    }
    const p = parseOde({ expression: 'y^2', x0: '0', xEnd: '1', y0: '1', h: '0.5' });
    expect(findExactSolution(p.formula, 0, 1).found).toBe(false);
  });
});

describe('linear systems and boundary value problems', () => {
  test('sweep', () => {
    const rows = [
      { a: '0', b: '2', c: '1', d: '4' },
      { a: '1', b: '3', c: '1', d: '10' },
      { a: '1', b: '2', c: '0', d: '8' },
    ];
    const result = calculateSweep(rows);
    [1, 2, 3].forEach((x, i) => expect(result.rows[i].x).toBeCloseTo(x, 12));
  });

  // u″ + u = −x, u(0) = u(1) = 0  →  u = sin(x)/sin(1) − x
  const zero = { a: '0', b: '1', alpha0: '1', alpha1: '0', alphaValue: '0', beta0: '1', beta1: '0', betaValue: '0' };
  const exact = (x: number) => Math.sin(x) / Math.sin(1) - x;
  test('finite differences', () => {
    const result = solveBvp({
      p: '0', q: '1', f: '-x', a: '0', b: '1', h: '0.05', intervals: '20',
      m0: '1', m1: '0', m2: '0', g0: '1', g1: '0', g2: '0',
    });
    expect(result.rows[10].x).toBeCloseTo(exact(0.5), 4);
  });
  test('collocation', () => {
    const result = solveCollocation({ ...zero, a2: '1', a1: '0', a0: '1', f: '-x', n: 3, points: ['1/4', '1/2', '3/4'] });
    expect(polyValue(result.solution, 0.5)).toBeCloseTo(exact(0.5), 4);
  });
  test('collocation with zero boundary values, as a student typed it', () => {
    const problem = { ...zero, a2: '1', a1: '-2*x', a0: '2', f: '3*x^2-x+1', n: 3, points: ['1/4', '1/2', '3/4'] };
    // -0.228233 comes from finite differences with 4000 intervals
    expect(polyValue(solveCollocation(problem).solution, 0.5)).toBeCloseTo(-0.228233, 3);
    expect(() => solveCollocation({ ...problem, alpha0: '0' })).toThrow('errors.boundary');
  });
  test('kind of a boundary condition', () => {
    expect(conditionKind('1', '0')).toBe('value');
    expect(conditionKind(' 0', '1 ')).toBe('derivative');
    expect(conditionKind('1', '-1')).toBe('mixed');
    expect(conditionKind('0', '0')).toBe('mixed');
  });
  test('Galerkin with a generated, a typed and a non-polynomial basis', () => {
    const base = { ...zero, a2: '1', a1: '0', a0: '1', f: '-x', phi0: '' };
    const auto = solveGalerkin({ ...base, basis: [], autoCount: 3 });
    expect(auto.u(0.5)).toBeCloseTo(exact(0.5), 4);
    expect(auto.integrals[0].integrand).not.toBeNull();
    const typed = solveGalerkin({ ...base, basis: ['x*(1-x)', 'x^2*(1-x)'] });
    expect(typed.u(0.5)).toBeCloseTo(0.069444, 3);
    const sine = solveGalerkin({ ...base, basis: ['sin(pi*x)', 'sin(2*pi*x)'] });
    expect(sine.integrals[0].integrand).toBeNull();
    expect(sine.u(0.5)).toBeCloseTo(exact(0.5), 2);
  });
});

describe('partial differential equations', () => {
  test('heat equation follows the exact solution', () => {
    const result = solveHeat(HEAT_PRESETS[2].input);
    expect(result.explicitStable).toBe(true);
    expect(result.explicitError!.at(-1)).toBeLessThan(0.05);
    expect(result.implicitError!.at(-1)).toBeLessThan(0.05);
  });
  test('wave equation follows the exact solution', () => {
    const result = solveWave(WAVE_PRESETS[1].input);
    expect(result.stable).toBe(true);
    expect(result.explicitError!.at(-1)).toBeLessThan(0.2);
    expect(result.implicitError!.at(-1)).toBeLessThan(0.2);
  });
});
