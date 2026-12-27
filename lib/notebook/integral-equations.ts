import type { DegenerateInput, DegenerateResult, Factor, KernelIntegral } from '@/lib/degenerate-kernel';
import { elementaryTex } from '@/lib/elementary';
import { exactTex, type ExactPolynomial } from '@/lib/exact-polynomial';
import type { FredholmInput, FredholmResult, QuadratureResult } from '@/lib/fredholm';
import { math, normalizeExpression } from '@/lib/math';
import { gaussSteps } from '@/lib/notebook/linear';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import type { EquationKind, IntegralInput, Iteration, SuccessiveInput, SuccessiveResult } from '@/lib/successive';
import {
  arg,
  chain,
  eq,
  formulaOf,
  fraction,
  joinSigned,
  nodeTerm,
  num,
  polynomialTex,
  shorten,
  sumOf,
} from '@/lib/tex';

const S = String.raw;

/** λ·body: 1 is hidden, -1 leaves only the sign. */
function times(factor: number, body: string): string {
  const value = fraction(factor);
  if (value === '1') return body;
  return value === '-1' ? `-${body}` : `${value}${value.includes('cdot') ? '\\cdot ' : ''}${body}`;
}

const brackets = (value: string) => S`\left(${value}\right)`;
/** Brackets of a fixed height: a long sum inside them can continue on the next line. */
const openBrackets = (value: string) => S`\biggl(${value}\biggr)`;
/** Factor of a product: sums and negative values get brackets. */
const inProduct = (factor: Factor, variable: 'x' | 's') => {
  const value = factor.tex(variable);
  return factor.atomic && !value.startsWith('-') ? value : brackets(value);
};
const polynomialInProduct = (p: ExactPolynomial, variable: 'x' | 's') => {
  const value = exactTex(p, variable);
  if (p.length > 2) return openBrackets(value);
  return p.length > 1 || value.startsWith('-') ? brackets(value) : value;
};

function kernelTex(source: string): string {
  const { atomic } = nodeTerm(math.parse(normalizeExpression(source)));
  const value = formulaOf(source).tex;
  return atomic && !value.startsWith('-') ? value : brackets(value);
}

/** f(x) + λ∫K(x, s)u(s)ds with everything the student typed. */
export function equationTex(kind: EquationKind, input: IntegralInput, lambda: number): string {
  const [f, a, b] = [input.f, input.a, input.b].map((item) => formulaOf(item).tex);
  const integral = S`\int_{${a}}^{${kind === 'volterra' ? 'x' : b}}${kernelTex(input.kernel)}\,u(s)\,ds`;
  return `u(x) = ${joinSigned([f === '0' ? '' : f, times(lambda, integral)])}`;
}

const given = (kind: EquationKind, input: IntegralInput, lambda: number, t: Translate): Step => ({
  title: t('nb.given'),
  lines: () => [
    tex(equationTex(kind, input, lambda)),
    tex(
      S`f(x) = ${formulaOf(input.f).tex},\qquad K(x,s) = ${formulaOf(input.kernel).tex},\qquad \lambda = ${fraction(lambda)}`,
    ),
  ],
});

/** Values of the answer next to the exact ones. */
function compared(xs: number[], u: (x: number) => number, exact: (x: number) => number): Line[] {
  return xs.map((x) =>
    tex(
      S`\left|u(${num(x)}) - u^{*}(${num(x)})\right| = \left|${num(u(x))} - ${arg(exact(x))}\right| \approx ${num(Math.abs(u(x) - exact(x)))}`,
    ),
  );
}
const threePoints = (a: number, b: number) => [a, (a + b) / 2, b];

// ───────── Degenerate kernel ─────────

export function degenerateNotebook(input: DegenerateInput, r: DegenerateResult, t: Translate): Step[] {
  const { terms, taylor, lambda, system, f } = r;
  const between = S`_{${formulaOf(input.a).tex}}^{${formulaOf(input.b).tex}}`;
  const size = terms.length;
  const kernelSum = joinSigned(
    terms.map(({ alpha, beta }) => {
      const [left, right] = [alpha.tex('x'), beta.tex('s')];
      if (right === '1') return left;
      const first = left === '1' ? '' : left === '-1' ? '-' : alpha.atomic ? left : brackets(left);
      return `${first}${beta.atomic ? right : brackets(right)}`;
    }),
  );
  const freeTex = f.tex('x');
  const lead = freeTex === '0' ? '' : freeTex;

  const integralLine = ({ row, col, left, right, value, antiderivative }: KernelIntegral): Line => {
    const name = col === null ? `F_{${row + 1}}` : `a_{${row + 1}${col + 1}}`;
    const [p, q] = [inProduct(left, 's'), inProduct(right, 's')];
    const product = p === '1' ? right.tex('s') : q === '1' ? left.tex('s') : `${p}\\cdot ${q}`;
    const isSum = p === '1' ? !right.atomic : q === '1' && !left.atomic;
    return tex(
      chain(
        name,
        S`\int${between}${isSum ? brackets(product) : product}\,ds`,
        ...(antiderivative ? [S`= \left.${brackets(elementaryTex(antiderivative, 's'))}\right|${between}`] : []),
        eq(value),
      ),
    );
  };

  return [
    given('fredholm', input, lambda, t),
    {
      title: t('nb.ie_kernel'),
      lines: () => [
        ...(taylor
          ? [
              text(t('nb.ie_taylor', { n: input.terms })),
              tex(
                S`${taylor.tex} \approx ${joinSigned(
                  taylor.kept.map(([value, i, j]) => {
                    const letters = [
                      i ? `x${i > 1 ? `^{${i}}` : ''}` : '',
                      j ? `s${j > 1 ? `^{${j}}` : ''}` : '',
                    ].join('');
                    return letters ? times(value, letters) : fraction(value);
                  }),
                )}`,
              ),
            ]
          : [text(t('nb.ie_already'))]),
        tex(S`K(x,s) ${taylor ? '\\approx' : '='} ${kernelSum} = \sum_{i=1}^{${size}}\alpha_i(x)\,\beta_i(s)`),
        ...terms.map(({ alpha, beta }, i) =>
          tex(S`\alpha_{${i + 1}}(x) = ${alpha.tex('x')},\qquad \beta_{${i + 1}}(s) = ${beta.tex('s')}`),
        ),
      ],
    },
    {
      title: t('nb.ie_form'),
      lines: () => [
        text(t('nb.ie_form_note')),
        tex(S`C_i = \int${between}\beta_i(s)\,u(s)\,ds,\qquad i = 1,\dots,${size}`),
        tex(
          S`u(x) = ${joinSigned([
            lead,
            times(
              lambda,
              brackets(joinSigned(terms.map(({ alpha }, i) => symbolTerm(`C_{${i + 1}}`, alpha)))),
            ),
          ])}`,
        ),
      ],
    },
    {
      title: t('nb.ie_system'),
      lines: () => [
        text(t('nb.ie_system_note')),
        tex(S`C_i - \lambda\sum_{j=1}^{${size}}a_{ij}C_j = F_i`),
        tex(S`a_{ij} = \int${between}\beta_i(s)\,\alpha_j(s)\,ds,\qquad F_i = \int${between}\beta_i(s)\,f(s)\,ds`),
      ],
    },
    ...terms.map(
      (_, row): Step => ({
        title: t('nb.ie_row', { k: row + 1 }),
        lines: () => {
          const items = r.integrals.filter((item) => item.row === row);
          return [
            ...(items.some((item) => !item.antiderivative) ? [text(t('nb.ie_numeric'))] : []),
            ...items.map(integralLine),
          ];
        },
      }),
    ),
    ...gaussSteps(r.matrix, r.rhs, system, 'C', t),
    {
      title: t('nb.assemble'),
      lines: () => {
        const sum = joinSigned(
          terms.map(({ alpha }, i) => {
            const value = alpha.tex('x');
            const c = num(system.x[i]);
            if (value === '1') return c;
            if (value === '-1') return c.startsWith('-') ? c.slice(1) : `-${c}`;
            return `${c}\\cdot ${inProduct(alpha, 'x')}`;
          }),
        );
        return [
          tex(`u(x) \\approx ${joinSigned([lead, times(lambda, brackets(sum))])}`),
          answer(
            `u(x) \\approx ${
              r.correction
                ? joinSigned([lead, zeroless(polynomialTex(r.correction))])
                : joinSigned([
                    lead,
                    ...terms.map(({ alpha }, i) =>
                      alpha.tex('x') === '1'
                        ? num(lambda * system.x[i])
                        : `${num(lambda * system.x[i])}\\cdot ${inProduct(alpha, 'x')}`,
                    ),
                  ])
            }`,
          ),
        ];
      },
    },
    {
      title: t('nb.check'),
      lines: () => [
        ...(r.exact
          ? compared(threePoints(r.a, r.b), r.u, r.exact)
          : threePoints(r.a, r.b).map((x) => tex(`u(${num(x)}) \\approx ${num(r.u(x))}`))),
        ...(r.residual === null
          ? [text(t('nb.ie_unbounded'))]
          : [
              text(t('nb.ie_residual')),
              tex(S`\max\left|u(x) - f(x) - \lambda\int${between}K(x,s)\,u(s)\,ds\right| \approx ${num(tidyZero(r.residual))}`),
            ]),
        ...(r.nextDifference === null
          ? []
          : [
              text(t('nb.ie_next', { n: Number(input.terms) + 1 })),
              tex(S`\max\left|u_{${Number(input.terms) + 1}}(x) - u_{${input.terms}}(x)\right| \approx ${num(r.nextDifference)}`),
            ]),
      ],
    },
  ];
}

const zeroless = (value: string) => (value === '0' ? '' : value);
const tidyZero = (value: number) => (value < 1e-11 ? 0 : value);

function symbolTerm(symbol: string, factor: Factor): string {
  const value = factor.tex('x');
  if (value === '1') return symbol;
  if (value === '-1') return `-${symbol}`;
  if (!factor.atomic) return `${symbol}${brackets(value)}`;
  return value.startsWith('-') ? `-${symbol}\\,${value.slice(1)}` : `${symbol}\\,${value}`;
}

// ───────── Successive approximations ─────────

export function successiveNotebook(input: SuccessiveInput, r: SuccessiveResult, t: Translate): Step[] {
  const { kind, lambda, iterations, xs, epsilon } = r;
  const last = iterations[iterations.length - 1];
  const lower = formulaOf(input.a).tex;
  const upper = kind === 'volterra' ? 'x' : formulaOf(input.b).tex;
  const between = S`_{${lower}}^{${upper}}`;
  const start = r.startExact ? exactTex(r.startExact) : formulaOf(r.startSource).tex;
  const free = formulaOf(input.f).tex;
  const K = kernelTex(input.kernel);

  const symbolic = ({ k, exact }: Iteration): Line[] => {
    if (!exact) return [];
    const previous = k === 1 ? r.startExact : iterations[k - 2].exact?.u;
    const integral = exactTex(exact.integral);
    const zero = integral === '0';
    const factor = fraction(lambda);
    const bracketed = exact.integral.length > 1 || integral.startsWith('-');
    const added = bracketed ? (exact.integral.length > 2 ? openBrackets : brackets)(integral) : `${/^-?1$/.test(factor) ? '' : '\\cdot '}${integral}`;
    const result = exactTex(exact.u);
    const wrap = exact.integrand.length > 2 ? openBrackets : brackets;
    const antiderivative = exactTex(exact.antiderivative);
    const substituted = joinSigned([zeroless(free), times(lambda, added)]);
    return [
      tex(
        `u_{${k}}(x) = ${joinSigned([
          zeroless(free),
          times(lambda, S`\int${between}${K}\cdot ${polynomialInProduct(renamed(previous ?? []), 's')}\,ds`),
        ])}`,
      ),
      ...(zero
        ? [tex(S`\int${between}0\,ds = 0`)]
        : [
            tex(
              chain(
                S`\int${between}${wrap(exactTex(exact.integrand))}\,ds`,
                exact.integrand.length > 2
                  ? S`${wrap(antiderivative)}\biggr|_{s=${lower}}^{s=${upper}}`
                  : S`\left.${wrap(antiderivative)}\right|_{s=${lower}}^{s=${upper}}`,
                `= ${integral}`,
              ),
            ),
          ]),
      tex(
        zero || substituted === result
          ? `u_{${k}}(x) = ${result}`
          : chain(`u_{${k}}(x)`, substituted, `= ${result}`),
      ),
    ];
  };
  const numeric = ({ k, values, grid }: Iteration): Line[] =>
    grid
      ? xs.map((x, i) => {
          const row = grid.products[i];
          const sum = row.reduce((total, value) => total + value, 0);
          return tex(
            chain(
              `u_{${k}}(${num(x)})`,
              `${num(r.f[i])} + ${arg(lambda)}\\cdot ${row.length > 1 ? brackets(sumOf(row, 5, 4)) : '0'}`,
              `= ${num(r.f[i])} + ${arg(lambda * sum)}`,
              eq(values[i]),
            ),
          );
        })
      : [];

  return [
    given(kind, input, lambda, t),
    {
      title: t('nb.ie_formula'),
      lines: () => [
        tex(S`u_k(x) = f(x) + \lambda\int${between}K(x,s)\,u_{k-1}(s)\,ds,\qquad k = 1, 2, \dots`),
        tex(`u_0(x) = ${start}`),
        text(t('nb.ie_stop', { eps: num(epsilon) })),
        ...(r.startExact ? [] : [text(t('nb.ie_grid', { n: xs.length - 1, h: num(r.h) }))]),
      ],
    },
    {
      title: t('nb.it_condition'),
      lines: () =>
        kind === 'volterra'
          ? [
              text(t('nb.ie_volterra_converges')),
              tex(S`|u_{k}(x) - u_{k-1}(x)| \le \frac{\left(|\lambda|\,M\,(x-a)\right)^{k-1}}{(k-1)!}\max|u_1 - u_0| \to 0,\qquad M = \max|K(x,s)|`),
            ]
          : [
              tex(S`q = |\lambda|\,\max_{x}\int${between}|K(x,s)|\,ds \approx ${num(r.rate, 4)} ${r.rate < 1 ? '< 1' : '\\ge 1'}`),
              text(t(r.rate < 1 ? 'nb.it_ok' : 'nb.it_bad')),
            ],
    },
    ...iterations.map(
      (item): Step => ({
        title: t('nb.ie_iteration', { k: item.k }),
        lines: () => [
          ...(item.exact ? symbolic(item) : numeric(item)),
          tex(
            S`\max|u_{${item.k}}(x) - u_{${item.k - 1}}(x)| \approx ${num(item.delta)} ${item.done ? '<' : '\\ge'} \varepsilon = ${num(epsilon)}`,
          ),
          text(t(item.done ? 'nb.stop' : 'nb.continue')),
        ],
      }),
    ),
    {
      title: t('nb.answer'),
      lines: () => [
        answer(
          last.exact
            ? `u(x) \\approx u_{${last.k}}(x) = ${exactTex(last.exact.u)}`
            : shorten(xs.map((x, i) => `u(${num(x)}) \\approx ${num(last.values[i])}`), 6, '\\dots').join(',\\;'),
        ),
        ...(r.exact
          ? [
              text(t('nb.exact_compare')),
              tex(`u^{*}(x) = ${formulaOf(input.exact).tex}`),
              tex(S`\max|u_{${last.k}}(x) - u^{*}(x)| \approx ${num(tidyZero(r.error ?? 0))}`),
            ]
          : []),
      ],
    },
  ];
}

/** u(x) written with s, as it stands under the integral. */
const renamed = (p: ExactPolynomial): ExactPolynomial => p.map(({ i, c }) => ({ i: 0, j: i, c }));

// ───────── Quadrature formulas ─────────

export function quadratureNotebook(input: FredholmInput, r: QuadratureResult, t: Translate): Step[] {
  const { xs, weights, lambda, system, rule } = r;
  const [f, K] = [input.f, input.kernel].map(formulaOf);
  const size = xs.length;
  const between = S`_{${formulaOf(input.a).tex}}^{${formulaOf(input.b).tex}}`;
  const list = (name: string, values: number[]) =>
    tex(shorten(values.map((value, i) => `${name}_{${i + 1}} ${eq(value)}`), 7, '\\dots').join(',\\quad '));
  return [
    given('fredholm', input, lambda, t),
    {
      title: t('nb.ie_nodes'),
      lines: () => [
        ...(r.madeEven ? [text(t('nb.simp_made_even', { n: r.n }))] : []),
        tex(S`h = \frac{b-a}{n} = \frac{${num(r.b)} - ${arg(r.a)}}{${r.n}} ${eq(r.h)}`),
        list('x', xs),
        tex(
          rule === 'simpson'
            ? S`A_1 = A_{${size}} = \frac{h}{3},\qquad A_{2k} = \frac{4h}{3},\qquad A_{2k+1} = \frac{2h}{3}`
            : S`A_1 = A_{${size}} = \frac{h}{2},\qquad A_2 = A_3 = \dots = h`,
        ),
        list('A', weights),
      ],
    },
    {
      title: t('nb.ie_replace'),
      lines: () => [
        text(t('nb.ie_replace_note')),
        tex(S`\int${between}K(x,s)\,u(s)\,ds \approx \sum_{j=1}^{${size}}A_j\,K(x,x_j)\,u_j`),
        tex(S`u_i - \lambda\sum_{j=1}^{${size}}A_j\,K_{ij}\,u_j = f_i,\qquad K_{ij} = K(x_i,x_j),\quad i = 1,\dots,${size}`),
      ],
    },
    {
      title: t('nb.ie_free'),
      lines: () => xs.map((x, i) => tex(chain(`f_{${i + 1}} = f(${num(x)})`, ...f.at({ x })))),
    },
    ...xs.map(
      (x, i): Step => ({
        title: t('nb.ie_equation', { k: i + 1, x: num(x) }),
        lines: () => [
          ...xs.map((s, j) =>
            tex(chain(`K_{${i + 1},${j + 1}} = K(${num(x)},\\,${num(s)})`, ...K.at({ x, s }))),
          ),
          ...xs.map((_, j) =>
            tex(
              chain(
                i === j ? S`1 - \lambda A_{${j + 1}}K_{${i + 1},${j + 1}}` : S`-\lambda A_{${j + 1}}K_{${i + 1},${j + 1}}`,
                `${i === j ? '1 - ' : '-'}${arg(lambda)}\\cdot ${num(weights[j])}\\cdot ${arg(r.kernel[i][j])}`,
                eq(r.matrix[i][j]),
              ),
            ),
          ),
        ],
      }),
    ),
    ...gaussSteps(r.matrix, r.f, system, 'u', t),
    {
      title: t('nb.answer'),
      lines: () => [
        answer(shorten(xs.map((x, i) => `u(${num(x)}) \\approx ${num(system.x[i])}`), 7, '\\dots').join(',\\;')),
        text(t('nb.ie_between')),
        tex(S`u(x) \approx f(x) + \lambda\sum_{j=1}^{${size}}A_j\,K(x,x_j)\,u_j`),
      ],
    },
    {
      title: t('nb.check'),
      lines: () => [
        ...(r.exact ? compared(xs, r.u, r.exact) : []),
        text(t('nb.ie_half_step', { n: 2 * r.n })),
        tex(S`\max_i\left|u_i^{(h)} - u_i^{(h/2)}\right| \approx ${num(tidyZero(r.refinement))}`),
      ],
    },
  ];
}

export function fredholmNotebook(input: FredholmInput, result: FredholmResult, t: Translate): Step[] {
  if (result.method === 'degenerate') return degenerateNotebook(input, result.data, t);
  if (result.method === 'iteration') return successiveNotebook(input, result.data, t);
  return quadratureNotebook(input, result.data, t);
}
