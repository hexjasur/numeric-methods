import { InputError } from '@/lib/errors';
import { formatTrimmed } from '@/lib/format';
import { parseFunction, parseReal } from '@/lib/input';
import { formulaOf } from '@/lib/tex';

export interface RootInput {
  expression: string;
  a: string;
  b: string;
  epsilon: string;
}

/** f(x) = 0 on [a, b]: reads the form and checks that the ends have different signs. */
export function bracket(expression: string, aInput: string, bInput: string, epsilonInput: string) {
  const a = parseReal(aInput, 'a');
  const b = parseReal(bInput, 'b');
  const epsilon = parseReal(epsilonInput, 'ε');
  if (epsilon <= 0 || a >= b) throw new InputError('errors.bis_params');
  const evaluate = parseFunction(expression, 'f(x)');
  const f = (x: number) => evaluate({ x });
  const [fa, fb] = [f(a), f(b)];
  // An end of the interval can be the root itself
  const endpoint = fa === 0 ? a : fb === 0 ? b : null;
  if (endpoint === null && Math.sign(fa) === Math.sign(fb)) {
    throw new InputError('errors.bis_same_sign', {
      fa: formatTrimmed(fa, 4),
      fb: formatTrimmed(fb, 4),
    });
  }
  return { f, formula: formulaOf(expression), a, b, fa, fb, epsilon, endpoint };
}
