import { math } from '@/lib/math';
import { polynomialOf } from '@/lib/polynomial';
import { arg, joinSigned, num, polynomialTex, type Formula } from '@/lib/tex';

export type ExactSolution =
  | { found: true; fn: (x: number) => number; tex: string }
  /** `reasonKey` is a dictionary key that explains why there is no closed form. */
  | { found: false; reasonKey: string };

// Rounded for display; polynomials keep only what is visible in the formula
const poly = (coefficients: number[]) => polynomialTex(coefficients, (value) => num(value, 4));

/**
 * Closed-form solution of y′ = f(x, y), y(x₀) = y₀ for the two families met in coursework:
 * y′ = A·y + p(x) with a polynomial p, and y′ = g(x)·y with a polynomial g.
 */
export function findExactSolution(formula: Formula, x0: number, y0: number): ExactSolution {
  const none = (reason: string): ExactSolution => ({ found: false, reasonKey: `euler.exact_reason_${reason}` });
  try {
    const byY = math.simplify(math.derivative(formula.node, 'y'));
    if (math.simplify(math.derivative(byY, 'y')).toString() !== '0') return none('nonlinear_y');
    const slope = polynomialOf(byY);
    // f(x, 0) is everything that does not multiply y
    const free = polynomialOf(
      math.simplify(formula.node.transform((node) => (node.toString() === 'y' ? math.parse('0') : node))),
    );
    if (!slope || !free) return none('general');

    // y′ = A·y + p(x): try a polynomial particular solution, highest power first
    if (slope.length === 1) {
      const A = slope[0];
      if (A === 0) {
        const integral = [0, ...free.map((c, k) => c / (k + 1))];
        integral[0] = y0 - evaluate(integral, x0);
        return { found: true, fn: (x) => evaluate(integral, x), tex: `y(x) = ${poly(integral)}` };
      }
      const particular = new Array<number>(free.length).fill(0);
      for (let k = free.length - 1; k >= 0; k -= 1) {
        particular[k] = ((k + 1) * (particular[k + 1] ?? 0) - free[k]) / A;
      }
      const C = y0 - evaluate(particular, x0);
      const shift = x0 === 0 ? 'x' : `\\left(x - ${arg(x0, 4)}\\right)`;
      const rate = A === 1 ? '' : A === -1 ? '-' : num(A, 4);
      const growth = Math.abs(C) < 1e-12 ? '' : `${num(C, 4)}\\,e^{${rate}${shift}}`;
      const base = poly(particular);
      return {
        found: true,
        fn: (x) => evaluate(particular, x) + C * Math.exp(A * (x - x0)),
        tex: `y(x) = ${joinSigned([base === '0' ? '' : base, growth])}`,
      };
    }

    // y′ = g(x)·y
    if (free.every((c) => c === 0)) {
      const integral = [0, ...slope.map((c, k) => c / (k + 1))];
      integral[0] = -evaluate(integral, x0);
      return {
        found: true,
        fn: (x) => y0 * Math.exp(evaluate(integral, x)),
        tex: `y(x) = ${num(y0, 4)}\\,e^{${poly(integral)}}`,
      };
    }
    return none('cross');
  } catch {
    return none('general');
  }
}

function evaluate(coefficients: number[], x: number): number {
  return coefficients.reduceRight((sum, c) => sum * x + c, 0);
}
