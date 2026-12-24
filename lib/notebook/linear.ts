import type { BvpInput, BvpResult } from '@/lib/bvp-finite-difference';
import type { LinearSolution } from '@/lib/linear-system';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import type { SweepResult } from '@/lib/sweep';
import { arg, chain, eq, exprTex, formulaOf, joinSigned, num, operatorLhsTex } from '@/lib/tex';
import type { SweepRow } from '@/lib/tridiagonal';

const S = String.raw;

/** 2x_1 - x_2 = 4: zero coefficients are left out and 1 is not written. */
export function linearRow(coefficients: number[], names: string[], rhs: number): string {
  const left = joinSigned(
    coefficients.map((c, i) => {
      const value = num(c);
      if (value === '0') return '';
      if (value === '1') return names[i];
      if (value === '-1') return `-${names[i]}`;
      return `${value}${value.includes('cdot') ? '\\,' : ''}${names[i]}`;
    }),
  );
  return `${left} &= ${num(rhs)}`;
}

export const cases = (rows: string[]) => S`\begin{cases}${rows.map((row) => row.replace('&', '')).join(S` \\ `)}\end{cases}`;

const augmented = (matrix: number[][]) =>
  S`\left[\begin{array}{${'r'.repeat(matrix[0].length - 1)}|r}${matrix
    .map((row) => row.map((value) => num(value)).join(' & '))
    .join(S` \\ `)}\end{array}\right]`;

/** Gaussian elimination written out: every multiplier, matrix and back substitution. */
export function gaussSteps(
  matrix: number[][],
  rhs: number[],
  solution: LinearSolution,
  symbol: string,
  t: Translate,
): Step[] {
  const { x, steps } = solution;
  const size = rhs.length;
  const upper = steps[steps.length - 1].matrix;
  return [
    {
      title: t('nb.gauss_system'),
      lines: () => [
        tex(
          cases(
            matrix.map((row, i) => linearRow(row, row.map((_, k) => `${symbol}_{${k + 1}}`), rhs[i])),
          ),
        ),
        tex(augmented(matrix.map((row, i) => [...row, rhs[i]]))),
      ],
    },
    ...steps
      .filter((step) => step.factors.length > 0)
      .map(
        (step, index): Step => ({
          title: t('nb.gauss_step', { column: step.column + 1 }),
          lines: () => {
            const before = (index === 0 ? matrix.map((row, i) => [...row, rhs[i]]) : steps[index - 1].matrix).map(
              (row) => row,
            );
            const swapped = [...before];
            const lines: Line[] = [];
            if (step.swappedWith !== null) {
              const [p, q] = [step.column, step.swappedWith];
              [swapped[p], swapped[q]] = [swapped[q], swapped[p]];
              lines.push(
                text(t('nb.gauss_swap', { a: p + 1, b: q + 1 })),
                tex(augmented(swapped)),
              );
            }
            const pivot = swapped[step.column][step.column];
            return [
              ...lines,
              ...step.factors.map(({ row, value }) =>
                tex(
                  S`m_{${row + 1}${step.column + 1}} = \frac{${num(swapped[row][step.column])}}{${num(pivot)}} ${eq(value)},\qquad R_{${row + 1}} := R_{${row + 1}} - ${arg(value)}\,R_{${step.column + 1}}`,
                ),
              ),
              tex(augmented(step.matrix)),
            ];
          },
        }),
      ),
    {
      title: t('nb.gauss_back'),
      lines: () =>
        Array.from({ length: size }, (_, k) => size - 1 - k).map((i) => {
          const known = Array.from({ length: size - 1 - i }, (_, k) => i + 1 + k).filter(
            (k) => upper[i][k] !== 0,
          );
          const top = [num(upper[i][size]), ...known.map((k) => `- ${arg(upper[i][k])}\\cdot ${arg(x[k])}`)].join(' ');
          return tex(chain(`${symbol}_{${i + 1}}`, S`\frac{${top}}{${num(upper[i][i])}}`, eq(x[i])));
        }),
    },
  ];
}

const ROWS_PER_STEP = 4;

function chunk<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, k) =>
    items.slice(k * size, (k + 1) * size),
  );
}

/** Forward and backward sweep. `names` are the unknowns, `first` the number of row 0. */
export function sweepSteps(rows: SweepRow[], names: string[], first: number, t: Translate): Step[] {
  const forward = (k: number): Line[] => {
    const row = rows[k];
    const previous = rows[k - 1];
    const i = k + first;
    return [
      previous
        ? tex(
            chain(
              `m_{${i}} = b_{${i}} + a_{${i}}u_{${i - 1}}`,
              `${num(row.b)} + ${arg(row.a)}\\cdot ${arg(previous.u)}`,
              eq(row.pivot),
            ),
          )
        : tex(`m_{${i}} = b_{${i}} = ${num(row.b)}`),
      tex(S`u_{${i}} = -\frac{c_{${i}}}{m_{${i}}} = -\frac{${num(row.c)}}{${num(row.pivot)}} ${eq(row.u)}`),
      previous
        ? tex(
            chain(
              S`v_{${i}} = \frac{d_{${i}} - a_{${i}}v_{${i - 1}}}{m_{${i}}}`,
              S`\frac{${num(row.d)} - ${arg(row.a)}\cdot ${arg(previous.v)}}{${num(row.pivot)}}`,
              eq(row.v),
            ),
          )
        : tex(S`v_{${i}} = \frac{d_{${i}}}{m_{${i}}} = \frac{${num(row.d)}}{${num(row.pivot)}} ${eq(row.v)}`),
    ];
  };
  const backward = (k: number): Line => {
    const row = rows[k];
    const next = rows[k + 1];
    const i = k + first;
    return next
      ? tex(
          chain(
            `${names[k]} = u_{${i}}${names[k + 1]} + v_{${i}}`,
            `${arg(row.u)}\\cdot ${arg(next.x)} + ${arg(row.v)}`,
            eq(row.x),
          ),
        )
      : tex(`${names[k]} = v_{${i}} ${eq(row.v)}`);
  };
  const order = rows.map((_, k) => k);
  return [
    {
      title: t('nb.sweep_formula'),
      lines: () => [
        tex(S`m_i = b_i + a_i u_{i-1},\qquad u_i = -\frac{c_i}{m_i},\qquad v_i = \frac{d_i - a_i v_{i-1}}{m_i}`),
        tex(S`x_n = v_n,\qquad x_i = u_i x_{i+1} + v_i`),
      ],
    },
    ...chunk(order, ROWS_PER_STEP).map(
      (group): Step => ({
        title: t('nb.sweep_forward', { from: group[0] + first, to: group[group.length - 1] + first }),
        lines: () => group.flatMap(forward),
      }),
    ),
    {
      title: t('nb.sweep_backward'),
      lines: () => [...order].reverse().map(backward),
    },
  ];
}

const vectorOf = (names: string[], rows: SweepRow[]) =>
  names.map((name, k) => `${name} \\approx ${num(rows[k].x)}`).join(',\\;');

export function sweepNotebook(r: SweepResult, t: Translate): Step[] {
  const names = r.rows.map((_, k) => `x_{${k + 1}}`);
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(
          cases(
            r.rows.map((row, k) =>
              linearRow(
                r.rows.map((_, j) => (j === k - 1 ? row.a : j === k ? row.b : j === k + 1 ? row.c : 0)),
                names,
                row.d,
              ),
            ),
          ),
        ),
        text(t(r.diagonallyDominant ? 'nb.sweep_dominant' : 'nb.sweep_not_dominant')),
      ],
    },
    ...sweepSteps(r.rows, names, 1, t),
    {
      title: t('nb.check'),
      lines: () =>
        r.rows.map((row, k) => {
          const parts = [
            k > 0 ? `${arg(row.a)}\\cdot ${arg(r.rows[k - 1].x)}` : '',
            `${arg(row.b)}\\cdot ${arg(row.x)}`,
            k < r.rows.length - 1 ? `${arg(row.c)}\\cdot ${arg(r.rows[k + 1].x)}` : '',
          ].filter(Boolean);
          return tex(`${parts.join(' + ')} \\approx ${num(row.d - row.residual)}\\quad (d_{${k + 1}} = ${num(row.d)})`);
        }),
    },
    { title: t('nb.answer'), lines: () => [answer(vectorOf(names, r.rows))] },
  ];
}

export function bvpNotebook(input: BvpInput, r: BvpResult, t: Translate): Step[] {
  const [p, q, f] = [input.p, input.q, input.f].map(formulaOf);
  const { h, n, rows, left, right } = r;
  const names = rows.map((_, i) => `y_{${i}}`);
  const condition = ([c0, c1, c2]: [number, number, number], at: number) =>
    linearRow([c0, c1], [`y(${num(at)})`, `y'(${num(at)})`], c2).replace('&', '');
  const inner = rows.filter((row) => row.values);
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(
          `${operatorLhsTex({ tex: '1', atomic: true }, exprTex(input.p), exprTex(input.q), 'y')} = ${f.tex}`,
        ),
        tex(cases([condition(left, r.a), condition(right, r.b)])),
        tex(S`h = \frac{b-a}{n} = \frac{${num(r.b)} - ${arg(r.a)}}{${n}} ${eq(h)}`),
        tex(rows.map((row) => `x_{${row.i}} = ${num(row.at)}`).slice(0, 12).join(',\\;') + (n > 11 ? ',\\dots' : '')),
      ],
    },
    {
      title: t('nb.bvp_formula'),
      lines: () => [
        tex(S`y''_i \approx \frac{y_{i+1}-2y_i+y_{i-1}}{h^2},\qquad y'_i \approx \frac{y_{i+1}-y_{i-1}}{2h}`),
        text(t('nb.bvp_multiply')),
        tex(S`\underbrace{\left(1-\tfrac h2P_i\right)}_{a_i}y_{i-1} + \underbrace{\left(-2+h^2Q_i\right)}_{b_i}y_i + \underbrace{\left(1+\tfrac h2P_i\right)}_{c_i}y_{i+1} = \underbrace{h^2f_i}_{d_i}`),
      ],
    },
    {
      title: t('nb.bvp_boundary'),
      lines: () => [
        tex(S`y'(a)\approx\frac{y_1-y_0}{h},\qquad y'(b)\approx\frac{y_n-y_{n-1}}{h}`),
        tex(
          S`b_0 = m_0 - \frac{m_1}{h} = ${num(left[0])} - \frac{${num(left[1])}}{${num(h)}} ${eq(rows[0].b)},\quad c_0 = \frac{m_1}{h} ${eq(rows[0].c)},\quad d_0 = ${num(rows[0].d)}`,
        ),
        tex(
          S`a_{${n}} = -\frac{g_1}{h} ${eq(rows[n].a)},\quad b_{${n}} = g_0 + \frac{g_1}{h} = ${num(right[0])} + \frac{${num(right[1])}}{${num(h)}} ${eq(rows[n].b)},\quad d_{${n}} = ${num(rows[n].d)}`,
        ),
      ],
    },
    ...inner.map((row): Step => {
      const { i, at, values } = row;
      const v = values!;
      return {
        title: t('nb.bvp_node', { i, x: num(at) }),
        lines: () => [
          tex(chain(`P_{${i}} = P(${num(at)})`, ...p.at({ x: at }))),
          tex(chain(`Q_{${i}} = Q(${num(at)})`, ...q.at({ x: at }))),
          tex(chain(`f_{${i}} = f(${num(at)})`, ...f.at({ x: at }))),
          tex(S`a_{${i}} = 1 - \frac{${num(h)}}{2}\cdot ${arg(v.p)} ${eq(row.a)},\qquad c_{${i}} = 1 + \frac{${num(h)}}{2}\cdot ${arg(v.p)} ${eq(row.c)}`),
          tex(S`b_{${i}} = -2 + ${num(h)}^2\cdot ${arg(v.q)} ${eq(row.b)},\qquad d_{${i}} = ${num(h)}^2\cdot ${arg(v.f)} ${eq(row.d)}`),
        ],
      };
    }),
    {
      title: t('nb.bvp_system'),
      lines: () =>
        n <= 10
          ? [
              tex(
                cases(
                  rows.map((row, k) =>
                    linearRow(
                      rows.map((_, j) => (j === k - 1 ? row.a : j === k ? row.b : j === k + 1 ? row.c : 0)),
                      names,
                      row.d,
                    ),
                  ),
                ),
              ),
            ]
          : [text(t('nb.bvp_large', { count: n + 1 }))],
    },
    ...sweepSteps(rows, names, 0, t),
    { title: t('nb.answer'), lines: () => [answer(shortVector(names, rows))] },
  ];
}

const shortVector = (names: string[], rows: SweepRow[]) => {
  const items = names.map((name, k) => `${name} \\approx ${num(rows[k].x)}`);
  return items.length > 12
    ? [...items.slice(0, 6), '\\dots', ...items.slice(-3)].join(',\\;')
    : items.join(',\\;');
};
