import { InputError } from '@/lib/errors';
import { formatTrimmed } from '@/lib/format';
import { parseFunction, parseReal } from '@/lib/input';
import { formulaOf, type Formula } from '@/lib/tex';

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
  const a = parseReal(aInput, 'a');
  const b = parseReal(bInput, 'b');
  const epsilon = parseReal(epsilonInput, 'ε');
  if (epsilon <= 0 || a >= b) throw new InputError('errors.bis_params');
  const evaluate = parseFunction(expression, 'f(x)');
  const f = (x: number) => evaluate({ x });
  const [startA, startB] = [f(a), f(b)];
  const base = { formula: formulaOf(expression), a, b, fa: startA, fb: startB, epsilon };
  if (startA === 0) return { ...base, root: a, steps: [] };
  if (startB === 0) return { ...base, root: b, steps: [] };
  if (Math.sign(startA) === Math.sign(startB)) {
    throw new InputError('errors.bis_same_sign', {
      fa: formatTrimmed(startA, 4),
      fb: formatTrimmed(startB, 4),
    });
  }

  const steps: BisectionStep[] = [];
  let [low, high, fa, fb] = [a, b, startA, startB];
  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const c = (low + high) / 2;
    const fc = f(c);
    const width = high - low;
    const done = width <= epsilon || Math.abs(fc) < 1e-15;
    const keep = done ? null : Math.sign(fa) !== Math.sign(fc) ? 'left' : 'right';
    steps.push({ iteration, a: low, b: high, c, fa, fb, fc, width, keep });
    if (done) break;
    if (keep === 'left') [high, fb] = [c, fc];
    else [low, fa] = [c, fc];
  }
  return { ...base, root: steps[steps.length - 1].c, steps };
}
