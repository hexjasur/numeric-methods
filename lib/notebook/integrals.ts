import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import {
  simpsonKind,
  SIMPSON_WEIGHT,
  type Quadrature,
  type RectangleResult,
  type SimpsonResult,
  type TrapezoidResult,
} from '@/lib/quadrature';
import { arg, chain, eq, num, shorten, sumOf } from '@/lib/tex';

const NODES_PER_STEP = 5;
const S = String.raw;

/** Steps every rule starts with: data, step h, all nodes with f(x) worked out. */
function opening(q: Quadrature, t: Translate): Step[] {
  const groups: Step[] = [];
  for (let start = 0; start <= q.n; start += NODES_PER_STEP) {
    const nodes = q.nodes.slice(start, start + NODES_PER_STEP);
    const last = nodes[nodes.length - 1].i;
    groups.push({
      title: t('nb.nodes', { from: start, to: last }),
      lines: () =>
        nodes.flatMap(({ i, x }): Line[] => [
          tex(`x_{${i}} = a + ${i}h = ${num(q.a)} + ${i}\\cdot ${num(q.h)} ${eq(x)}`),
          tex(chain(`y_{${i}} = f(${num(x)})`, ...q.formula.at({ x }))),
        ]),
    });
  }
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(`I = ${q.integralTex}`),
        tex(`f(x) = ${q.formula.tex},\\quad a = ${num(q.a)},\\quad b = ${num(q.b)},\\quad n = ${q.n}`),
      ],
    },
    {
      title: t('nb.step_size'),
      lines: () => [tex(S`h = \frac{b-a}{n} = \frac{${num(q.b)} - ${arg(q.a)}}{${q.n}} ${eq(q.h)}`)],
    },
    ...groups,
  ];
}

function closing(q: Quadrature, integral: number, symbol: string, t: Translate): Step[] {
  return [
    ...(Number.isFinite(q.reference)
      ? [
          {
            title: t('nb.error_estimate'),
            lines: () => [
              text(t('nb.reference')),
              tex(S`I^{*} \approx ${num(q.reference, 8)}`),
              tex(
                `|I^{*} - ${symbol}| = |${num(q.reference, 8)} - ${arg(integral, 8)}| ${eq(Math.abs(q.reference - integral), 8)}`,
              ),
            ],
          },
        ]
      : []),
    { title: t('nb.answer'), lines: () => [answer(`I = ${q.integralTex} \\approx ${num(integral, 8)}`)] },
  ];
}

export function rectangleNotebook(r: RectangleResult, t: Translate): Step[] {
  const ys = r.nodes.map((node) => node.y);
  const sum = (title: string, symbol: string, bounds: string, values: number[], names: string, total: number): Step => ({
    title: t(title),
    lines: () => [
      tex(`${symbol} = h\\sum_{${bounds}} f(x_i) = h\\,(${names})`),
      tex(
        chain(
          symbol,
          `${num(r.h)}\\cdot\\left(${sumOf(values)}\\right)`,
          `= ${num(r.h)}\\cdot ${arg(total / r.h)}`,
          eq(total, 8),
        ),
      ),
    ],
  });
  const names = (from: number, to: number) =>
    shorten(Array.from({ length: to - from + 1 }, (_, k) => `y_{${from + k}}`), 6, '\\cdots').join(' + ');
  return [
    ...opening(r, t),
    sum('nb.rect_left', 'I_L', 'i=0}^{n-1', ys.slice(0, -1), names(0, r.n - 1), r.left),
    sum('nb.rect_right', 'I_R', 'i=1}^{n', ys.slice(1), names(1, r.n), r.right),
    {
      title: t('nb.rect_mean'),
      lines: () => [
        tex(S`I_M = \frac{I_L + I_R}{2} = \frac{${num(r.left)} + ${arg(r.right)}}{2} ${eq(r.mean, 8)}`),
        text(t('nb.rect_mean_note')),
      ],
    },
    ...closing(r, r.mean, 'I_M', t),
  ];
}

export function trapezoidNotebook(r: TrapezoidResult, t: Translate): Step[] {
  const area = (i: number) => {
    const [left, right] = [r.nodes[i - 1].y, r.nodes[i].y];
    return tex(
      chain(
        `A_{${i}} = h\\cdot\\frac{y_{${i - 1}}+y_{${i}}}{2}`,
        S`${num(r.h)}\cdot\frac{${num(left)} + ${arg(right)}}{2}`,
        eq(r.areas[i - 1]),
      ),
    );
  };
  const areaSteps: Step[] = [];
  for (let start = 1; start <= r.n; start += 6) {
    const end = Math.min(start + 5, r.n);
    areaSteps.push({
      title: t('nb.trap_areas', { from: start, to: end }),
      lines: () => Array.from({ length: end - start + 1 }, (_, k) => area(start + k)),
    });
  }
  const [first, last] = [r.nodes[0].y, r.nodes[r.n].y];
  return [
    ...opening(r, t),
    ...areaSteps,
    {
      title: t('nb.trap_sum'),
      lines: () => [tex(chain(S`I_T = \sum_{i=1}^{n} A_i`, sumOf(r.areas), eq(r.integral, 8)))],
    },
    {
      title: t('nb.trap_check'),
      lines: () => [
        tex(S`I_T = h\left[\frac{y_0+y_n}{2} + y_1 + y_2 + \cdots + y_{n-1}\right]`),
        ...(r.n > 1
          ? [tex(chain(S`\sum_{i=1}^{n-1} y_i`, sumOf(r.nodes.slice(1, -1).map((node) => node.y)), eq(r.inner)))]
          : []),
        tex(
          chain(
            'I_T',
            S`${num(r.h)}\cdot\left[\frac{${num(first)} + ${arg(last)}}{2} + ${arg(r.inner)}\right]`,
            S`= ${num(r.h)}\cdot ${arg(r.integral / r.h)}`,
            eq(r.integral, 8),
          ),
        ),
      ],
    },
    ...closing(r, r.integral, 'I_T', t),
  ];
}

export function simpsonNotebook(r: SimpsonResult, t: Translate): Step[] {
  const pick = (kind: 'odd' | 'even') => r.nodes.filter(({ i }) => simpsonKind(i, r.n) === kind);
  const group = (kind: 'odd' | 'even', symbol: string, total: number): Step => ({
    title: t(`nb.simp_${kind}`),
    lines: () => {
      const nodes = pick(kind);
      if (nodes.length === 0) return [tex(`${symbol} = 0`)];
      const names = shorten(nodes.map(({ i }) => `y_{${i}}`), 6, '\\cdots').join(' + ');
      return [tex(chain(`${symbol} = ${names}`, sumOf(nodes.map(({ y }) => y)), eq(total)))];
    },
  });
  return [
    ...opening(r, t),
    {
      title: t('nb.simp_ends'),
      lines: () => [
        text(t('nb.simp_weights', SIMPSON_WEIGHT)),
        tex(`S_0 = y_0 + y_{${r.n}} = ${num(r.nodes[0].y)} + ${arg(r.nodes[r.n].y)} ${eq(r.ends)}`),
      ],
    },
    group('odd', 'S_1', r.odd),
    group('even', 'S_2', r.even),
    {
      title: t('nb.simp_formula'),
      lines: () => [
        tex(S`I_S = \frac{h}{3}\left[S_0 + 4S_1 + 2S_2\right]`),
        tex(
          chain(
            'I_S',
            S`\frac{${num(r.h)}}{3}\cdot\left[${num(r.ends)} + 4\cdot ${arg(r.odd)} + 2\cdot ${arg(r.even)}\right]`,
            S`= \frac{${num(r.h)}}{3}\cdot\left[${sumOf([r.ends, 4 * r.odd, 2 * r.even])}\right]`,
            S`= ${num(r.h / 3)}\cdot ${arg((3 * r.integral) / r.h)}`,
            eq(r.integral, 8),
          ),
        ),
      ],
    },
    ...closing(r, r.integral, 'I_S', t),
  ];
}
