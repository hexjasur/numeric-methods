import type { MathNode } from 'mathjs';

// Taylor series of a kernel K(x, s) around (0, 0): c[i][j] stands before xⁱsʲ.

export const SERIES_ORDER = 24;
const SIZE = SERIES_ORDER + 1;
export type Series = number[][];

const constant = (value: number): Series =>
  Array.from({ length: SIZE }, (_, i) => Array.from({ length: SIZE }, (_, j) => (i + j === 0 ? value : 0)));

const combine = (p: Series, q: Series, scale: number): Series =>
  p.map((row, i) => row.map((value, j) => value + scale * q[i][j]));

function multiply(p: Series, q: Series): Series {
  const result = constant(0);
  const right = q.flatMap((row, i) => row.flatMap((value, j) => (value === 0 ? [] : [[i, j, value] as const])));
  p.forEach((row, i) =>
    row.forEach((value, j) => {
      if (value === 0) return;
      for (const [k, l, other] of right) {
        if (i + k < SIZE && j + l < SIZE) result[i + k][j + l] += value * other;
      }
    }),
  );
  return result;
}

/** Σ aₖ·(g − g₀)ᵏ, where aₖ are the Taylor coefficients of the outer function at g₀. */
function compose(g: Series, coefficient: (k: number, g0: number) => number): Series | null {
  const g0 = g[0][0];
  const rest = combine(g, constant(g0), -1);
  let result = constant(0);
  for (let k = 2 * SERIES_ORDER; k >= 0; k -= 1) {
    const value = coefficient(k, g0);
    if (!Number.isFinite(value)) return null;
    result = multiply(result, rest);
    result[0][0] += value;
  }
  return result;
}

const factorial = (k: number): number => (k < 2 ? 1 : k * factorial(k - 1));
const cycle = (k: number, g0: number) => [Math.sin(g0), Math.cos(g0), -Math.sin(g0), -Math.cos(g0)][k % 4];

function binomial(p: number, k: number): number {
  let result = 1;
  for (let i = 0; i < k; i += 1) result *= (p - i) / (i + 1);
  return result;
}

const powerOf = (g: Series, p: number) =>
  compose(g, (k, g0) => {
    const c = binomial(p, k);
    return c === 0 ? 0 : c * g0 ** (p - k);
  });
const quotient = (p: Series | null, q: Series | null) => {
  const inverse = q && powerOf(q, -1);
  return p && inverse && multiply(p, inverse);
};
const sin = (g: Series) => compose(g, (k, g0) => cycle(k, g0) / factorial(k));
const cos = (g: Series) => compose(g, (k, g0) => cycle(k + 1, g0) / factorial(k));
const hyperbolic = (sign: 1 | -1) => (g: Series) =>
  compose(g, (k, g0) => (Math.exp(g0) + sign * (k % 2 ? -1 : 1) * Math.exp(-g0)) / 2 / factorial(k));

const FUNCTIONS: Partial<Record<string, (g: Series) => Series | null>> & Record<'exp' | 'log', (g: Series) => Series | null> = {
  exp: (g) => compose(g, (k, g0) => Math.exp(g0) / factorial(k)),
  log: (g) =>
    g[0][0] > 0 ? compose(g, (k, g0) => (k === 0 ? Math.log(g0) : (k % 2 ? 1 : -1) / (k * g0 ** k))) : null,
  sqrt: (g) => (g[0][0] > 0 ? powerOf(g, 0.5) : null),
  sin,
  cos,
  tan: (g) => quotient(sin(g), cos(g)),
  sinh: hyperbolic(-1),
  cosh: hyperbolic(1),
  tanh: (g) => quotient(hyperbolic(-1)(g), hyperbolic(1)(g)),
  atan: (g) =>
    g[0][0] === 0 ? compose(g, (k) => (k % 2 === 0 ? 0 : (k % 4 === 1 ? 1 : -1) / k)) : null,
};

interface Parts {
  args?: MathNode[];
  content?: MathNode;
  op?: string;
  name?: string;
  fn?: { name?: string };
}

/** Null when the function has no Taylor series at (0, 0), e.g. ln(xs) or 1/(x + s). */
export function seriesOf(node: MathNode): Series | null {
  const { args = [], content, op, name, fn } = node as MathNode & Parts;
  if (node.type === 'ParenthesisNode' && content) return seriesOf(content);
  if (node.type === 'SymbolNode' && (name === 'x' || name === 's')) {
    const result = constant(0);
    if (name === 'x') result[1][0] = 1;
    else result[0][1] = 1;
    return result;
  }
  if (node.type === 'SymbolNode' || node.type === 'ConstantNode') {
    const value = Number(node.evaluate());
    return Number.isFinite(value) ? constant(value) : null;
  }
  if (node.type === 'FunctionNode') {
    const outer = FUNCTIONS[fn?.name ?? ''];
    const inner = args.length === 1 ? seriesOf(args[0]) : null;
    return outer && inner ? outer(inner) : null;
  }
  if (node.type !== 'OperatorNode') return null;

  const left = seriesOf(args[0]);
  if (!left) return null;
  if (args.length === 1) return op === '-' ? combine(constant(0), left, -1) : op === '+' ? left : null;
  const right = seriesOf(args[1]);
  if (!right) return null;
  if (op === '+') return combine(left, right, 1);
  if (op === '-') return combine(left, right, -1);
  if (op === '*') return multiply(left, right);
  if (op === '/') return quotient(left, right);
  if (op !== '^') return null;
  const isConstant = right.every((row, i) => row.every((value, j) => i + j === 0 || value === 0));
  if (isConstant && (right[0][0] >= 0 && Number.isInteger(right[0][0]))) {
    if (right[0][0] > 2 * SERIES_ORDER) return null;
    let result = constant(1);
    for (let k = 0; k < right[0][0]; k += 1) result = multiply(result, left);
    return result;
  }
  if (left[0][0] <= 0 && !(isConstant && left[0][0] !== 0 && Number.isInteger(right[0][0]))) return null;
  if (isConstant) return powerOf(left, right[0][0]);
  const log = FUNCTIONS.log(left);
  return log && FUNCTIONS.exp(multiply(right, log));
}
