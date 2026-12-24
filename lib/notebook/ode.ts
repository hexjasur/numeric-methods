import type { EulerRow } from '@/lib/euler';
import type { AdamsRow, OdeProblem, RungeKuttaRow, RungeKuttaStep } from '@/lib/ode';
import type { ExactSolution } from '@/lib/exact-ode';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import { arg, chain, eq, num } from '@/lib/tex';

const S = String.raw;

function given(p: OdeProblem, formula: string[], t: Translate): Step[] {
  const n = p.xs.length - 1;
  const lastStep = p.xs[n] - p.xs[n - 1];
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(`y' = f(x,y) = ${p.formula.tex},\\quad y(${num(p.x0)}) = ${num(p.y0)}`),
        tex(`x \\in [${num(p.x0)},\\,${num(p.xEnd)}],\\quad h = ${num(p.h)}`),
        tex(S`n = \frac{b-x_0}{h} = \frac{${num(p.xEnd)} - ${arg(p.x0)}}{${num(p.h)}} ${eq((p.xEnd - p.x0) / p.h)}`),
        ...(lastStep < p.h * (1 - 1e-9)
          ? [text(t('nb.short_step', { h: num(lastStep) }))]
          : []),
      ],
    },
    { title: t('nb.formula'), lines: () => formula.map(tex) },
  ];
}

function exactSteps(p: OdeProblem, exact: ExactSolution, y: number, t: Translate): Step[] {
  if (!exact.found) return [];
  const value = exact.fn(p.xEnd);
  if (!Number.isFinite(value)) return [];
  return [
    {
      title: t('nb.exact_compare'),
      lines: () => [
        tex(exact.tex),
        tex(`y(${num(p.xEnd)}) ${eq(value, 8)}`),
        tex(`|y(${num(p.xEnd)}) - y_{${p.xs.length - 1}}| = |${num(value, 8)} - ${arg(y, 8)}| ${eq(Math.abs(value - y), 8)}`),
      ],
    },
  ];
}

const finalStep = (p: OdeProblem, y: number, t: Translate): Step => ({
  title: t('nb.answer'),
  lines: () => [answer(`y(${num(p.xEnd)}) \\approx y_{${p.xs.length - 1}} = ${num(y, 8)}`)],
});

const slope = (name: string, p: OdeProblem, x: number, y: number) =>
  tex(chain(`${name} = f(${num(x)},\\,${num(y)})`, ...p.formula.at({ x, y })));

export function eulerNotebook(
  p: OdeProblem,
  rows: EulerRow[],
  exact: ExactSolution,
  improved: boolean,
  t: Translate,
): Step[] {
  const last = rows[rows.length - 1];
  const result = improved ? last.improved : last.y;
  return [
    ...given(
      p,
      improved
        ? [
            S`k_1 = f(x_i,\,y_i)`,
            S`\tilde y_{i+1} = y_i + h\,k_1,\qquad k_2 = f(x_{i+1},\,\tilde y_{i+1})`,
            S`y_{i+1} = y_i + \frac{h}{2}\,(k_1 + k_2)`,
          ]
        : [S`x_{i+1} = x_i + h,\qquad y_{i+1} = y_i + h\,f(x_i,\,y_i)`],
      t,
    ),
    ...rows.slice(0, -1).map((row, i): Step => {
      const s = row.step!;
      const next = rows[i + 1].x;
      return {
        title: t('nb.node_step', { n: i + 1, x: num(next) }),
        lines: () => {
          const xLine = tex(`x_{${i + 1}} = x_{${i}} + h = ${num(row.x)} + ${num(s.h)} = ${num(next)}`);
          if (!improved) {
            return [
              slope(`f(x_{${i}},y_{${i}})`, p, row.x, row.y),
              xLine,
              tex(
                chain(
                  `y_{${i + 1}} = y_{${i}} + h\\,f(x_{${i}},y_{${i}})`,
                  `${num(row.y)} + ${num(s.h)}\\cdot ${arg(s.slope)}`,
                  `= ${num(row.y)} + ${arg(s.h * s.slope)}`,
                  eq(s.next),
                ),
              ),
            ];
          }
          return [
            slope('k_1', p, row.x, row.improved),
            xLine,
            tex(
              chain(
                `\\tilde y_{${i + 1}} = y_{${i}} + h\\,k_1`,
                `${num(row.improved)} + ${num(s.h)}\\cdot ${arg(s.k1)}`,
                eq(s.predicted),
              ),
            ),
            slope('k_2', p, next, s.predicted),
            tex(
              chain(
                `y_{${i + 1}}`,
                S`${num(row.improved)} + \frac{${num(s.h)}}{2}\cdot\left(${num(s.k1)} + ${arg(s.k2)}\right)`,
                `= ${num(row.improved)} + ${arg(s.nextImproved - row.improved)}`,
                eq(s.nextImproved),
              ),
            ),
          ];
        },
      };
    }),
    ...exactSteps(p, exact, result, t),
    finalStep(p, result, t),
  ];
}

const RK_FORMULA = [
  S`k_0 = h f(x_i,\,y_i),\qquad k_1 = h f\!\left(x_i+\tfrac h2,\;y_i+\tfrac{k_0}2\right)`,
  S`k_2 = h f\!\left(x_i+\tfrac h2,\;y_i+\tfrac{k_1}2\right),\qquad k_3 = h f(x_i+h,\;y_i+k_2)`,
  S`\Delta y_i = \tfrac16\,(k_0+2k_1+2k_2+k_3),\qquad y_{i+1} = y_i + \Delta y_i`,
];

/** Four slopes, their weighted mean and the next value, fully written out. */
function rungeKuttaLines(p: OdeProblem, i: number, y: number, step: RungeKuttaStep): Line[] {
  const [s0, s1, s2, s3] = step.stages;
  const stage = (n: number, s: typeof s0, argument: string | null): Line[] => [
    ...(argument ? [tex(argument)] : []),
    slope(`f_{${n}}`, p, s.x, s.y),
    tex(`k_{${n}} = h\\,f_{${n}} = ${num(step.h)}\\cdot ${arg(s.f)} ${eq(s.k)}`),
  ];
  const half = (previous: number, k: number, s: typeof s0) =>
    S`x_{${i}}+\tfrac h2 = ${num(s.x)},\quad y_{${i}}+\tfrac{k_${previous}}2 = ${num(y)} + \frac{${num(k)}}{2} ${eq(s.y)}`;
  return [
    ...stage(0, s0, null),
    ...stage(1, s1, half(0, s0.k, s1)),
    ...stage(2, s2, half(1, s1.k, s2)),
    ...stage(3, s3, S`x_{${i}}+h = ${num(s3.x)},\quad y_{${i}}+k_2 = ${num(y)} + ${arg(s2.k)} ${eq(s3.y)}`),
    tex(
      chain(
        `\\Delta y_{${i}}`,
        S`\tfrac16\,(${num(s0.k)} + 2\cdot ${arg(s1.k)} + 2\cdot ${arg(s2.k)} + ${arg(s3.k)})`,
        S`= \frac{${num(6 * step.delta)}}{6}`,
        eq(step.delta),
      ),
    ),
    tex(
      `y_{${i + 1}} = y_{${i}} + \\Delta y_{${i}} = ${num(y)} + ${arg(step.delta)} ${eq(step.next, 8)}`,
    ),
  ];
}

export function rungeKuttaNotebook(
  p: OdeProblem,
  rows: RungeKuttaRow[],
  exact: ExactSolution,
  t: Translate,
): Step[] {
  const result = rows[rows.length - 1].y;
  return [
    ...given(p, RK_FORMULA, t),
    ...rows.slice(0, -1).map(
      (row, i): Step => ({
        title: t('nb.node_step', { n: i + 1, x: num(rows[i + 1].x) }),
        lines: () => rungeKuttaLines(p, i, row.y, row.step!),
      }),
    ),
    ...exactSteps(p, exact, result, t),
    finalStep(p, result, t),
  ];
}

export function adamsNotebook(
  p: OdeProblem,
  rows: AdamsRow[],
  exact: ExactSolution,
  t: Translate,
): Step[] {
  const result = rows[rows.length - 1].y;
  const qLines = (i: number): Line[] => [
    slope(`f_{${i}}`, p, rows[i].x, rows[i].y),
    tex(`q_{${i}} = h f_{${i}} = ${num(p.h)}\\cdot ${arg(rows[i].f)} ${eq(rows[i].q)}`),
  ];
  const adamsLines = (i: number): Line[] => {
    const { q, delta1, delta2, delta3, terms } = rows[i + 1].prediction!;
    return [
      ...qLines(i),
      tex(`\\Delta q_{${i - 1}} = q_{${i}} - q_{${i - 1}} = ${num(q[0])} - ${arg(q[1])} ${eq(delta1)}`),
      tex(
        chain(
          `\\Delta^2 q_{${i - 2}} = q_{${i}} - 2q_{${i - 1}} + q_{${i - 2}}`,
          `${num(q[0])} - 2\\cdot ${arg(q[1])} + ${arg(q[2])}`,
          eq(delta2),
        ),
      ),
      tex(
        chain(
          `\\Delta^3 q_{${i - 3}} = q_{${i}} - 3q_{${i - 1}} + 3q_{${i - 2}} - q_{${i - 3}}`,
          `${num(q[0])} - 3\\cdot ${arg(q[1])} + 3\\cdot ${arg(q[2])} - ${arg(q[3])}`,
          eq(delta3),
        ),
      ),
      tex(
        chain(
          `y_{${i + 1}}`,
          S`${num(rows[i].y)} + ${arg(q[0])} + \tfrac12\cdot ${arg(delta1)} + \tfrac5{12}\cdot ${arg(delta2)} + \tfrac38\cdot ${arg(delta3)}`,
          `= ${[rows[i].y, ...terms].map((value, k) => (k === 0 ? num(value) : arg(value))).join(' + ')}`,
          eq(rows[i + 1].y, 8),
        ),
      ),
    ];
  };
  return [
    ...given(
      p,
      [
        S`q_i = h f(x_i,\,y_i)`,
        S`y_{i+1} = y_i + q_i + \tfrac12\Delta q_{i-1} + \tfrac5{12}\Delta^2 q_{i-2} + \tfrac38\Delta^3 q_{i-3}`,
      ],
      t,
    ),
    {
      title: t('nb.adams_start'),
      lines: () => [text(t('nb.adams_start_note')), ...RK_FORMULA.map(tex)],
    },
    ...rows.slice(0, -1).map((row, i): Step => {
      const next = rows[i + 1];
      const params = { n: i + 1, x: num(next.x) };
      return next.startup
        ? {
            title: t('nb.adams_rk', params),
            lines: () => [
              ...(next.method === 'boundary' ? [text(t('nb.adams_boundary'))] : []),
              ...rungeKuttaLines(p, i, row.y, next.startup!),
            ],
          }
        : {
            title: t('nb.adams_step', params),
            lines: () => [
              // The first three q were never needed by Runge–Kutta, so they are worked out here
              ...(i === 3 ? [0, 1, 2].flatMap(qLines) : []),
              ...adamsLines(i),
            ],
          };
    }),
    ...exactSteps(p, exact, result, t),
    finalStep(p, result, t),
  ];
}
