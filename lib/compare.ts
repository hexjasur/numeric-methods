import { calculateBisection } from '@/lib/bisection';
import { calculateChord } from '@/lib/chord';
import { solveEuler } from '@/lib/euler';
import { encodeExample } from '@/lib/example-link';
import { findExactSolution } from '@/lib/exact-ode';
import { calculateIteration } from '@/lib/iteration';
import { methodById, type MethodId } from '@/lib/methods';
import { calculateNewton } from '@/lib/newton';
import { parseOde, solveAdams, solveRungeKutta, type OdeInput } from '@/lib/ode';
import {
  MAX_INTERVALS,
  prepareQuadrature,
  solveRectangle,
  solveSimpson,
  solveTrapezoid,
  type QuadratureInput,
} from '@/lib/quadrature';
import type { RootInput } from '@/lib/root-problem';
import type { Formula } from '@/lib/tex';

// One problem solved by several methods. Every method keeps its own solver; this file only
// lines the answers up against the exact value.

export type CompareTopic = 'equations' | 'quadrature' | 'odes';

export interface ComparedMethod {
  id: MethodId;
  /** Dictionary key of the name; several variants may come from one method. */
  label: string;
  /** Opens the written solution of the same problem. */
  href: string;
  value: number | null;
  error: number | null;
  /** Iterations or evaluations of f, depending on the topic. */
  work: number;
  /** Error against the step number, the number of intervals or x. */
  errors: Array<readonly [x: number, error: number]>;
  /** Why this method cannot solve the problem. */
  cause: unknown;
}

export interface Comparison {
  methods: ComparedMethod[];
  best: ComparedMethod | null;
  reference: number | null;
}

type Outcome = Pick<ComparedMethod, 'value' | 'error' | 'work' | 'errors'>;

function attempt(
  id: MethodId,
  input: object,
  solve: () => Outcome,
  label = `nav.${methodById(id).key}`,
): ComparedMethod {
  const base = { id, label, href: `${methodById(id).href}?${encodeExample(input)}` };
  try {
    return { ...base, ...solve(), cause: null };
  } catch (cause) {
    return { ...base, value: null, error: null, work: 0, errors: [], cause };
  }
}

/** The one with the smallest score; methods without an answer do not take part. */
function winner(methods: ComparedMethod[], score: (method: ComparedMethod) => number | null) {
  let best: ComparedMethod | null = null;
  let lowest = Infinity;
  for (const method of methods) {
    const value = method.value === null ? null : score(method);
    if (value !== null && value < lowest) [best, lowest] = [method, value];
  }
  return best;
}

/** Nothing to compare when no method could solve the problem: the first reason is the error. */
function assertSolved(methods: ComparedMethod[]) {
  if (methods.every((method) => method.value === null)) throw methods[0].cause;
}

/** Continues from an approximate root with the secant method until the digits run out. */
function polishRoot(formula: Formula, start: number): number {
  const f = (x: number) => formula.value({ x });
  let [x0, x1] = [start + 1e-5 * Math.max(1, Math.abs(start)), start];
  let [f0, f1] = [f(x0), f(x1)];
  for (let i = 0; i < 50 && f1 !== 0 && f1 !== f0; i += 1) {
    const next = x1 - (f1 * (x1 - x0)) / (f1 - f0);
    const value = f(next);
    if (!(Math.abs(value) < Math.abs(f1))) break;
    [x0, f0, x1, f1] = [x1, f1, next, value];
  }
  return x1;
}

export function compareRoots(input: RootInput): Comparison {
  const { expression, a, b, epsilon } = input;
  // Each method is measured against the root it goes to: the interval may hold several
  const outcome = (formula: Formula, root: number, path: number[], work = path.length): Outcome => {
    const exact = polishRoot(formula, root);
    return {
      value: root,
      error: Math.abs(root - exact),
      work,
      errors: path.map((x, i) => [i + 1, Math.abs(x - exact)]),
    };
  };
  const methods = [
    attempt('bisection', input, () => {
      const { formula, root, steps } = calculateBisection(expression, a, b, epsilon);
      return outcome(formula, root, steps.map((step) => step.c));
    }),
    attempt('chord', input, () => {
      const { formula, root, steps } = calculateChord(expression, a, b, epsilon);
      return outcome(formula, root, steps.map((step) => step.c));
    }),
    attempt('newton', input, () => {
      const { formula, root, steps } = calculateNewton(expression, a, b, epsilon);
      return outcome(formula, root, steps.map((step) => step.nextX));
    }),
    attempt('iteration', input, () => {
      const { formula, root, steps } = calculateIteration(expression, a, b, epsilon);
      return outcome(formula, root, steps.slice(1).map((step) => step.x));
    }),
  ];
  assertSolved(methods);
  return { methods, best: winner(methods, (method) => method.work), reference: null };
}

/** Numbers of intervals for the error curve: 2, 4, 8, … */
const CURVE_POWERS = [1, 2, 3, 4, 5, 6, 7, 8];

export function compareQuadrature(input: QuadratureInput): Comparison {
  const exact = prepareQuadrature(input).reference;
  const reference = Number.isFinite(exact) ? exact : null;
  const rule = (id: MethodId, solve: (input: QuadratureInput) => { value: number; n: number }, label?: string) =>
    attempt(
      id,
      input,
      () => {
        const { value, n } = solve(input);
        return {
          value,
          error: reference === null ? null : Math.abs(value - reference),
          work: n + 1,
          errors:
            reference === null
              ? []
              : CURVE_POWERS.filter((k) => 2 ** k <= MAX_INTERVALS).map((k) => {
                  try {
                    return [k, Math.abs(solve({ ...input, n: String(2 ** k) }).value - reference)] as const;
                  } catch {
                    return [k, Number.NaN] as const;
                  }
                }),
        };
      },
      label,
    );
  const methods = [
    rule('rectangles', (form) => ({ value: solveRectangle(form).left, n: solveRectangle(form).n }), 'nb.left'),
    rule('rectangles', (form) => ({ value: solveRectangle(form).right, n: solveRectangle(form).n }), 'nb.right'),
    rule('trapezoid', (form) => ({ value: solveTrapezoid(form).integral, n: solveTrapezoid(form).n })),
    rule('simpson', (form) => ({ value: solveSimpson(form).integral, n: solveSimpson(form).n })),
  ];
  assertSolved(methods);
  return { methods, best: winner(methods, (method) => method.error), reference };
}

/** Steps of the fine Runge–Kutta run that stands in for a missing exact solution. */
const FINE_STEPS = 64;

export function compareOde(input: OdeInput): Comparison {
  const problem = parseOde(input);
  const { formula, x0, y0, xs } = problem;
  const exact = findExactSolution(formula, x0, y0);
  const solution = xs.map((x) => (exact.found ? exact.fn(x) : Number.NaN));
  solution[0] = y0;
  if (!exact.found) {
    // Fine steps between two neighbouring nodes, so the reference has a value at each x
    xs.slice(1).forEach((x, i) => {
      const from = xs[i];
      const fine = Array.from({ length: FINE_STEPS + 1 }, (_, k) => from + ((x - from) * k) / FINE_STEPS);
      try {
        const rows = solveRungeKutta({ ...problem, x0: from, y0: solution[i], xEnd: x, xs: fine });
        solution[i + 1] = rows[FINE_STEPS].y;
      } catch {
        // The solution leaves the range of numbers: the rest stays unknown
      }
    });
  }
  const last = solution[solution.length - 1];
  const outcome = (values: number[], perStep: number): Outcome => {
    const value = values[values.length - 1];
    return {
      value,
      error: Number.isFinite(last) ? Math.abs(value - last) : null,
      work: perStep,
      errors: values.slice(1).map((y, i) => [xs[i + 1], Math.abs(y - solution[i + 1])]),
    };
  };
  const steps = xs.length - 1;
  const methods = [
    attempt('euler', input, () => outcome(solveEuler(problem).map((row) => row.y), steps), 'nb.euler_simple'),
    attempt('euler', input, () => outcome(solveEuler(problem).map((row) => row.improved), 2 * steps), 'nb.euler_improved'),
    attempt('runge-kutta', input, () => outcome(solveRungeKutta(problem).map((row) => row.y), 4 * steps)),
    attempt('adams-predictor', input, () => {
      const rows = solveAdams(problem);
      // A started step takes four evaluations, a predicted one a single new value of f
      const work = rows.slice(1).reduce((sum, row) => sum + (row.startup ? 4 : 1), 0);
      return outcome(rows.map((row) => row.y), work);
    }),
  ];
  assertSolved(methods);
  return {
    methods,
    best: winner(methods, (method) => method.error),
    reference: Number.isFinite(last) ? last : null,
  };
}
