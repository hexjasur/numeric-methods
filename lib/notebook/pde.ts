import type { HeatInput, HeatResult } from '@/lib/heat-equation';
import { sweepSteps } from '@/lib/notebook/linear';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import type { Grid } from '@/lib/pde-grid';
import { arg, chain, eq, formulaOf, num, shorten, type Formula } from '@/lib/tex';
import type { SweepRow } from '@/lib/tridiagonal';
import { THETA, type WaveInput, type WaveResult } from '@/lib/wave-equation';

export type Scheme = 'explicit' | 'implicit';

const S = String.raw;
const zero = (source: string) => formulaOf(source).tex === '0';
const u = (i: number, j: number) => `u_{${i}}^{${j}}`;

/** Final layer as the answer, shortened when the grid is fine. */
function lastLayer(grid: Grid, layers: number[][], t: Translate): Step {
  return {
    title: t('nb.pde_answer', { t: num(grid.T) }),
    lines: () => [
      answer(
        shorten(
          layers[grid.m].map((value, i) => `u(${num(grid.xs[i])}) \\approx ${num(value)}`),
          8,
          '\\dots',
        ).join(',\\;'),
      ),
    ],
  };
}

const gridLines = (g: Grid): Line[] => [
  tex(S`h = \frac{b-a}{n} = \frac{${num(g.b)} - ${arg(g.a)}}{${g.n}} ${eq(g.h)},\qquad \tau = \frac{T}{m} = \frac{${num(g.T)}}{${g.m}} ${eq(g.tau)}`),
];

const initialLayer = (g: Grid, formula: Formula, name: string): Line[] =>
  g.xs.map((x, i) => tex(chain(`${u(i, 0)} = ${name}(${num(x)})`, ...formula.at({ x, t: 0 }))));

const boundaryLine = (g: Grid, i: number, j: number, formula: Formula, name: string) =>
  tex(chain(`${u(i, j)} = ${name}(${num(g.ts[j])})`, ...formula.at({ x: g.xs[i], t: g.ts[j] })));

/** The tridiagonal system of one implicit layer, then its sweep. */
function implicitLayer(g: Grid, j: number, rows: SweepRow[], right: (i: number) => Line[], t: Translate): Step[] {
  const names = rows.map((_, k) => u(k + 1, j));
  const params = { j, t: num(g.ts[j]) };
  return [
    {
      title: t('nb.pde_rhs', params),
      lines: () => rows.flatMap((_, k) => right(k + 1)),
    },
    ...sweepSteps(rows, names, 1, t)
      .slice(1)
      .map((step) => ({ ...step, title: `${t('nb.pde_layer', params)}: ${step.title}` })),
  ];
}

export function heatNotebook(input: HeatInput, r: HeatResult, scheme: Scheme, t: Translate): Step[] {
  const [f, u0, left, right] = [input.f, input.u0, input.left, input.right].map(formulaOf);
  const { n, m, h, tau, xs, ts, c2 } = r;
  const rate = r.r;
  const noSource = zero(input.f);
  const layers = r[scheme];
  const explicitLayer = (j: number): Step => ({
    title: t('nb.pde_layer', { j: j + 1, t: num(ts[j + 1]) }),
    lines: () => {
      const now = layers[j];
      return [
        boundaryLine(r, 0, j + 1, left, 'u_a'),
        ...Array.from({ length: n - 1 }, (_, k) => k + 1).flatMap((i): Line[] => {
          const source = r.f(xs[i], ts[j]);
          return [
            ...(noSource
              ? []
              : [tex(chain(`f(${num(xs[i])},\\,${num(ts[j])})`, ...f.at({ x: xs[i], t: ts[j] })))]),
            tex(
              chain(
                u(i, j + 1),
                S`${num(now[i])} + ${num(rate)}\cdot\left(${num(now[i - 1])} - 2\cdot ${arg(now[i])} + ${arg(now[i + 1])}\right)${noSource ? '' : ` + ${num(tau)}\\cdot ${arg(source)}`}`,
                `= ${num(now[i])} + ${arg(rate * (now[i - 1] - 2 * now[i] + now[i + 1]))}${noSource ? '' : ` + ${arg(tau * source)}`}`,
                eq(layers[j + 1][i]),
              ),
            ),
          ];
        }),
        boundaryLine(r, n, j + 1, right, 'u_b'),
      ];
    },
  });
  const implicitSteps = (j: number): Step[] => {
    const system = r.implicitSweep(j);
    return implicitLayer(
      r,
      j + 1,
      system,
      (i) => {
        const at = ts[j + 1];
        const source = r.f(xs[i], at);
        const row = system[i - 1];
        const parts = [
          num(layers[j][i]),
          noSource ? '' : `${num(tau)}\\cdot ${arg(source)}`,
          i === 1 ? `${num(rate)}\\cdot ${arg(layers[j + 1][0])}` : '',
          i === n - 1 ? `${num(rate)}\\cdot ${arg(layers[j + 1][n])}` : '',
        ].filter(Boolean);
        return [
          ...(noSource ? [] : [tex(chain(`f(${num(xs[i])},\\,${num(at)})`, ...f.at({ x: xs[i], t: at })))]),
          tex(`d_{${i}} = ${parts.join(' + ')} ${eq(row.d)}`),
        ];
      },
      t,
    );
  };
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(`u_t = ${c2 === 1 ? '' : num(c2)}u_{xx}${noSource ? '' : ` + ${f.tex}`}`),
        tex(`u(x,0) = ${u0.tex},\\quad u(${num(r.a)},t) = ${left.tex},\\quad u(${num(r.b)},t) = ${right.tex}`),
        ...gridLines(r),
      ],
    },
    {
      title: t('nb.pde_ratio'),
      lines: () => [
        tex(S`r = \frac{c^2\tau}{h^2} = \frac{${num(c2)}\cdot ${num(tau)}}{${num(h)}^2} ${eq(rate)}`),
        text(
          t(
            scheme === 'implicit'
              ? 'nb.implicit_stable'
              : r.explicitStable
                ? 'nb.heat_stable'
                : 'nb.heat_unstable',
            { r: num(rate), tau: formatPlain(r.tauLimit) },
          ),
        ),
      ],
    },
    {
      title: t('nb.pde_scheme'),
      lines: () =>
        scheme === 'explicit'
          ? [
              tex(S`\frac{u_i^{j+1}-u_i^j}{\tau} = c^2\,\frac{u_{i-1}^j-2u_i^j+u_{i+1}^j}{h^2} + f_i^j`),
              tex(S`u_i^{j+1} = u_i^j + r\left(u_{i-1}^j-2u_i^j+u_{i+1}^j\right) + \tau f_i^j`),
            ]
          : [
              tex(S`-r\,u_{i-1}^{j+1} + (1+2r)\,u_i^{j+1} - r\,u_{i+1}^{j+1} = u_i^j + \tau f_i^{j+1}`),
              tex(`a_i = c_i = -r ${eq(-rate)},\\qquad b_i = 1 + 2r ${eq(1 + 2 * rate)}`),
              text(t('nb.pde_boundary_rhs')),
            ],
    },
    { title: t('nb.pde_initial'), lines: () => initialLayer(r, u0, 'u_0') },
    ...Array.from({ length: m }, (_, j) => j).flatMap((j) =>
      scheme === 'explicit' ? [explicitLayer(j)] : lazy(() => implicitSteps(j), n - 1),
    ),
    lastLayer(r, layers, t),
  ];
}

const formatPlain = (value: number) => String(Number(value.toPrecision(4)));

/**
 * Steps of one implicit layer. Their number is known from the size of the system, but the
 * system itself is solved only when one of them is opened.
 */
function lazy(build: () => Step[], size: number): Step[] {
  let steps: Step[] | null = null;
  const get = () => (steps ??= build());
  const count = 2 + Math.ceil(size / 4);
  return Array.from({ length: count }, (_, k) => ({
    get title() {
      return get()[k].title;
    },
    lines: () => get()[k].lines(),
  }));
}

export function waveNotebook(input: WaveInput, r: WaveResult, scheme: Scheme, t: Translate): Step[] {
  const [f, phi1, phi2, left, right] = [input.f, input.phi1, input.phi2, input.left, input.right].map(formulaOf);
  const { n, m, h, tau, xs, ts, c, sigma } = r;
  const s2 = sigma * sigma;
  const noSource = zero(input.f);
  const layers = r[scheme];
  const inner = Array.from({ length: n - 1 }, (_, k) => k + 1);
  const source = (i: number, j: number): Line[] =>
    noSource ? [] : [tex(chain(`f(${num(xs[i])},\\,${num(ts[j])})`, ...f.at({ x: xs[i], t: ts[j] })))];
  const bend = (j: number, i: number) => layers[j][i - 1] - 2 * layers[j][i] + layers[j][i + 1];
  const bendTex = (j: number, i: number) =>
    S`\left(${num(layers[j][i - 1])} - 2\cdot ${arg(layers[j][i])} + ${arg(layers[j][i + 1])}\right)`;

  const explicitLayer = (j: number): Step => ({
    title: t('nb.pde_layer', { j: j + 1, t: num(ts[j + 1]) }),
    lines: () => [
      boundaryLine(r, 0, j + 1, left, S`\psi_1`),
      ...inner.flatMap((i): Line[] => {
        const now = layers[j][i];
        const load = tau * tau * r.f(xs[i], ts[j]);
        return [
          ...source(i, j),
          tex(
            chain(
              u(i, j + 1),
              `2\\cdot ${arg(now)} - ${arg(layers[j - 1][i])} + ${num(s2)}\\cdot ${bendTex(j, i)}${noSource ? '' : ` + ${num(tau)}^2\\cdot ${arg(r.f(xs[i], ts[j]))}`}`,
              `= ${num(2 * now)} - ${arg(layers[j - 1][i])} + ${arg(s2 * bend(j, i))}${noSource ? '' : ` + ${arg(load)}`}`,
              eq(layers[j + 1][i]),
            ),
          ),
        ];
      }),
      boundaryLine(r, n, j + 1, right, S`\psi_2`),
    ],
  });
  const implicitSteps = (j: number): Step[] => {
    const system = r.implicitSweep(j);
    return implicitLayer(
      r,
      j + 1,
      system,
      (i) => {
        const edges = [
          i === 1 ? ` + ${num(s2 * THETA)}\\cdot ${arg(layers[j + 1][0])}` : '',
          i === n - 1 ? ` + ${num(s2 * THETA)}\\cdot ${arg(layers[j + 1][n])}` : '',
        ].join('');
        return [
          ...source(i, j),
          tex(
            chain(
              `d_{${i}}`,
              `2\\cdot ${arg(layers[j][i])} - ${arg(layers[j - 1][i])} + ${num(s2 * (1 - 2 * THETA))}\\cdot ${bendTex(j, i)} + ${num(s2 * THETA)}\\cdot ${bendTex(j - 1, i)}${noSource ? '' : ` + ${num(tau)}^2\\cdot ${arg(r.f(xs[i], ts[j]))}`}${edges}`,
              eq(system[i - 1].d),
            ),
          ),
        ];
      },
      t,
    );
  };
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(`u_{tt} = ${c === 1 ? '' : num(c * c)}u_{xx}${noSource ? '' : ` + ${f.tex}`}`),
        tex(`u(x,0) = ${phi1.tex},\\quad u_t(x,0) = ${phi2.tex}`),
        tex(`u(${num(r.a)},t) = ${left.tex},\\quad u(${num(r.b)},t) = ${right.tex}`),
        ...gridLines(r),
      ],
    },
    {
      title: t('nb.pde_ratio'),
      lines: () => [
        tex(S`\sigma = \frac{c\,\tau}{h} = \frac{${num(c)}\cdot ${num(tau)}}{${num(h)}} ${eq(sigma)},\qquad \sigma^2 ${eq(s2)}`),
        text(
          t(scheme === 'implicit' ? 'nb.implicit_stable' : r.stable ? 'nb.wave_stable' : 'nb.wave_unstable', {
            r: num(sigma),
          }),
        ),
      ],
    },
    {
      title: t('nb.pde_scheme'),
      lines: () =>
        scheme === 'explicit'
          ? [
              tex(S`\frac{u_i^{j+1}-2u_i^j+u_i^{j-1}}{\tau^2} = c^2\,\frac{u_{i-1}^j-2u_i^j+u_{i+1}^j}{h^2} + f_i^j`),
              tex(S`u_i^{j+1} = 2u_i^j - u_i^{j-1} + \sigma^2\left(u_{i-1}^j-2u_i^j+u_{i+1}^j\right) + \tau^2 f_i^j`),
            ]
          : [
              tex(S`u_i^{j+1} - 2u_i^j + u_i^{j-1} = \sigma^2\left[\theta\,\delta^2u_i^{j+1} + (1-2\theta)\,\delta^2u_i^j + \theta\,\delta^2u_i^{j-1}\right] + \tau^2 f_i^j`),
              tex(S`\delta^2u_i = u_{i-1}-2u_i+u_{i+1},\qquad \theta = ${num(THETA)}`),
              tex(`a_i = c_i = -\\theta\\sigma^2 ${eq(-THETA * s2)},\\qquad b_i = 1 + 2\\theta\\sigma^2 ${eq(1 + 2 * THETA * s2)}`),
              text(t('nb.pde_boundary_rhs')),
            ],
    },
    { title: t('nb.pde_initial'), lines: () => initialLayer(r, phi1, S`\varphi_1`) },
    {
      title: t('nb.wave_first', { t: num(ts[1]) }),
      lines: () => [
        tex(S`u_i^1 = u_i^0 + \tau\,\varphi_2(x_i)`),
        boundaryLine(r, 0, 1, left, S`\psi_1`),
        ...inner.flatMap((i) => [
          tex(chain(S`\varphi_2(${num(xs[i])})`, ...phi2.at({ x: xs[i], t: 0 }))),
          tex(`${u(i, 1)} = ${num(layers[0][i])} + ${num(tau)}\\cdot ${arg(r.phi2(xs[i], 0))} ${eq(layers[1][i])}`),
        ]),
        boundaryLine(r, n, 1, right, S`\psi_2`),
      ],
    },
    ...Array.from({ length: m - 1 }, (_, k) => k + 1).flatMap((j) =>
      scheme === 'explicit' ? [explicitLayer(j)] : lazy(() => implicitSteps(j), n - 1),
    ),
    lastLayer(r, layers, t),
  ];
}
