import type { MathNode } from 'mathjs';

/** Coefficients by power: [c₀, c₁, c₂, …] means c₀ + c₁x + c₂x² + … */
export type Polynomial = number[];

const MAX_DEGREE = 40;

function trimmed(p: Polynomial): Polynomial {
  const scale = Math.max(...p.map(Math.abs), 0);
  const result = p.map((c) => (Math.abs(c) <= scale * 1e-14 ? 0 : c));
  while (result.length > 1 && result[result.length - 1] === 0) result.pop();
  return result;
}

/** p + scale·q */
export function polyAdd(p: Polynomial, q: Polynomial, scale = 1): Polynomial {
  return trimmed(
    Array.from(
      { length: Math.max(p.length, q.length) },
      (_, k) => (p[k] ?? 0) + scale * (q[k] ?? 0),
    ),
  );
}

export function polyMultiply(p: Polynomial, q: Polynomial): Polynomial {
  const result = new Array<number>(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => (result[i + j] += a * b)));
  return trimmed(result);
}

export function polyDerivative(p: Polynomial): Polynomial {
  return p.length > 1 ? p.slice(1).map((c, k) => c * (k + 1)) : [0];
}

/** Antiderivative without the constant. */
export function polyIntegral(p: Polynomial): Polynomial {
  return [0, ...p.map((c, k) => c / (k + 1))];
}

export function polyValue(p: Polynomial, x: number): number {
  return p.reduceRight((sum, c) => sum * x + c, 0);
}

interface Parts {
  args?: MathNode[];
  content?: MathNode;
  op?: string;
}

/** Expands an expression tree into a polynomial in x, or null when it is not one. */
export function polynomialOf(node: MathNode): Polynomial | null {
  const { args = [], content, op } = node as MathNode & Parts;
  if (node.type === 'ParenthesisNode' && content) return polynomialOf(content);

  let usesX = false;
  node.traverse((child) => {
    if (child.type === 'SymbolNode' && child.toString() === 'x') usesX = true;
  });
  if (!usesX) {
    const value = Number(node.evaluate());
    return Number.isFinite(value) ? [value] : null;
  }
  if (node.type === 'SymbolNode') return [0, 1];
  if (node.type !== 'OperatorNode') return null;

  const parts = args.map(polynomialOf);
  const [left, right] = parts;
  if (!left) return null;
  if (args.length === 1) {
    if (op === '-') return left.map((c) => -c);
    return op === '+' ? left : null;
  }
  if (!right || args.length !== 2) return null;
  if (op === '+') return polyAdd(left, right);
  if (op === '-') return polyAdd(left, right, -1);
  if (op === '*') {
    return left.length + right.length - 2 <= MAX_DEGREE ? polyMultiply(left, right) : null;
  }
  if (op === '/') {
    return right.length === 1 && right[0] !== 0 ? left.map((c) => c / right[0]) : null;
  }
  if (op === '^' && right.length === 1) {
    const power = right[0];
    if (!Number.isInteger(power) || power < 0 || (left.length - 1) * power > MAX_DEGREE) return null;
    let result: Polynomial = [1];
    for (let i = 0; i < power; i += 1) result = polyMultiply(result, left);
    return result;
  }
  return null;
}
