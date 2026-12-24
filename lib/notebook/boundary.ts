import type { BoundaryConditions, BoundaryInput } from '@/lib/boundary';
import type { CollocationInput, CollocationResult } from '@/lib/collocation';
import type { GalerkinIntegral, GalerkinResult } from '@/lib/galerkin';
import { cases, gaussSteps, linearRow } from '@/lib/notebook/linear';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import { polyDerivative, polyValue, type Polynomial } from '@/lib/polynomial';
import { arg, chain, eq, exprTex, formulaOf, fraction, joinSigned, num, operatorLhsTex, polynomialTex, sumOf } from '@/lib/tex';

const S = String.raw;
const poly = (p: Polynomial) => polynomialTex(p, fraction);

function conditionRow(c0: number, c1: number, at: number, value: number): string {
  return linearRow([c0, c1], [`u(${num(at)})`, `u'(${num(at)})`], value).replace('&', '');
}

function givenStep(input: BoundaryInput, c: BoundaryConditions, t: Translate): Step {
  return {
    title: t('nb.given'),
    lines: () => [
      tex(
        `L(u) = ${operatorLhsTex(exprTex(input.a2 || '1'), exprTex(input.a1 || '0'), exprTex(input.a0 || '0'))} = ${exprTex(input.f || '0').tex}`,
      ),
      tex(cases([conditionRow(c.alpha0, c.alpha1, c.a, c.A), conditionRow(c.beta0, c.beta1, c.b, c.B)])),
    ],
  };
}

/** φ₀ + c₁φ₁ + c₂φ₂ + … with the found coefficients. */
const combination = (phi0: string, values: number[], parts: string[]) =>
  joinSigned([phi0 === '0' ? '' : phi0, ...values.map((value, i) => `${num(value)}\\,${parts[i]}`)]);

/** Boundary conditions of the finished solution, checked with numbers. */
function boundaryCheck(solution: Polynomial, c: BoundaryConditions): Line[] {
  const derivative = polyDerivative(solution);
  const row = (c0: number, c1: number, at: number, target: number) => {
    const [u, du] = [polyValue(solution, at), polyValue(derivative, at)];
    const total = c0 * u + c1 * du;
    const products = joinSigned(
      [[c0, u], [c1, du]].map(([c, value]) => (c === 0 ? '' : `${num(c)}\\cdot ${arg(value)}`)),
    );
    const left = conditionRow(c0, c1, at, target).split(' = ')[0];
    // u(0) = 0 needs no arithmetic; a Robin condition shows its products
    const work = c0 === 1 && c1 === 0 ? [] : [`= ${products}`];
    // A basis that is free at the ends may miss the condition: say so instead of ticking it
    const verdict =
      Math.abs(total - target) < 1e-6 ? S`\quad\checkmark` : S`\;\ne\; ${num(target)}`;
    return tex([left, ...work, eq(total)].join(' ') + verdict);
  };
  return [row(c.alpha0, c.alpha1, c.a, c.A), row(c.beta0, c.beta1, c.b, c.B)];
}

/** Finds the line φ₀ = c₀ + c₁x from the two boundary conditions. */
function phi0Lines(c: BoundaryConditions, phi0: Polynomial, t: Translate): Line[] {
  return [
    text(t('nb.phi0_note')),
    tex(S`\varphi_0(x) = p + qx,\qquad \varphi_0'(x) = q`),
    tex(
      cases([
        linearRow([c.alpha0, c.alpha0 * c.a + c.alpha1], ['p', 'q'], c.A),
        linearRow([c.beta0, c.beta0 * c.b + c.beta1], ['p', 'q'], c.B),
      ]) + S`\;\Rightarrow\; p = ${fraction(phi0[0] ?? 0)},\quad q = ${fraction(phi0[1] ?? 0)}`,
    ),
    tex(S`\varphi_0(x) = ${poly(phi0)}`),
  ];
}

export function collocationNotebook(input: CollocationInput, r: CollocationResult, t: Translate): Step[] {
  const { conditions: c, phi0, basis, equations, system, solution } = r;
  const coefficient = (source: string) => formulaOf(source.trim() || '0');
  const [a2, a1, a0, f] = [input.a2, input.a1, input.a0, input.f].map(coefficient);
  const formTex = S`u(x) \approx \varphi_0(x) + ${basis.map((_, i) => `c_{${i + 1}}\\varphi_{${i + 1}}(x)`).join(' + ')}`;
  return [
    givenStep(input, c, t),
    { title: t('nb.col_form'), lines: () => [tex(formTex), text(t('nb.col_form_note'))] },
    { title: t('nb.phi0'), lines: () => phi0Lines(c, phi0.p, t) },
    {
      title: t('nb.basis'),
      lines: () => [
        text(t('nb.basis_note')),
        ...basis.map((item, i) => {
          const line = item.p.slice(0, 2).map((value) => -value);
          return tex(
            S`\varphi_{${i + 1}}(x) = x^{${i + 2}} - ${line.filter(Boolean).length === 1 && !poly(line).startsWith('-') ? poly(line) : `\\left(${poly(line)}\\right)`} = ${poly(item.p)}`,
          );
        }),
      ],
    },
    {
      title: t('nb.derivatives'),
      lines: () => [
        tex(S`\varphi_0' = ${poly(phi0.d1)},\qquad \varphi_0'' = 0`),
        ...basis.map((item, i) =>
          tex(S`\varphi_{${i + 1}}' = ${poly(item.d1)},\qquad \varphi_{${i + 1}}'' = ${poly(item.d2)}`),
        ),
      ],
    },
    ...equations.map(
      (e, row): Step => ({
        title: t('nb.col_point', { n: row + 1, x: e.label }),
        lines: () => {
          const names = ['A_2', 'A_1', 'A_0', 'f'];
          const values = [a2, a1, a0, f].map((formula, k) =>
            tex(chain(`${names[k]}(${num(e.x)})`, ...formula.at({ x: e.x }))),
          );
          const image = (name: string, item: (typeof basis)[number], total: number) =>
            tex(
              chain(
                S`L(${name}) = A_2${name}'' + A_1${name}' + A_0${name}`,
                `${arg(e.a2)}\\cdot ${arg(polyValue(item.d2, e.x))} + ${arg(e.a1)}\\cdot ${arg(polyValue(item.d1, e.x))} + ${arg(e.a0)}\\cdot ${arg(polyValue(item.p, e.x))}`,
                eq(total),
              ),
            );
          return [
            ...values,
            image(S`\varphi_0`, phi0, e.known),
            ...basis.map((item, i) => image(S`\varphi_{${i + 1}}`, item, e.coefficients[i])),
            tex(S`f - L(\varphi_0) = ${num(e.f)} - ${arg(e.known)} ${eq(e.rhs)}`),
            tex(linearRow(e.coefficients, basis.map((_, i) => `c_{${i + 1}}`), e.rhs).replace('&', '')),
          ];
        },
      }),
    ),
    ...gaussSteps(equations.map((e) => e.coefficients), equations.map((e) => e.rhs), system, 'c', t),
    {
      title: t('nb.assemble'),
      lines: () => [
        tex(
          `u(x) = ${combination(poly(phi0.p), system.x, basis.map((item) => S`\left(${poly(item.p)}\right)`))}`,
        ),
        answer(`u(x) \\approx ${polynomialTex(solution)}`),
      ],
    },
    { title: t('nb.boundary_check'), lines: () => boundaryCheck(solution, c) },
  ];
}

export function galerkinNotebook(
  input: BoundaryInput & { phi0: string; basis: string[] },
  r: GalerkinResult,
  t: Translate,
): Step[] {
  const { conditions: c, phi0, basis, images, system, matrix, rhs, solution } = r;
  const { a, b } = c;
  const between = S`_{${num(a)}}^{${num(b)}}`;
  const functionLine = (name: string, fn: typeof phi0) =>
    tex(S`${name} = ${fn.tex},\qquad ${name}' = ${fn.d1Tex},\qquad ${name}'' = ${fn.d2Tex}`);
  const imageLine = (name: string, fn: typeof phi0, image: Polynomial | null): Line => {
    const parts = [
      [r.a2, fn.d2Tex],
      [r.a1, fn.d1Tex],
      [r.a0, fn.tex],
    ] as const;
    const written = parts
      .filter(([factor]) => factor.tex !== '0')
      .map(([factor, value]) =>
        factor.tex === '1'
          ? S`\left(${value}\right)`
          : S`${factor.atomic ? factor.tex : `\\left(${factor.tex}\\right)`}\cdot\left(${value}\right)`,
      );
    return tex(chain(`L(${name})`, joinSigned(written), ...(image ? [`= ${poly(image)}`] : [])));
  };
  const integralLines = ({ row, col, integrand, antiderivative, value, samples }: GalerkinIntegral): Line[] => {
    const name = col === null ? `b_{${row + 1}}` : `a_{${row + 1}${col + 1}}`;
    const factor = col === null ? S`\left(f - L(\varphi_0)\right)` : S`L(\varphi_{${col + 1}})`;
    const definition = S`\int${between}\varphi_{${row + 1}}\,${factor}\,dx`;
    if (integrand && antiderivative) {
      return [
        tex(
          chain(
            name,
            definition,
            S`= \int${between}\left(${poly(integrand)}\right)dx`,
            S`= \left[${poly(antiderivative)}\right]${between}`,
            `= ${num(polyValue(antiderivative, b))} - ${arg(polyValue(antiderivative, a))}`,
            eq(value),
          ),
        ),
      ];
    }
    const h = (b - a) / 4;
    const estimate = samples.reduce((sum, item, k) => sum + item.value * [1, 4, 2, 4, 1][k], 0) * (h / 3);
    return [
      tex(`${name} = ${definition}`),
      tex(
        chain(
          S`g(x_k),\;h = ${num(h)}:\quad \tfrac h3\left[g_0+4g_1+2g_2+4g_3+g_4\right]`,
          S`\tfrac{${num(h)}}{3}\left[${sumOf(samples.map((item, k) => item.value * [1, 4, 2, 4, 1][k]))}\right]`,
          eq(estimate),
        ),
      ),
      tex(S`${name} \approx ${num(value)}\quad (n = 800)`),
    ];
  };
  return [
    givenStep(input, c, t),
    {
      title: t('nb.gal_form'),
      lines: () => [
        tex(S`u(x) \approx \varphi_0(x) + ${basis.map((_, i) => `c_{${i + 1}}\\varphi_{${i + 1}}(x)`).join(' + ')}`),
        text(t('nb.gal_form_note')),
        tex(S`\int${between}\varphi_k\left(L(u) - f\right)dx = 0,\qquad k = 1,\dots,${basis.length}`),
      ],
    },
    {
      title: t('nb.phi0'),
      lines: () =>
        input.phi0.trim() || !phi0.poly
          ? [functionLine(S`\varphi_0`, phi0)]
          : phi0Lines(c, phi0.poly, t),
    },
    {
      title: t('nb.basis_derivatives'),
      lines: () => basis.map((fn, i) => functionLine(S`\varphi_{${i + 1}}`, fn)),
    },
    {
      title: t('nb.gal_images'),
      lines: () => [
        imageLine(S`\varphi_0`, phi0, images[0]),
        ...basis.map((fn, i) => imageLine(S`\varphi_{${i + 1}}`, fn, images[i + 1])),
      ],
    },
    ...basis.map(
      (_, row): Step => ({
        title: t('nb.gal_row', { k: row + 1 }),
        lines: () => [
          ...(r.integrals.some((item) => item.row === row && !item.antiderivative)
            ? [text(t('nb.gal_numeric'))]
            : []),
          ...r.integrals.filter((item) => item.row === row).flatMap(integralLines),
        ],
      }),
    ),
    ...gaussSteps(matrix, rhs, system, 'c', t),
    {
      title: t('nb.assemble'),
      lines: () => {
        const parts = basis.map((fn) => (fn.atomic ? fn.tex : S`\left(${fn.tex}\right)`));
        const sum = `u(x) = ${combination(phi0.tex, system.x, parts)}`;
        return solution
          ? [tex(sum), answer(`u(x) \\approx ${polynomialTex(solution)}`)]
          : [answer(sum.replace('u(x) =', 'u(x) \\approx'))];
      },
    },
    {
      title: t('nb.gal_check'),
      lines: () => [
        ...r.orthogonality.map((value, i) =>
          tex(S`\int${between}\varphi_{${i + 1}}\,R\,dx \approx ${num(Math.abs(value) < 1e-9 ? 0 : value)}`),
        ),
        ...(solution ? boundaryCheck(solution, c) : []),
        tex(S`\max|R(x)| \approx ${num(r.residualMax)}`),
      ],
    },
  ];
}

