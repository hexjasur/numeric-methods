import { describe, expect, test } from 'bun:test';
import katex from 'katex';
import { ELLIPTIC_PRESETS, EMPTY_ELLIPTIC_INPUT, solveElliptic } from '@/lib/elliptic-equation';
import { InputError } from '@/lib/errors';
import { decodeExample, encodeExample } from '@/lib/example-link';
import { exactTex } from '@/lib/exact-polynomial';
import { EMPTY_FREDHOLM_INPUT, FREDHOLM_PRESETS, solveFredholm, type FredholmInput } from '@/lib/fredholm';
import en from '@/lib/i18n/locales/en.json';
import ru from '@/lib/i18n/locales/ru.json';
import uz from '@/lib/i18n/locales/uz.json';
import { ellipticNotebook } from '@/lib/notebook/elliptic';
import { fredholmNotebook, successiveNotebook } from '@/lib/notebook/integral-equations';
import type { Step } from '@/lib/notebook/types';
import { EMPTY_VOLTERRA_INPUT, solveVolterra, VOLTERRA_PRESETS } from '@/lib/volterra';

const translate = (key: string, params: Record<string, string | number> = {}) => {
  const [ns, name] = key.split('.');
  const texts = [ru, en, uz].map((dictionary) => {
    const text = (dictionary as unknown as Record<string, Record<string, string>>)[ns]?.[name];
    if (typeof text !== 'string') throw new Error(`Missing text: ${key}`);
    const filled = Object.entries(params).reduce((all, [k, v]) => all.replaceAll(`{${k}}`, String(v)), text);
    if (/\{[a-zA-Z]+\}/.test(filled)) throw new Error(`Unfilled parameter in ${key}`);
    return filled;
  });
  return texts[2];
};

function check(steps: Step[]) {
  expect(steps.length).toBeGreaterThan(3);
  for (const step of steps) {
    const lines = step.lines();
    expect(lines.length).toBeGreaterThan(0);
    if (process.env.PRINT) console.log(`\n## ${step.title}`);
    for (const line of lines) {
      if (process.env.PRINT) console.log('text' in line ? `   ${line.text}` : line.tex);
      if ('text' in line) continue;
      if (/NaN|undefined|Infinity|null|\[object|[+-] ?-|\\text\{—\}/.test(line.tex)) {
        throw new Error(`${step.title}: ${line.tex}`);
      }
      katex.renderToString(line.tex, { throwOnError: true, displayMode: true, strict: 'ignore' });
    }
  }
}

const fredholm = (values: Partial<FredholmInput>) => {
  const input = { ...EMPTY_FREDHOLM_INPUT, ...values };
  const result = solveFredholm(input);
  check(fredholmNotebook(input, result, translate));
  return result;
};
const degenerate = (values: Partial<FredholmInput>) => {
  const result = fredholm({ ...values, method: 'degenerate' });
  if (result.method !== 'degenerate') throw new Error('wrong method');
  return result.data;
};
const iteration = (values: Partial<FredholmInput>) => {
  const result = fredholm({ ...values, method: 'iteration' });
  if (result.method !== 'iteration') throw new Error('wrong method');
  return result.data;
};
const quadrature = (values: Partial<FredholmInput>) => {
  const result = fredholm({ ...values, method: 'quadrature' });
  if (result.method !== 'quadrature') throw new Error('wrong method');
  return result.data;
};

describe('degenerate kernel', () => {
  test('variant 10 is reduced to three constants', () => {
    const r = degenerate(FREDHOLM_PRESETS[0].input);
    expect(r.terms.map(({ alpha, beta }) => [alpha.tex('x'), beta.tex('s')])).toEqual([
      ['1', '1'], ['-x', 's'], ['-x^{2}', 's^{2}'],
    ]);
    // The solution satisfies the equation with the replaced kernel
    const n = 2000;
    for (const x of [0, 0.4, 1]) {
      let integral = 0;
      for (let k = 0; k < n; k += 1) {
        const s = (k + 0.5) / n;
        integral += ((1 - x * s - (x * s) ** 2) * r.u(s)) / n;
      }
      expect(r.u(x)).toBeCloseTo(Math.sin(x) + integral, 5);
    }
    expect(r.residual).toBeNull();
  });
  test('all ten course problems', () => {
    const problems: Array<[string, string]> = [
      ['cos(x)', '1 - x*sin(x*s)'], ['cos(x)', '1 - exp(x*s)'], ['sin(x)', '2 - x*exp(x*s)'],
      ['cos(x)', '1 - x*log(1 + x*s)'], ['cos(x)', '2 - x*exp(x*s)'], ['cos(x)', '2 - 1/(1 - x*s)'],
      ['exp(x) - x', '-x*(exp(x*s) - 1)'], ['x/4 + sin(x)/4', '(1 - cos(x*s^2))*x'],
      ['exp(2*x) - x', '-x*(exp(x*s) - 1)'], ['sin(x)', '2 - 1/(1 - x*s)'],
    ];
    for (const [f, kernel] of problems) {
      const { residual, integrals } = degenerate({ f, kernel, terms: '4' });
      if (!kernel.includes('/(1')) expect(residual!).toBeLessThan(0.12);
      expect(integrals.every((item) => item.antiderivative)).toBe(true);
    }
  });
  test('a kernel that is already degenerate gives the exact solution', () => {
    const r = degenerate({ f: '5/6*x', kernel: 'x*s', lambda: '1/2', exact: 'x' });
    expect(r.taylor).toBeNull();
    expect(r.u(0.7)).toBeCloseTo(0.7, 12);
    expect(degenerate({ f: 'x', kernel: 'exp(x)*sin(s)/s', a: '1', b: '2', lambda: '0.1' }).residual!).toBeLessThan(1e-10);
  });
  test('problems without an answer are explained', () => {
    const key = (values: Partial<FredholmInput>) => {
      try {
        solveFredholm({ ...EMPTY_FREDHOLM_INPUT, f: 'x', ...values });
      } catch (cause) {
        return cause instanceof InputError ? cause.key : String(cause);
      }
      return '';
    };
    expect(key({ kernel: '1' })).toBe('errors.int_characteristic');
    expect(key({ kernel: 'log(x + s)' })).toBe('errors.kernel_series');
    expect(key({ kernel: '0' })).toBe('errors.kernel_zero');
    expect(key({ kernel: '5', method: 'iteration' })).toBe('errors.int_diverges');
    expect(key({ kernel: '2 - 1/(1 - x*s)', method: 'quadrature' })).toBe('errors.undefined_at');
  });
});

describe('successive approximations', () => {
  test('variant 10 of the Fredholm list has fractions and tends to x', () => {
    const r = iteration(FREDHOLM_PRESETS[1].input);
    expect(r.iterations.slice(0, 3).map(({ exact }) => exactTex(exact!.u))).toEqual([
      '\\frac{5}{6}x', '\\frac{35}{36}x', '\\frac{215}{216}x',
    ]);
    expect(r.rate).toBeCloseTo(0.25, 10);
    expect(r.error!).toBeLessThan(0.001);
  });
  test('variant 10 of the Volterra list builds the series of cos x', () => {
    const { input } = VOLTERRA_PRESETS[0];
    const r = solveVolterra(input);
    check(successiveNotebook(input, r, translate));
    expect(exactTex(r.iterations[2].exact!.u)).toBe('1 - \\frac{1}{2}x^{2} + \\frac{1}{24}x^{4}');
    expect(r.error!).toBeLessThan(1e-5);
  });
  test('all Volterra course problems reach their exact solutions', () => {
    const problems: Array<[f: string, kernel: string, lambda: string, u0: string, exact: string]> = [
      ['x', 'x - s', '-1', '0', 'sin(x)'], ['1', 'x - s', '-1', '0', 'cos(x)'], ['1', 'x - s', '1', '1', 'cosh(x)'],
      ['x + 1', '1', '-1', '0', '1'], ['x + 1', '1', '-1', 'x + 1', '1'], ['x^2/2 + x', '1', '-1', '1', 'x'],
      ['x^2/2 + x', '1', '-1', 'x', 'x'], ['1 + x', 'x - s', '1', '1', 'exp(x)'], ['2 + 2*x', '1', '-1', '1', '2'],
      ['2 + 2*x^2', 'x', '-1', '2', '2'], ['2 + 2*x^2', 'x', '-1', '2*x', '2'],
    ];
    for (const [f, kernel, lambda, u0, exact] of problems) {
      const input = { ...EMPTY_VOLTERRA_INPUT, f, kernel, lambda, u0, exact, epsilon: '1e-6' };
      const r = solveVolterra(input);
      check(successiveNotebook(input, r, translate));
      expect(r.error!).toBeLessThan(1e-6);
    }
  });
  test('other functions are integrated on a grid', () => {
    const input = { ...EMPTY_VOLTERRA_INPUT, f: 'exp(x)', kernel: 'exp(x - s)', lambda: '1', exact: 'exp(2*x)' };
    const r = solveVolterra(input);
    check(successiveNotebook(input, r, translate));
    expect(r.startExact).toBeNull();
    expect(r.error!).toBeLessThan(0.01);
    expect(iteration({ f: 'exp(x) - x', kernel: 'x*s', exact: 'exp(x)' }).error!).toBeLessThan(0.01);
  });
});

describe('quadrature method', () => {
  test('variant 10 satisfies the system and barely changes with half the step', () => {
    const r = quadrature(FREDHOLM_PRESETS[2].input);
    expect(r.xs).toEqual([0, 0.25, 0.5]);
    r.matrix.forEach((row, i) =>
      expect(row.reduce((sum, value, j) => sum + value * r.system.x[j], 0)).toBeCloseTo(r.f[i], 12),
    );
    expect(r.refinement).toBeLessThan(0.001);
    expect(r.u(0.25)).toBeCloseTo(r.system.x[1], 12);
  });
  test('both formulas approach a known solution', () => {
    const known = { f: 'exp(x) - x', kernel: 'x*s', exact: 'exp(x)' };
    const simpson = quadrature({ ...known, n: '3' });
    expect(simpson.n).toBe(4);
    expect(simpson.u(1)).toBeCloseTo(Math.E, 2);
    expect(quadrature({ ...known, rule: 'trapezoid', n: '12' }).u(1)).toBeCloseTo(Math.E, 1);
  });
});

describe('elliptic equation', () => {
  test.each(['libman', 'seidel'] as const)('variant 10 with %s iteration', (scheme) => {
    const input = { ...ELLIPTIC_PRESETS[0].input, scheme };
    const r = solveElliptic(input);
    check(ellipticNotebook(input, r, translate));
    expect(r.cornerGap).toBe(false);
    // The problem is antisymmetric about y = x
    expect(r.u[2][2]).toBeCloseTo(0, 6);
    expect(r.u[1][3]).toBeCloseTo(-r.u[3][1], 2);
  });
  test('the scheme is exact for cubic polynomials, also with different steps', () => {
    const input = {
      ...EMPTY_ELLIPTIC_INPUT, scheme: 'seidel' as const, f: '6*x + 6*y', left: 'y^3', right: '1 + y^3', bottom: 'x^3',
      top: '1 + x^3', n: '4', m: '5', epsilon: '1e-9', exact: 'x^3 + y^3',
    };
    const r = solveElliptic(input);
    check(ellipticNotebook(input, r, translate));
    expect(r.error!).toBeLessThan(1e-7);
  });
});

test('every new example survives the address', () => {
  const trip = <Input extends object>(input: Input, template: Input) =>
    expect(decodeExample(`?${encodeExample(input)}`, template)).toEqual(input);
  FREDHOLM_PRESETS.forEach(({ input }) => trip(input, EMPTY_FREDHOLM_INPUT));
  VOLTERRA_PRESETS.forEach(({ input }) => trip(input, EMPTY_VOLTERRA_INPUT));
  ELLIPTIC_PRESETS.forEach(({ input }) => trip(input, EMPTY_ELLIPTIC_INPUT));
});

test('links in prompt.txt open the examples and can be solved', async () => {
  const text = await Bun.file(`${import.meta.dir}/../public/prompt.txt`).text();
  const inputs = <Input extends object>(id: string, template: Input) =>
    [...text.matchAll(new RegExp(`methods/${id}(\\?\\S+)`, 'g'))].map(([, search]) => {
      // A key left out of a link would silently take the default value
      expect([...new URLSearchParams(search).keys()].sort()).toEqual(Object.keys(template).sort());
      return decodeExample(search, template) as Input;
    });
  const elliptic = inputs('elliptic', EMPTY_ELLIPTIC_INPUT);
  const fredholmInputs = inputs('fredholm', EMPTY_FREDHOLM_INPUT);
  const volterra = inputs('volterra', EMPTY_VOLTERRA_INPUT);
  for (const { input } of ELLIPTIC_PRESETS) expect(elliptic).toContainEqual(input);
  for (const { input } of FREDHOLM_PRESETS) expect(fredholmInputs).toContainEqual(input);
  for (const { input } of VOLTERRA_PRESETS) expect(volterra).toContainEqual(input);
  // Every sample with a known solution comes close to it
  for (const input of elliptic) if (input.exact) expect(solveElliptic(input).error!).toBeLessThan(0.01);
  for (const input of volterra) expect(solveVolterra(input).error!).toBeLessThan(0.001);
  for (const input of fredholmInputs) expect(solveFredholm(input).method).toBe(input.method);
});

test('limits named in prompt.txt are the limits of the solvers', () => {
  const kernels = ['log(x + s)', 'sqrt(x + s)', '1/(x + s)', 'abs(x - s)'];
  for (const kernel of kernels) expect(() => solveFredholm({ ...EMPTY_FREDHOLM_INPUT, f: 'x', kernel })).toThrow(InputError);
  const failing: Array<Partial<FredholmInput>> = [
    { method: 'iteration', kernel: 'x*s', lambda: '3' },
    { method: 'iteration', kernel: '1/(1 - x*s)' },
    { method: 'quadrature', kernel: '1/(1 - x*s)' },
    { method: 'quadrature', kernel: 'x*s', n: '13' },
    { kernel: 'exp(x*s)', terms: '7' },
  ];
  for (const values of failing) expect(() => solveFredholm({ ...EMPTY_FREDHOLM_INPUT, f: 'x', ...values })).toThrow(InputError);
  expect(() => solveVolterra({ ...EMPTY_VOLTERRA_INPUT, f: '1', kernel: '1/sqrt(x - s)' })).toThrow(InputError);
  expect(() => solveElliptic({ ...ELLIPTIC_PRESETS[0].input, n: '21' })).toThrow(InputError);
});
