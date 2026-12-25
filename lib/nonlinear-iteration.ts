import { InputError } from '@/lib/errors';
import { parseFunction, parseReal } from '@/lib/input';
import { derivativeOf, formulaOf, type Formula } from '@/lib/tex';

export interface NonlinearInput {
  f: string;
  g: string;
  x0: string;
  y0: string;
  epsilon: string;
}

export interface Equation {
  formula: Formula;
  /** Symbolic ∂/∂x and ∂/∂y; null when Math.js has no rule. */
  dx: Formula | null;
  dy: Formula | null;
  /** Their values at (x₀, y₀). */
  dxAt: number;
  dyAt: number;
  /** Divisor of the iteration, chosen so that `contraction` is below 1. */
  M: number;
  contraction: number;
}

export interface NonlinearStep {
  iteration: number;
  x: number;
  y: number;
  f: number;
  g: number;
  nextX: number;
  nextY: number;
  deltaX: number;
  deltaY: number;
  done: boolean;
}

export interface NonlinearResult {
  first: Equation;
  second: Equation;
  x0: number;
  y0: number;
  epsilon: number;
  steps: NonlinearStep[];
  x: number;
  y: number;
}

const MAX_ITERATIONS = 200;
/** How far the search for M goes above |∂F/∂x|. */
const SEARCH = 50;

/** x = x − F/M₁, y = y − G/M₂ for the system F(x, y) = 0, G(x, y) = 0. */
export function solveNonlinear(input: NonlinearInput): NonlinearResult {
  const x0 = parseReal(input.x0, 'x₀');
  const y0 = parseReal(input.y0, 'y₀');
  const epsilon = parseReal(input.epsilon, 'ε');
  if (epsilon <= 0) throw new InputError('errors.positive', { label: 'ε' });

  const equation = (source: string, label: string, own: 'x' | 'y') => {
    const evaluate = parseFunction(source, label);
    const value = (x: number, y: number) => evaluate({ x, y });
    const formula = formulaOf(source);
    const partial = (symbol: 'x' | 'y') => {
      const derivative = derivativeOf(formula, symbol);
      const exact = derivative?.value({ x: x0, y: y0 });
      if (exact !== undefined && Number.isFinite(exact)) return { derivative, at: exact };
      const h = 1e-6;
      const [dx, dy] = symbol === 'x' ? [h, 0] : [0, h];
      return { derivative: null, at: (value(x0 + dx, y0 + dy) - value(x0 - dx, y0 - dy)) / (2 * h) };
    };
    const dx = partial('x');
    const dy = partial('y');
    const [main, cross] = own === 'x' ? [dx.at, dy.at] : [dy.at, dx.at];
    const sign = main < 0 ? -1 : 1;
    const contraction = (M: number) => Math.abs(1 - main / M) + Math.abs(cross / M);
    const smallest = Math.max(1, Math.ceil(Math.abs(main)));
    const found = Array.from({ length: SEARCH + 1 }, (_, k) => sign * (smallest + k)).find(
      (M) => contraction(M) < 1,
    );
    const M = found ?? sign * smallest;
    const result: Equation = {
      formula,
      dx: dx.derivative,
      dy: dy.derivative,
      dxAt: dx.at,
      dyAt: dy.at,
      M,
      contraction: contraction(M),
    };
    return { value, result };
  };
  const F = equation(input.f, 'F(x, y)', 'x');
  const G = equation(input.g, 'G(x, y)', 'y');

  const steps: NonlinearStep[] = [];
  let [x, y] = [x0, y0];
  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const [f, g] = [F.value(x, y), G.value(x, y)];
    const nextX = x - f / F.result.M;
    const nextY = y - g / G.result.M;
    const deltaX = Math.abs(nextX - x);
    const deltaY = Math.abs(nextY - y);
    const done = deltaX < epsilon && deltaY < epsilon;
    steps.push({ iteration, x, y, f, g, nextX, nextY, deltaX, deltaY, done });
    [x, y] = [nextX, nextY];
    if (done) return { first: F.result, second: G.result, x0, y0, epsilon, steps, x, y };
  }
  throw new InputError('errors.no_convergence', { max: MAX_ITERATIONS });
}
