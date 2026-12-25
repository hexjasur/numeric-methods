import { bracket } from '@/lib/root-problem';
import type { Formula } from '@/lib/tex';

export interface BisectionStep {
  iteration: number;
  a: number;
  b: number;
  c: number;
  fa: number;
  fb: number;
  fc: number;
  width: number;
  /** Which half keeps the root; null on the last step. */
  keep: 'left' | 'right' | null;
}

export interface BisectionResult {
  formula: Formula;
  a: number;
  b: number;
  fa: number;
  fb: number;
  epsilon: number;
  root: number;
  steps: BisectionStep[];
}

const MAX_ITERATIONS = 100;

export function calculateBisection(
  expression: string,
  aInput: string,
  bInput: string,
  epsilonInput: string,
): BisectionResult {
  const { f, endpoint, ...base } = bracket(expression, aInput, bInput, epsilonInput);
  if (endpoint !== null) return { ...base, root: endpoint, steps: [] };

  const steps: BisectionStep[] = [];
  let { a: low, b: high, fa, fb } = base;
  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const c = (low + high) / 2;
    const fc = f(c);
    const width = high - low;
    const done = width <= base.epsilon || Math.abs(fc) < 1e-15;
    const keep = done ? null : Math.sign(fa) !== Math.sign(fc) ? 'left' : 'right';
    steps.push({ iteration, a: low, b: high, c, fa, fb, fc, width, keep });
    if (done) break;
    if (keep === 'left') [high, fb] = [c, fc];
    else [low, fa] = [c, fc];
  }
  return { ...base, root: steps[steps.length - 1].c, steps };
}
