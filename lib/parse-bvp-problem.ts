import { InputError } from '@/lib/errors';
import type { BvpInput } from '@/lib/bvp-finite-difference';

export const DEFAULT_BVP_INTERVALS = 4;

function decimal(value: string): number {
  return Number(value.trim().replace(',', '.'));
}

function normalizeExpression(value: string): string {
  return value.trim().replace(/\s+/g, ' ').replace(/,(?=\d)/g, '.');
}

function parseBoundary(line: string): { x: number; y: number; derivative: number; rhs: number } | null {
  const [leftRaw, rightRaw, ...extra] = line.split('=');
  if (!leftRaw || rightRaw === undefined || extra.length) return null;
  const left = leftRaw.replace(/[′’]/g, "'");
  const pattern = /([+-]?\s*(?:(?:\d+(?:[.,]\d+)?)\s*\*?\s*)?)y\s*('?)\s*\(\s*(\d+(?:[.,]\d+)?)\s*\)/g;
  let point: number | null = null;
  let y = 0;
  let derivative = 0;
  for (const match of left.matchAll(pattern)) {
    const x = decimal(match[3]);
    if (!Number.isFinite(x)) throw new InputError('bvp.err_boundary', { line });
    if (point !== null && Math.abs(point - x) > 1e-10) {
      throw new InputError('bvp.err_one_point', { line });
    }
    point = x;
    const rawCoefficient = match[1].replace(/\s|\*/g, '');
    const coefficient = rawCoefficient === '' || rawCoefficient === '+' ? 1 : rawCoefficient === '-' ? -1 : decimal(rawCoefficient);
    if (!Number.isFinite(coefficient)) throw new InputError('bvp.err_boundary', { line });
    if (match[2]) derivative += coefficient;
    else y += coefficient;
  }
  if (point === null) return null;
  const remainder = left.replace(pattern, '').replace(/[+\-\s*]/g, '');
  if (remainder) throw new InputError('bvp.err_boundary', { line });
  const rhs = decimal(normalizeExpression(rightRaw));
  if (!Number.isFinite(rhs)) throw new InputError('bvp.err_boundary', { line });
  if (y === 0 && derivative === 0) throw new InputError('bvp.err_boundary', { line });
  return { x: point, y, derivative, rhs };
}

function splitTerms(expression: string): string[] {
  const normalized = expression.replace(/\s+/g, '');
  const terms: string[] = [];
  let depth = 0;
  let start = 0;

  for (let index = 0; index < normalized.length; index += 1) {
    const character = normalized[index];
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;

    if (
      depth === 0 &&
      index > start &&
      (character === '+' || character === '-') &&
      normalized[index - 1]?.toLowerCase() !== 'e'
    ) {
      terms.push(normalized.slice(start, index));
      start = index;
    }
  }

  terms.push(normalized.slice(start));
  return terms.filter(Boolean);
}

function coefficientOf(term: string, marker: string): string {
  const markerIndex = term.indexOf(marker);
  const raw = term.slice(0, markerIndex).replace(/\*+$/g, '');
  if (raw === '' || raw === '+') return '1';
  if (raw === '-') return '-1';
  return raw.replace(/(\d)([a-zA-Z(])/g, '$1*$2');
}

function parseOde(line: string): { p: string; q: string; f: string } {
  const normalized = line
    .replace(/[′’]/g, "'")
    .replace(/[″“”]/g, "''")
    .replace(/\s+/g, ' ');
  const equation = normalized.split('=');
  if (equation.length !== 2 || !equation[0].includes("''")) {
    throw new InputError('bvp.err_equation');
  }
  const lhs = equation[0].replace(/y\s*''/g, '').trim();
  const pTerms: string[] = [];
  const qTerms: string[] = [];
  for (const term of splitTerms(lhs)) {
    if (term.includes("y'")) pTerms.push(coefficientOf(term, "y'"));
    else if (term.includes('y')) qTerms.push(coefficientOf(term, 'y'));
    else if (term) throw new InputError('bvp.err_term', { term });
  }
  const rhs = normalizeExpression(equation[1]);
  if (!rhs) throw new InputError('bvp.err_equation');
  return { p: pTerms.join(' + ').replace(/\+ -/g, '- ') || '0', q: qTerms.join(' + ').replace(/\+ -/g, '- ') || '0', f: rhs };
}

export function parseBvpProblem(text: string, current: BvpInput): BvpInput {
  const lines = text.split(/[\n;]/).map((line) => line.trim()).filter(Boolean);
  const stepLine = text.match(/\bh\s*=\s*(\d+(?:[.,]\d+)?)/i);
  const requestedStep = stepLine ? decimal(stepLine[1]) : null;
  if (requestedStep !== null && (!Number.isFinite(requestedStep) || requestedStep <= 0)) {
    throw new InputError('errors.positive', { label: 'h' });
  }

  const odeLine = lines.find((line) => /y\s*[′’]{2}|y\s*''/.test(line));
  if (!odeLine) throw new InputError('bvp.err_equation');
  const ode = parseOde(odeLine);
  const boundaries = lines.map((line) => parseBoundary(line)).filter((item) => item !== null);
  if (boundaries.length !== 2) throw new InputError('bvp.err_two_boundaries');
  const [first, second] = boundaries.sort((a, b) => a.x - b.x);
  if (first.x >= second.x) throw new InputError('errors.order');
  const intervalCount = requestedStep === null
    ? DEFAULT_BVP_INTERVALS
    : (second.x - first.x) / requestedStep;
  const roundedCount = Math.round(intervalCount);
  if (roundedCount < 2 || roundedCount > 80 || Math.abs(intervalCount - roundedCount) > 1e-8) {
    throw new InputError('bvp.err_step');
  }
  const h = (second.x - first.x) / roundedCount;
  return {
    ...current,
    ...ode,
    a: String(first.x),
    b: String(second.x),
    h: String(h),
    intervals: String(roundedCount),
    m0: String(first.y), m1: String(first.derivative), m2: String(first.rhs),
    g0: String(second.y), g1: String(second.derivative), g2: String(second.rhs),
  };
}
