import { solveSuccessive, type SuccessiveInput } from '@/lib/successive';

// Volterra equation of the second kind: u(x) = f(x) + λ∫K(x, s)u(s)ds, s from a to x.

export type VolterraInput = SuccessiveInput;
export const solveVolterra = (input: VolterraInput) => solveSuccessive('volterra', input);

export const EMPTY_VOLTERRA_INPUT: VolterraInput = {
  f: '', kernel: '', lambda: '1', a: '0', b: '1', u0: '', epsilon: '0.001', exact: '',
};

/** Variant 10 of the course tasks: there are 8 problems, so it is the second one. */
export const VOLTERRA_PRESETS: Array<{ task: number; input: VolterraInput }> = [
  { task: 2, input: { ...EMPTY_VOLTERRA_INPUT, f: '1', kernel: 'x - s', lambda: '-1', u0: '0', exact: 'cos(x)' } },
];
