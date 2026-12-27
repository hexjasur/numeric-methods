import type { MathNode } from 'mathjs';
import { expandImplicitCalls, math, normalizeExpression } from '@/lib/math';

// Everything that turns numbers and typed expressions into LaTeX lives here, so every
// method writes its solution the same way.

const NOISE = 1e-12;

/** Rounded number for a formula. Very small and very large values use a power of ten. */
export function num(value: number, digits = 6): string {
  if (!Number.isFinite(value)) return '\\text{—}';
  const magnitude = Math.abs(value);
  if (magnitude < NOISE) return '0';
  if (magnitude >= 1e7 || magnitude < 0.5 * 10 ** -Math.min(digits, 4)) {
    const [mantissa, exponent] = value.toExponential(3).split('e');
    return `${Number(mantissa)}\\cdot 10^{${Number(exponent)}}`;
  }
  return String(Number(value.toFixed(digits)));
}

/** A number placed inside a product or after a sign: negatives and powers get brackets. */
export function arg(value: number, digits = 6): string {
  const tex = num(value, digits);
  return tex.startsWith('-') || tex.includes('cdot') ? `\\left(${tex}\\right)` : tex;
}

/** `= 0.5` for an exact value, `\approx 0.333333` when rounding dropped digits. */
export function eq(value: number, digits = 6): string {
  const tex = num(value, digits);
  const shown = tex.includes('cdot') ? Number(value.toExponential(3)) : Number(tex);
  const exact = Math.abs(value - shown) <= Math.max(NOISE, Math.abs(value) * 1e-13);
  return `${exact ? '=' : '\\approx'} ${tex}`;
}

/** Joins ready-made terms with the right signs: ['2', '-3x'] → `2 - 3x`. */
export function joinSigned(terms: string[]): string {
  const parts = terms.filter(Boolean);
  if (parts.length === 0) return '0';
  return parts
    .map((term, index) => {
      if (index === 0) return term;
      return term.startsWith('-') ? `- ${term.slice(1)}` : `+ ${term}`;
    })
    .join(' ');
}

/** Keeps the start and the end of a long list and puts `gap` between them. */
export function shorten<T>(items: T[], limit: number, gap: T): T[] {
  if (items.length <= limit) return items;
  const head = Math.ceil(limit / 2);
  return [...items.slice(0, head), gap, ...items.slice(items.length - (limit - head))];
}

/** `0.1 + 0.2 - 0.3`, with the middle of a long sum replaced by dots. */
export function sumOf(values: number[], digits = 6, limit = 10): string {
  return joinSigned(shorten(values.map((value) => num(value, digits)), limit, '\\cdots'));
}

// ───────── Typed expressions ─────────

export interface TexTerm {
  tex: string;
  /** Safe to put before u′ without brackets: x, 2, cos(x), x^{2} */
  atomic: boolean;
}

const ATOMIC_NODES = new Set(['SymbolNode', 'ConstantNode', 'FunctionNode', 'ParenthesisNode']);

function tidy(tex: string): string {
  return tex
    .replace(/\{\s+/g, '{')
    .replace(/\s+\}/g, '}')
    // mathjs marks implicit multiplication (2 x) with ~
    .replace(/\s*~\s*/g, '\\,')
    // mathjs renders single-letter names that collide with a unit abbreviation
    // (b, g, h, l, m, s, t, T, …) upright. Every symbol here is a plain variable, so
    // it stays italic. The braces are kept so `\cdot` does not swallow the letter.
    .replace(/\\mathrm(\{[a-zA-Z]\})/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// mathjs wraps arguments in \left( … \right); plain brackets read better: \cos(x)
function plainBrackets(tex: string): string {
  return tidy(tex.replace(/\\left\(\s*/g, '(').replace(/\s*\\right\)/g, ')'));
}

export function nodeTerm(node: MathNode): TexTerm {
  // -cos(x) counts as well: the minus becomes the sign of the whole term
  const base = 'fn' in node && node.fn === 'unaryMinus' && 'args' in node ? (node.args as MathNode[])[0] : node;
  const atomic = ATOMIC_NODES.has(base.type) || ('op' in base && base.op === '^');
  return { tex: plainBrackets(node.toTex()), atomic };
}

/** Accepts cosx, Pi and PI as well as cos(x) and pi. */
export function normalizeInput(source: string): string {
  return expandImplicitCalls(source).replace(/\bpi\b/gi, 'pi');
}

export function exprTex(source: string): TexTerm {
  return nodeTerm(math.parse(normalizeInput(source.trim())));
}

/** Live preview of a form field: `fallback` while empty, a question mark while invalid. */
export function fieldTerm(source: string, fallback: string): TexTerm {
  if (!source.trim()) return { tex: fallback, atomic: true };
  try {
    return exprTex(source);
  } catch {
    return { tex: '\\text{?}', atomic: true };
  }
}

/** Coefficient in front of a symbol: 1 is hidden, compound expressions get brackets. */
export function coefficientOf({ tex, atomic }: TexTerm, symbol: string): string {
  if (tex === '0') return '';
  if (tex === '1') return symbol;
  if (tex === '-1') return `-${symbol}`;
  return `${atomic ? tex : `\\left(${tex}\\right)`}\\,${symbol}`;
}

/** Left side of a₂u″ + a₁u′ + a₀u; zero terms are left out. */
export function operatorLhsTex(a2: TexTerm, a1: TexTerm, a0: TexTerm, symbol = 'u'): string {
  const terms = [
    coefficientOf(a2, `${symbol}''`),
    coefficientOf(a1, `${symbol}'`),
    coefficientOf(a0, symbol),
  ];
  return joinSigned(terms);
}

/** Exact fraction when the value has a small denominator, otherwise a decimal. */
export function fraction(value: number, digits = 8): string {
  const absolute = Math.abs(value);
  if (absolute < 1e-10) return '0';
  const sign = value < 0 ? '-' : '';
  for (let denominator = 1; denominator <= 4096; denominator += 1) {
    const numerator = Math.round(absolute * denominator);
    if (Math.abs(absolute - numerator / denominator) < 1e-9) {
      return `${sign}${denominator === 1 ? numerator : `\\frac{${numerator}}{${denominator}}`}`;
    }
  }
  return num(value, digits);
}

/** Polynomial from its coefficients (index = power), highest power first. */
export function polynomialTex(
  coefficients: number[],
  format: (value: number) => string = num,
  variableName = 'x',
): string {
  const terms = coefficients
    .map((coefficient, power) => {
      const value = format(coefficient);
      if (value === '0') return '';
      if (power === 0) return value;
      const variable = power === 1 ? variableName : `${variableName}^{${power}}`;
      if (value === '1') return variable;
      if (value === '-1') return `-${variable}`;
      return `${value}${variable}`;
    })
    .reverse();
  return joinSigned(terms);
}

// ───────── Substitution: formula → numbers → arithmetic → value ─────────

export type Scope = Record<string, number>;

interface ParentNode {
  args?: MathNode[];
  content?: MathNode;
  op?: string;
}

const partsOf = (node: MathNode) => node as MathNode & ParentNode;

function strip(node: MathNode): MathNode {
  const { content } = partsOf(node);
  return node.type === 'ParenthesisNode' && content ? strip(content) : node;
}

function dropExtraBrackets(tex: string): string {
  return tidy(tex)
    .replace(/\\left\(\\left\(([^()]*)\\right\)\\right\)/g, '\\left($1\\right)')
    .replace(/(\^|\\frac)\{\\left\(([^()]*)\\right\)\}/g, '$1{$2}')
    .replace(/^\\left\((-[\d.]+)\\right\)(?=\s*(?:[+-]|$))/, '$1')
    .replace(/([{(])\\left\((-[\d.]+)\\right\)(?=\s*[+-])/g, '$1$2');
}

function substituted(node: MathNode, scope: Scope, digits: number): string {
  const tex = node.toTex({
    parenthesis: 'auto',
    implicit: 'show',
    handler: (child: MathNode) => {
      const { name } = child as MathNode & { name?: string };
      return child.type === 'SymbolNode' && name !== undefined && name in scope
        ? arg(scope[name], digits)
        : undefined;
    },
  });
  return dropExtraBrackets(tex);
}

// One line of mental arithmetic: every outer term is worked out, the outer operation is left.
function reduced(node: MathNode, scope: Scope, digits: number): string | null {
  const value = (child: MathNode) => Number(child.evaluate({ ...scope }));
  const target = strip(node);
  const { args, op } = partsOf(target);
  if (!args?.length) return null;

  if (target.type === 'FunctionNode') {
    if (args.length !== 1) return null;
    const inner = args[0];
    return dropExtraBrackets(
      target.toTex({
        handler: (child: MathNode) => (child === inner ? num(value(inner), digits) : undefined),
      }),
    );
  }
  if (op === '+' || op === '-') {
    const collect = (child: MathNode, sign: 1 | -1): number[] => {
      const inner = strip(child);
      const parts = partsOf(inner);
      if (parts.op === '+' && parts.args?.length === 2) {
        return [...collect(parts.args[0], sign), ...collect(parts.args[1], sign)];
      }
      if (parts.op === '-' && parts.args?.length === 2) {
        return [...collect(parts.args[0], sign), ...collect(parts.args[1], sign === 1 ? -1 : 1)];
      }
      return [sign * value(inner)];
    };
    const terms = collect(target, 1);
    return terms.length > 1 ? joinSigned(terms.map((term) => num(term, digits))) : null;
  }
  if (args.length !== 2) return null;
  const [left, right] = args;
  if (op === '*') return `${arg(value(left), digits)}\\cdot ${arg(value(right), digits)}`;
  if (op === '/') return `\\frac{${num(value(left), digits)}}{${num(value(right), digits)}}`;
  if (op === '^') return `{${arg(value(left), digits)}}^{${num(value(right), digits)}}`;
  return null;
}

/**
 * Works out an expression the way it is done on paper, one part per line:
 * `0.5^{3} + 0.5 - 1`, `= 0.125 + 0.5 - 1`, `= -0.375`.
 */
function workOut(node: MathNode, scope: Scope, digits: number): string[] {
  const value = Number(node.evaluate({ ...scope }));
  const first = substituted(node, scope, digits);
  const result = num(value, digits);
  if (first === result) return [result];
  const middle = reduced(node, scope, digits);
  const showMiddle = middle !== null && middle !== first && middle !== result;
  return [first, showMiddle ? `= ${middle}` : '', eq(value, digits)].filter(Boolean);
}

/** Characters a part takes on paper, without the names of LaTeX commands. */
const printedLength = (tex: string): number => tex.replace(/\\[a-z]+/g, '').length;

/** A long sum the page can continue on the next line; fractions and roots cannot be split. */
function wraps(tex: string): boolean {
  let outer = tex.replace(/\\left\([^()]*\\right\)/g, '');
  if (tex.includes('\\begin')) return false;
  while (/\{[^{}]*\}/.test(outer)) outer = outer.replace(/\{[^{}]*\}/g, '');
  return printedLength(tex) > 40 && /[+-]/.test(outer) && !outer.includes('\\left');
}

/**
 * Joins the parts of a calculation: on one line while it is short, otherwise one part
 * per line with the equality signs under each other. Aligned rows cannot wrap, so a very
 * long sum stays an ordinary line that continues below.
 */
export function chain(left: string, ...parts: string[]): string {
  const signed = parts.map((part) => (/^(=|\\approx)/.test(part) ? part : `= ${part}`));
  if (parts.length < 2 || printedLength(parts.join('')) < 70 || parts.some(wraps)) {
    return [left, ...signed].join(' ');
  }
  return `\\begin{aligned}${left} &${signed.join(' \\\\ &')}\\end{aligned}`;
}

export interface Formula {
  node: MathNode;
  tex: string;
  /** Substitution, arithmetic and value as separate parts, for `chain`. */
  at: (scope: Scope, digits?: number) => string[];
  value: (scope: Scope) => number;
}

/** Parses a typed expression once and exposes its LaTeX, value and worked substitution. */
export function formulaOf(expression: string): Formula {
  return fromNode(math.parse(normalizeExpression(expression)));
}

function fromNode(node: MathNode): Formula {
  const compiled = node.compile();
  return {
    node,
    tex: plainBrackets(node.toTex({ parenthesis: 'auto' })),
    at: (scope, digits = 6) => workOut(node, scope, digits),
    value: (scope) => Number(compiled.evaluate({ ...scope })),
  };
}

/** Symbolic derivative, or null when Math.js has no rule for the function. */
export function derivativeOf(formula: Formula, variable = 'x'): Formula | null {
  try {
    return fromNode(math.derivative(formula.node, variable));
  } catch {
    return null;
  }
}

export const matrixTex = (matrix: number[][], digits = 6): string =>
  `\\begin{pmatrix}${matrix.map((row) => row.map((value) => num(value, digits)).join(' & ')).join(' \\\\ ')}\\end{pmatrix}`;

export const vectorTex = (vector: number[], digits = 6): string =>
  matrixTex(vector.map((value) => [value]), digits);

/** Live preview of u(x) = f(x) + λ∫K(x, s)u(s)ds while the fields are being filled. */
export function integralEquationPreview(input: Record<'f' | 'kernel' | 'lambda' | 'a' | 'b', string>): string {
  const f = fieldTerm(input.f, 'f(x)').tex;
  const kernel = fieldTerm(input.kernel, 'K(x,s)');
  const K = kernel.atomic && !kernel.tex.startsWith('-') ? kernel.tex : `\\left(${kernel.tex}\\right)`;
  const integral = `\\int_{${fieldTerm(input.a, 'a').tex}}^{${fieldTerm(input.b, 'b').tex}}${K}\\,u(s)\\,ds`;
  const lambda = fieldTerm(input.lambda, '\\lambda');
  return `u(x) = ${joinSigned([f === '0' ? '' : f, coefficientOf(lambda, integral)])}`;
}
