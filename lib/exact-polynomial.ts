import type { MathNode } from 'mathjs';
import { math, normalizeExpression } from '@/lib/math';
import { joinSigned, num } from '@/lib/tex';

// Polynomials in x and s with exact fractions. Successive approximations of an integral
// equation stay polynomials, so every iterate can be written the way it is done on paper:
// 1 - x²/2 + x⁴/24 instead of rounded decimals.

export interface Frac {
  n: bigint;
  d: bigint;
}

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TEN = BigInt(10);

const gcd = (a: bigint, b: bigint): bigint => {
  let [p, q] = [a < ZERO ? -a : a, b];
  while (q !== ZERO) [p, q] = [q, p % q];
  return p;
};

function frac(n: bigint, d: bigint = ONE): Frac {
  const sign = d < ZERO ? -ONE : ONE;
  const divisor = gcd(n, d < ZERO ? -d : d) || ONE;
  return { n: (sign * n) / divisor, d: (sign * d) / divisor };
}

const fracAdd = (p: Frac, q: Frac) => frac(p.n * q.d + q.n * p.d, p.d * q.d);
const fracMultiply = (p: Frac, q: Frac) => frac(p.n * q.n, p.d * q.d);

/** Digits kept when a long fraction is turned into an ordinary number. */
const SCALE = BigInt(10) ** BigInt(25);

export function fracValue({ n, d }: Frac): number {
  const direct = Number(n) / Number(d);
  return Number.isFinite(direct) ? direct : Number((n * SCALE) / d) / Number(SCALE);
}

function decimalToFrac(value: number): Frac | null {
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(value));
  if (!match) return null;
  const [, sign, whole, part = '', exponent = '0'] = match;
  const digits = BigInt(`${whole}${part}`) * (sign ? -ONE : ONE);
  const power = Number(exponent) - part.length;
  if (Math.abs(power) > 40) return null;
  return power >= 0 ? frac(digits * TEN ** BigInt(power)) : frac(digits, TEN ** BigInt(-power));
}

/** Term c·xⁱ·sʲ */
export interface Term {
  i: number;
  j: number;
  c: Frac;
}
/** Sorted by the power of s, then by the power of x; zero terms are left out. */
export type ExactPolynomial = Term[];

const MAX_DEGREE = 120;

function collect(terms: Term[]): ExactPolynomial {
  const sums = new Map<string, Term>();
  for (const term of terms) {
    const key = `${term.i},${term.j}`;
    const known = sums.get(key);
    sums.set(key, known ? { ...term, c: fracAdd(known.c, term.c) } : term);
  }
  return [...sums.values()]
    .filter(({ c }) => c.n !== ZERO)
    .sort((p, q) => p.j - q.j || p.i - q.i);
}

export const add = (p: ExactPolynomial, q: ExactPolynomial) => collect([...p, ...q]);
export const multiply = (p: ExactPolynomial, q: ExactPolynomial) =>
  collect(p.flatMap((a) => q.map((b) => ({ i: a.i + b.i, j: a.j + b.j, c: fracMultiply(a.c, b.c) }))));
const constant = (c: Frac): ExactPolynomial => collect([{ i: 0, j: 0, c }]);

export const degree = (p: ExactPolynomial) => p.reduce((max, { i, j }) => Math.max(max, i + j), 0);

/** u(x) → u(s) */
export const inS = (p: ExactPolynomial): ExactPolynomial =>
  collect(p.map(({ i, j, c }) => ({ i: 0, j: i + j, c })));

/** Antiderivative with respect to s. */
export const integrateS = (p: ExactPolynomial): ExactPolynomial =>
  p.map(({ i, j, c }) => ({ i, j: j + 1, c: fracMultiply(c, frac(ONE, BigInt(j + 1))) }));

/** Puts a number, or x itself, in place of s. */
export function substituteS(p: ExactPolynomial, at: Frac | 'x'): ExactPolynomial {
  return collect(
    p.map(({ i, j, c }) =>
      at === 'x'
        ? { i: i + j, j: 0, c }
        : { i, j: 0, c: fracMultiply(c, frac(at.n ** BigInt(j), at.d ** BigInt(j))) },
    ),
  );
}

export const negate = (p: ExactPolynomial): ExactPolynomial =>
  p.map((term) => ({ ...term, c: { n: -term.c.n, d: term.c.d } }));

export function evaluate(p: ExactPolynomial, x: number, s = 0): number {
  return p.reduce((sum, { i, j, c }) => sum + fracValue(c) * x ** i * s ** j, 0);
}

interface Parts {
  args?: MathNode[];
  content?: MathNode;
  op?: string;
  name?: string;
  value?: unknown;
}

/** Expands a tree into a polynomial in x and s, or null when it is not one. */
export function exactPolynomialOf(node: MathNode): ExactPolynomial | null {
  const { args = [], content, op, name, value } = node as MathNode & Parts;
  if (node.type === 'ParenthesisNode' && content) return exactPolynomialOf(content);
  if (node.type === 'ConstantNode') {
    const c = typeof value === 'number' ? decimalToFrac(value) : null;
    return c && constant(c);
  }
  if (node.type === 'SymbolNode') {
    if (name === 'x') return [{ i: 1, j: 0, c: frac(ONE) }];
    return name === 's' ? [{ i: 0, j: 1, c: frac(ONE) }] : null;
  }
  if (node.type !== 'OperatorNode') return null;

  const left = exactPolynomialOf(args[0]);
  if (!left) return null;
  if (args.length === 1) return op === '-' ? negate(left) : op === '+' ? left : null;
  const right = exactPolynomialOf(args[1]);
  if (!right) return null;
  if (op === '+') return add(left, right);
  if (op === '-') return add(left, negate(right));
  if (op === '*') return degree(left) + degree(right) <= MAX_DEGREE ? multiply(left, right) : null;
  if (degree(right) > 0) return null;
  const c = right[0]?.c ?? frac(ZERO);
  if (op === '/') return c.n === ZERO ? null : multiply(left, constant(frac(c.d, c.n)));
  if (op !== '^' || c.d !== ONE || c.n < ZERO) return null;
  const power = Number(c.n);
  if (power > MAX_DEGREE || degree(left) * power > MAX_DEGREE) return null;
  let result = constant(frac(ONE));
  for (let k = 0; k < power; k += 1) result = multiply(result, left);
  return result;
}

export function parseExactPolynomial(expression: string): ExactPolynomial | null {
  try {
    return exactPolynomialOf(math.parse(normalizeExpression(expression)));
  } catch {
    return null;
  }
}

/** A number such as 0.5 or 1/3 as a fraction; null for pi and other irrational values. */
export function parseFrac(expression: string): Frac | null {
  const p = parseExactPolynomial(expression);
  if (!p || degree(p) > 0) return null;
  return p[0]?.c ?? frac(ZERO);
}

const MAX_DENOMINATOR = 10_000_000;

/** `\frac{1}{24}`, or a rounded number when the fraction is too long to read. */
export function fracTex(c: Frac): string {
  const [n, d] = [Number(c.n), Number(c.d)];
  if (d === 1 && Math.abs(n) < 1e7) return String(n);
  if (d > MAX_DENOMINATOR || Math.abs(n) > MAX_DENOMINATOR) return num(fracValue(c));
  return `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
}

const power = (name: string, k: number) => (k === 0 ? '' : k === 1 ? name : `${name}^{${k}}`);

/** Lowest powers first, as a series is written. The middle of a long one becomes dots. */
export function exactTex(p: ExactPolynomial, variable: 'x' | 's' = 'x', limit = 9): string {
  const terms = p.map(({ i, j, c }) => {
    const value = fracTex(c);
    const letters = `${power(variable, i)}${power('s', j)}`;
    if (!letters) return value;
    if (value === '1') return letters;
    if (value === '-1') return `-${letters}`;
    return `${value}${value.includes('cdot') ? '\\,' : ''}${letters}`;
  });
  if (terms.length <= limit) return joinSigned(terms);
  return joinSigned([...terms.slice(0, limit - 2), '\\cdots', terms[terms.length - 1]]);
}
