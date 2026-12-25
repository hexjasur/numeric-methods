import { describe, expect, test } from 'bun:test';
import katex from 'katex';
import { calculateBisection } from '@/lib/bisection';
import { solveBvp } from '@/lib/bvp-finite-difference';
import { calculateChord } from '@/lib/chord';
import { solveCollocation } from '@/lib/collocation';
import { solveDanilevsky, solveKrylov } from '@/lib/eigen';
import { solveEuler } from '@/lib/euler';
import { findExactSolution } from '@/lib/exact-ode';
import { solveGalerkin } from '@/lib/galerkin';
import { HEAT_PRESETS, solveHeat } from '@/lib/heat-equation';
import en from '@/lib/i18n/locales/en.json';
import ru from '@/lib/i18n/locales/ru.json';
import uz from '@/lib/i18n/locales/uz.json';
import { calculateIteration } from '@/lib/iteration';
import { calculateLagrange } from '@/lib/lagrange';
import { solveLinearIteration } from '@/lib/linear-iteration';
import { calculateNewton } from '@/lib/newton';
import { calculateNewtonInterpolation } from '@/lib/newton-interpolation';
import { solveNonlinear } from '@/lib/nonlinear-iteration';
import { collocationNotebook, galerkinNotebook } from '@/lib/notebook/boundary';
import { danilevskyNotebook, krylovNotebook } from '@/lib/notebook/eigen';
import { rectangleNotebook, simpsonNotebook, trapezoidNotebook } from '@/lib/notebook/integrals';
import { lagrangeNotebook, newtonInterpolationNotebook } from '@/lib/notebook/interpolation';
import { bvpNotebook, sweepNotebook } from '@/lib/notebook/linear';
import { adamsNotebook, eulerNotebook, rungeKuttaNotebook } from '@/lib/notebook/ode';
import { heatNotebook, waveNotebook } from '@/lib/notebook/pde';
import { bisectionNotebook, chordNotebook, iterationNotebook, newtonNotebook } from '@/lib/notebook/roots';
import { cubicSplineNotebook, quadraticSplineNotebook } from '@/lib/notebook/spline';
import { linearIterationNotebook, nonlinearNotebook } from '@/lib/notebook/systems';
import type { Step } from '@/lib/notebook/types';
import { parseOde, solveAdams, solveRungeKutta } from '@/lib/ode';
import { solveRectangle, solveSimpson, solveTrapezoid } from '@/lib/quadrature';
import { solveCubicSpline, solveQuadraticSpline } from '@/lib/spline';
import { calculateSweep } from '@/lib/sweep';
import { solveWave, WAVE_PRESETS } from '@/lib/wave-equation';

type Dictionary = { [key: string]: string | Dictionary };

const lookup = (dictionary: Dictionary, key: string): string => {
  const value = key
    .split('.')
    .reduce<string | Dictionary | undefined>(
      (node, part) => (typeof node === 'object' ? node[part] : undefined),
      dictionary,
    );
  if (typeof value !== 'string') throw new Error(`Missing text: ${key}`);
  return value;
};

const translate = (key: string, params: Record<string, string | number> = {}) => {
  const texts = [uz, ru, en].map((dictionary) => {
    const text = Object.entries(params).reduce(
      (result, [name, value]) => result.replaceAll(`{${name}}`, String(value)),
      lookup(dictionary, key),
    );
    if (/\{[a-zA-Z]+\}/.test(text)) throw new Error(`Unfilled parameter in ${key}: ${text}`);
    return text;
  });
  return texts[2];
};

/** Every line has to be valid LaTeX without broken numbers, and the end is an answer. */
function check(steps: Step[]) {
  expect(steps.length).toBeGreaterThan(1);
  for (const step of steps) {
    expect(step.title.length).toBeGreaterThan(0);
    const lines = step.lines();
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      if ('text' in line) continue;
      if (/NaN|undefined|Infinity|null|\[object|[+-] ?-|\\text\{—\}/.test(line.tex)) {
        throw new Error(`${step.title}: ${line.tex}`);
      }
      katex.renderToString(line.tex, { throwOnError: true, displayMode: true, strict: 'ignore' });
    }
  }
  expect(steps.at(-1)!.lines().length).toBeGreaterThan(0);
  if (process.env.PRINT) {
    for (const step of steps.slice(0, 16)) {
      console.log(`\n## ${step.title}`);
      for (const line of step.lines()) console.log('text' in line ? `   ${line.text}` : line.tex);
    }
  }
}

const boundary = {
  a: '0', b: '1', alpha0: '1', alpha1: '0', alphaValue: '0', beta0: '1', beta1: '0', betaValue: '0',
};

describe('every method writes a complete solution', () => {
  test.each(['x^3 + x - 1', 'cos(x) - x', 'exp(x) - 3*x'])('roots of %s', (expression) => {
    check(bisectionNotebook(calculateBisection(expression, '0', '1', '0.01'), translate));
    check(newtonNotebook(calculateNewton(expression, '0', '1', '1e-6'), translate));
    check(chordNotebook(calculateChord(expression, '0', '1', '1e-4'), translate));
    check(iterationNotebook(calculateIteration(expression, '0', '1', '1e-3'), translate));
  });
  test('a root at the end of the interval', () => {
    check(bisectionNotebook(calculateBisection('x^2 - 1', '1', '2', '0.01'), translate));
    check(newtonNotebook(calculateNewton('x^2 - 1', '1', '2', '0.01'), translate));
    check(chordNotebook(calculateChord('x^2 - 1', '1', '2', '0.01'), translate));
    check(iterationNotebook(calculateIteration('x^2 - 1', '1', '2', '0.01'), translate));
  });
  test.each([
    ['dx/sqrt(1+2*x^2)', '0.6', '1.6', '8'],
    ['x^2 - 3', '-2', '1', '1'],
    ['sin(x)', '0', 'pi', '25'],
  ])('integral of %s', (expression, a, b, n) => {
    const input = { expression, a, b, n };
    check(rectangleNotebook(solveRectangle(input), translate));
    check(trapezoidNotebook(solveTrapezoid(input), translate));
    check(simpsonNotebook(solveSimpson(input), translate));
  });
  test('systems by iteration', () => {
    const matrix = [['5', '-1', '1'], ['1', '4', '0'], ['1', '-1', '8']];
    const input = { matrix, rhs: ['7', '0', '10'], epsilon: '0.001' };
    check(linearIterationNotebook(solveLinearIteration(input, 'jacobi'), translate));
    check(linearIterationNotebook(solveLinearIteration(input, 'seidel'), translate));
    const system = { f: 'sin(y-1)+x-1.3', g: 'y-sin(x+1)-0.8', x0: '0.6', y0: '1.8', epsilon: '0.001' };
    check(nonlinearNotebook(solveNonlinear(system), translate));
  });
  test('splines', () => {
    const points = [['-0.6', '-1.4'], ['-1.4', '-2.2'], ['0', '-2.8'], ['2', '1']].map(([x, y]) => ({ x, y }));
    for (const target of ['-1', '0', '5']) {
      check(quadraticSplineNotebook(solveQuadraticSpline(points, '-1.2', target), translate));
      check(cubicSplineNotebook(solveCubicSpline(points, target), translate));
    }
    check(cubicSplineNotebook(solveCubicSpline(points.slice(0, 3), '-1'), translate));
  });
  test.each([
    [[['16', '13', '18'], ['23', '24', '24'], ['23', '25', '25']]],
    [[['1', '2', '3'], ['4', '5', '6'], ['7', '0', '9']]],
    [[['0', '1'], ['-1', '0']]],
  ])('eigenvalues of %j', (matrix) => {
    check(danilevskyNotebook(solveDanilevsky({ matrix }), translate));
    check(krylovNotebook(solveKrylov({ matrix }), translate));
  });
  test('interpolation', () => {
    const points = [
      { x: '-1', y: '0' },
      { x: '0', y: '2' },
      { x: '1', y: '9/8' },
      { x: '2', y: '-1' },
    ];
    check(lagrangeNotebook(calculateLagrange(points, '1/4', 'x^2 + 1'), translate));
    for (const target of ['-1/2', '7/4']) {
      check(newtonInterpolationNotebook(calculateNewtonInterpolation(points, target, 'divided'), translate));
      check(newtonInterpolationNotebook(calculateNewtonInterpolation(points, target, 'finite'), translate));
    }
  });
  test.each([
    ['x - 2*y', '-1', '2', '1', '0.6'],
    ['x*y', '0', '1', '1', '0.1'],
    ['sin(x) - y^2', '0', '1', '-0.5', '0.15'],
  ])("Cauchy problem y' = %s", (expression, x0, xEnd, y0, h) => {
    const problem = parseOde({ expression, x0, xEnd, y0, h });
    const exact = findExactSolution(problem.formula, problem.x0, problem.y0);
    check(eulerNotebook(problem, solveEuler(problem), exact, false, translate));
    check(eulerNotebook(problem, solveEuler(problem), exact, true, translate));
    check(rungeKuttaNotebook(problem, solveRungeKutta(problem), exact, translate));
    check(adamsNotebook(problem, solveAdams(problem), exact, translate));
  });
  test('sweep and finite differences', () => {
    const rows = [
      { a: '0', b: '1.5', c: '0.5', d: '3.2' },
      { a: '-1', b: '2', c: '1', d: '-1' },
      { a: '1', b: '3', c: '0', d: '1' },
    ];
    check(sweepNotebook(calculateSweep(rows), translate));
    const input = {
      p: '-x', q: '2*x', f: '0.8', a: '1.2', b: '1.6', h: '0.1', intervals: '4',
      m0: '1', m1: '-0.5', m2: '1', g0: '0', g1: '1', g2: '2',
    };
    check(bvpNotebook(input, solveBvp(input), translate));
    const fine = { ...input, intervals: '30' };
    check(bvpNotebook(fine, solveBvp(fine), translate));
  });
  test('collocation', () => {
    const simple = { ...boundary, a2: '1', a1: '0', a0: '-1', f: '2*x', n: 3, points: ['1/4', '1/2', '3/4'] };
    check(collocationNotebook(simple, solveCollocation(simple), translate));
    const robin = { ...simple, a1: 'x', alpha1: '-1', alphaValue: '1', n: 2, points: ['1/3', '2/3'] };
    check(collocationNotebook(robin, solveCollocation(robin), translate));
  });
  test('Galerkin', () => {
    const simple = { ...boundary, a2: '1', a1: '', a0: '-1', f: '2*x', phi0: '', basis: [], autoCount: 2 };
    check(galerkinNotebook(simple, solveGalerkin(simple), translate));
    const waves = {
      ...boundary, a2: '1', a1: '-cos(x)', a0: 'sin(x)', f: 'sin(x)', b: 'pi',
      alphaValue: '1', betaValue: '2', phi0: '', basis: ['sin(x)', 'sin(2*x)'],
    };
    check(galerkinNotebook(waves, solveGalerkin(waves), translate));
  });
  test.each(HEAT_PRESETS.map((preset) => preset.input))('heat equation, f = $f', (input) => {
    check(heatNotebook(input, solveHeat(input), 'explicit', translate));
    check(heatNotebook(input, solveHeat(input), 'implicit', translate));
  });
  test.each(WAVE_PRESETS.map((preset) => preset.input))('wave equation, f = $f', (input) => {
    check(waveNotebook(input, solveWave(input), 'explicit', translate));
    check(waveNotebook(input, solveWave(input), 'implicit', translate));
  });
});
