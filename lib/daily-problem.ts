import { encodeExample } from '@/lib/example-link';
import { methodById, type Method, type MethodId } from '@/lib/methods';

interface Problem {
  id: MethodId;
  tex: string;
  /** Form values of the method page. */
  input: object;
}

const root = (id: MethodId, tex: string, expression: string, a: string, b: string): Problem => ({
  id,
  tex: `${tex}=0,\\quad x\\in[${a};\\,${b}]`,
  input: { expression, a, b, epsilon: '0.001' },
});
const integral = (id: MethodId, tex: string, expression: string, a: string, b: string): Problem => ({
  id,
  tex: `\\int_{${a}}^{${b === 'pi' ? '\\pi' : b}}${tex}\\,dx`,
  input: { expression, a, b, n: '8' },
});
const ode = (id: MethodId, tex: string, expression: string, y0: string): Problem => ({
  id,
  tex: `y'=${tex},\\quad y(0)=${y0}`,
  input: { expression, x0: '0', xEnd: '1', y0, h: '0.1' },
});

// Written as LaTeX by hand, so the home page does not have to load the formula parser
export const DAILY_PROBLEMS: readonly Problem[] = [
  root('newton', String.raw`x-\cos x`, 'x - cos(x)', '0', '1'),
  integral('simpson', String.raw`\frac{1}{1+x^2}`, '1/(1+x^2)', '0', '1'),
  {
    id: 'seidel',
    tex: String.raw`\begin{cases}5x_1-x_2+x_3=7\\x_1+4x_2-x_3=6\\x_1-x_2+8x_3=10\end{cases}`,
    input: { matrix: [['5', '-1', '1'], ['1', '4', '-1'], ['1', '-1', '8']], rhs: ['7', '6', '10'], epsilon: '0.001' },
  },
  ode('runge-kutta', 'x+y', 'x + y', '1'),
  root('bisection', 'x^3-2x-5', 'x^3 - 2*x - 5', '2', '3'),
  {
    id: 'cubic-spline',
    tex: String.raw`\begin{array}{c|cccc}x&0&1&2&3\\\hline y&0&2&1&0\end{array}\quad S(1.5)=?`,
    input: { points: [['0', '0'], ['1', '2'], ['2', '1'], ['3', '0']].map(([x, y]) => ({ x, y })), target: '1.5' },
  },
  integral('trapezoid', String.raw`\sin x`, 'sin(x)', '0', 'pi'),
  root('chord', 'e^x-3x', 'exp(x) - 3*x', '0', '1'),
  ode('euler', String.raw`x\cdot y`, 'x*y', '1'),
  {
    id: 'danilevsky',
    tex: String.raw`A=\begin{pmatrix}2&1&0\\1&3&1\\0&1&4\end{pmatrix},\quad \lambda=?`,
    input: { matrix: [['2', '1', '0'], ['1', '3', '1'], ['0', '1', '4']] },
  },
  root('iteration', String.raw`\sqrt{x+1}-\frac1x`, 'sqrt(x+1) - 1/x', '0.5', '2'),
  integral('rectangles', String.raw`e^{-x^2}`, 'exp(-x^2)', '0', '1'),
  {
    id: 'lagrange',
    tex: String.raw`\begin{array}{c|ccc}x&1&2&4\\\hline y&1&4&16\end{array}\quad P(3)=?`,
    input: { points: [['1', '1'], ['2', '4'], ['4', '16']].map(([x, y]) => ({ x, y })), target: '3' },
  },
  ode('adams-predictor', 'x^2+y', 'x^2 + y', '1'),
];

const DAY_MS = 86_400_000;

/** The same problem for everyone on one calendar day; the list repeats when it ends. */
export function problemOfDay(date: Date): { method: Method; tex: string; href: string } {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
  const { id, tex, input } = DAILY_PROBLEMS[day % DAILY_PROBLEMS.length];
  const method = methodById(id);
  return { method, tex, href: `${method.href}?${encodeExample(input)}` };
}
