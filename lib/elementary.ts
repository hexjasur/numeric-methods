import type { MathNode } from 'mathjs';
import { polyAdd, polyDerivative, polyMultiply, polyValue, type Polynomial } from '@/lib/polynomial';
import { fraction, joinSigned, polynomialTex } from '@/lib/tex';

// Sums of p(v)·sin(cv), p(v)·cos(cv), p(v)·e^{cv} and p(v). Their integrals are found by
// repeated integration by parts, so they can be shown as an exact antiderivative.

type Kind = '1' | 'sin' | 'cos' | 'exp';
interface ElementaryTerm {
  kind: Kind;
  c: number;
  p: Polynomial;
}
export type Elementary = ElementaryTerm[];

const isZero = (p: Polynomial) => p.every((value) => value === 0);

function collect(terms: Elementary): Elementary {
  const result: Elementary = [];
  for (const term of terms) {
    const same = result.find(({ kind, c }) => kind === term.kind && c === term.c);
    if (same) same.p = polyAdd(same.p, term.p);
    else result.push({ ...term });
  }
  return result.filter(({ p }) => !isZero(p));
}

export const polynomialPart = (p: Polynomial): Elementary => collect([{ kind: '1', c: 0, p }]);

/** The polynomial when there is nothing else in the sum. */
export function asPolynomial(e: Elementary): Polynomial | null {
  if (e.length === 0) return [0];
  return e.length === 1 && e[0].kind === '1' ? e[0].p : null;
}

export function multiplyElementary(left: Elementary, right: Elementary): Elementary | null {
  const [p, q] = [asPolynomial(left), asPolynomial(right)];
  if (p) return collect(right.map((term) => ({ ...term, p: polyMultiply(term.p, p) })));
  return q && collect(left.map((term) => ({ ...term, p: polyMultiply(term.p, q) })));
}

interface Parts {
  args?: MathNode[];
  content?: MathNode;
  op?: string;
  name?: string;
  fn?: { name?: string };
}

export function elementaryOf(node: MathNode, variable: string): Elementary | null {
  const { args = [], content, op, name, fn } = node as MathNode & Parts;
  if (node.type === 'ParenthesisNode' && content) return elementaryOf(content, variable);

  const uses = node.filter((child) => (child as MathNode & Parts).name === variable && child.type === 'SymbolNode');
  if (uses.length === 0) {
    const value = Number(node.evaluate());
    return Number.isFinite(value) ? polynomialPart([value]) : null;
  }
  if (node.type === 'SymbolNode') return name === variable ? polynomialPart([0, 1]) : null;

  /** c when the node is c·v */
  const rate = (inner: MathNode): number | null => {
    const e = elementaryOf(inner, variable);
    const p = e && asPolynomial(e);
    return p && p.length === 2 && p[0] === 0 ? p[1] : null;
  };
  if (node.type === 'FunctionNode') {
    const kind = fn?.name;
    if ((kind !== 'sin' && kind !== 'cos' && kind !== 'exp') || args.length !== 1) return null;
    const c = rate(args[0]);
    return c === null ? null : [{ kind, c, p: [1] }];
  }
  if (node.type !== 'OperatorNode') return null;

  if (op === '^' && (args[0] as MathNode & Parts).name === 'e') {
    const c = rate(args[1]);
    return c === null ? null : [{ kind: 'exp', c, p: [1] }];
  }
  const left = elementaryOf(args[0], variable);
  if (!left) return null;
  const scaled = (e: Elementary, factor: number) =>
    collect(e.map((term) => ({ ...term, p: term.p.map((value) => value * factor) })));
  if (args.length === 1) return op === '-' ? scaled(left, -1) : op === '+' ? left : null;
  const right = elementaryOf(args[1], variable);
  if (!right) return null;
  if (op === '+') return collect([...left, ...right]);
  if (op === '-') return collect([...left, ...scaled(right, -1)]);
  if (op === '*') return multiplyElementary(left, right);
  const number = asPolynomial(right);
  if (!number || number.length !== 1) return null;
  if (op === '/') return number[0] === 0 ? null : scaled(left, 1 / number[0]);
  const base = asPolynomial(left);
  if (op !== '^' || !base || !Number.isInteger(number[0]) || number[0] < 0 || number[0] > 20) return null;
  let result: Polynomial = [1];
  for (let k = 0; k < number[0]; k += 1) result = polyMultiply(result, base);
  return polynomialPart(result);
}

export function antiderivative(e: Elementary): Elementary {
  return collect(
    e.flatMap(({ kind, c, p }): Elementary => {
      if (kind === '1') return [{ kind, c, p: [0, ...p.map((value, k) => value / (k + 1))] }];
      // P/c, P′/c², P″/c³, …
      const chain: Polynomial[] = [];
      let derivative = p;
      for (let k = 1; ; k += 1) {
        chain.push(derivative.map((value) => value / c ** k));
        if (derivative.length === 1) break;
        derivative = polyDerivative(derivative);
      }
      const pick = (sign: (k: number) => number) =>
        chain.reduce<Polynomial>((sum, item, k) => polyAdd(sum, item, sign(k)), [0]);
      if (kind === 'exp') return [{ kind, c, p: pick((k) => (k % 2 === 0 ? 1 : -1)) }];
      const even = pick((k) => (k % 2 === 1 ? 0 : k % 4 === 0 ? 1 : -1));
      const odd = pick((k) => (k % 2 === 0 ? 0 : k % 4 === 1 ? 1 : -1));
      return kind === 'sin'
        ? [
            { kind: 'cos', c, p: even.map((value) => -value) },
            { kind: 'sin', c, p: odd },
          ]
        : [
            { kind: 'sin', c, p: even },
            { kind: 'cos', c, p: odd },
          ];
    }),
  );
}

const FUNCTIONS = { sin: Math.sin, cos: Math.cos, exp: Math.exp, '1': () => 1 };

export const elementaryValue = (e: Elementary, v: number) =>
  e.reduce((sum, { kind, c, p }) => sum + polyValue(p, v) * FUNCTIONS[kind](c * v), 0);

export function elementaryTex(e: Elementary, variable: string): string {
  return joinSigned(
    e.map(({ kind, c, p }) => {
      const poly = polynomialTex(p, fraction, variable);
      if (kind === '1') return poly;
      const rate = fraction(c);
      const inner = rate === '1' ? variable : rate === '-1' ? `-${variable}` : `${rate}${variable}`;
      const letter = kind === 'exp' ? `e^{${inner}}` : c < 0 ? `\\${kind}(${inner})` : `\\${kind} ${inner}`;
      if (poly === '1') return letter;
      if (poly === '-1') return `-${letter}`;
      return p.filter((value) => value !== 0).length === 1
        ? `${poly}\\,${letter}`
        : `\\left(${poly}\\right)${letter}`;
    }),
  );
}
