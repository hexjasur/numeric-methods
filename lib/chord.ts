import { InputError } from '@/lib/errors';
import { bracket } from '@/lib/root-problem';
import type { Formula } from '@/lib/tex';

export interface ChordStep {
  iteration: number;
  a: number;
  b: number;
  fa: number;
  fb: number;
  /** Where the chord through (a, f(a)) and (b, f(b)) crosses the axis. */
  c: number;
  fc: number;
  /** |c − previous c|; the first one is compared with b. */
  delta: number;
  keep: 'left' | 'right' | null;
}

export interface ChordResult {
  formula: Formula;
  a: number;
  b: number;
  fa: number;
  fb: number;
  epsilon: number;
  root: number;
  steps: ChordStep[];
}

const MAX_ITERATIONS = 200;

/** Method of chords (regula falsi). */
export function calculateChord(
  expression: string,
  aInput: string,
  bInput: string,
  epsilonInput: string,
): ChordResult {
  const { f, endpoint, ...base } = bracket(expression, aInput, bInput, epsilonInput);
  if (endpoint !== null) return { ...base, root: endpoint, steps: [] };

  const steps: ChordStep[] = [];
  let { a, b, fa, fb } = base;
  let previous = b;
  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const c = b - ((b - a) / (fb - fa)) * fb;
    const fc = f(c);
    const delta = Math.abs(c - previous);
    const done = delta < base.epsilon || Math.abs(fc) < 1e-15;
    const keep = done ? null : Math.sign(fa) !== Math.sign(fc) ? 'left' : 'right';
    steps.push({ iteration, a, b, fa, fb, c, fc, delta, keep });
    if (done) return { ...base, root: c, steps };
    if (keep === 'left') [b, fb] = [c, fc];
    else [a, fa] = [c, fc];
    previous = c;
  }
  throw new InputError('errors.no_convergence', { max: MAX_ITERATIONS });
}
