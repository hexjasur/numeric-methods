import type { BisectionResult } from '@/lib/bisection';
import type { ChordResult } from '@/lib/chord';
import type { IterationResult } from '@/lib/iteration';
import type { NewtonResult } from '@/lib/newton';
import { answer, tex, text, type Step, type Translate } from '@/lib/notebook/types';
import { arg, chain, eq, num } from '@/lib/tex';

const signOf = (value: number) => (value < 0 ? '< 0' : '> 0');

export function bisectionNotebook(r: BisectionResult, t: Translate): Step[] {
  const { formula } = r;
  const steps: Step[] = [
    {
      title: t('nb.given'),
      lines: () => [
        tex(`f(x) = ${formula.tex} = 0,\\quad [a,b] = [${num(r.a)},\\,${num(r.b)}],\\quad \\varepsilon = ${num(r.epsilon)}`),
      ],
    },
    {
      title: t('nb.bis_check'),
      lines: () => {
        const lines = [
          tex(chain(`f(a) = f(${num(r.a)})`, ...formula.at({ x: r.a }))),
          tex(chain(`f(b) = f(${num(r.b)})`, ...formula.at({ x: r.b }))),
        ];
        if (r.steps.length === 0) return [...lines, text(t('nb.bis_endpoint'))];
        return [
          ...lines,
          tex(`f(a)\\cdot f(b) = ${arg(r.fa)}\\cdot ${arg(r.fb)} ${eq(r.fa * r.fb)} < 0`),
          text(t('nb.bis_has_root')),
        ];
      },
    },
    ...r.steps.map(
      (s): Step => ({
        title: t('nb.iteration', { n: s.iteration }),
        lines: () => {
          const lines = [
            tex(`c_{${s.iteration}} = \\frac{a+b}{2} = \\frac{${num(s.a)} + ${arg(s.b)}}{2} ${eq(s.c)}`),
            tex(chain(`f(c_{${s.iteration}}) = f(${num(s.c)})`, ...formula.at({ x: s.c }))),
          ];
          if (s.keep === null) {
            return [
              ...lines,
              s.width <= r.epsilon
                ? tex(`b - a = ${num(s.b)} - ${arg(s.a)} ${eq(s.width)} \\le \\varepsilon = ${num(r.epsilon)}`)
                : tex(`f(c_{${s.iteration}}) = 0`),
              text(t('nb.stop')),
            ];
          }
          const product = s.fa * s.fc;
          return [
            ...lines,
            tex(`f(a)\\cdot f(c_{${s.iteration}}) = ${arg(s.fa)}\\cdot ${arg(s.fc)} ${signOf(product)}\\;\\Rightarrow\\; ${s.keep === 'left' ? 'b := c' : 'a := c'}`),
            tex(
              s.keep === 'left'
                ? `[a,b] = [${num(s.a)},\\,${num(s.c)}],\\quad b-a ${eq(s.c - s.a)}`
                : `[a,b] = [${num(s.c)},\\,${num(s.b)}],\\quad b-a ${eq(s.b - s.c)}`,
            ),
          ];
        },
      }),
    ),
    {
      title: t('nb.answer'),
      lines: () => [
        answer(`x \\approx ${num(r.root, 8)}`),
        tex(chain('f(x)', ...formula.at({ x: r.root }, 8))),
      ],
    },
  ];
  return steps;
}

export function newtonNotebook(r: NewtonResult, t: Translate): Step[] {
  const { formula, first, second } = r;
  const x0 = r.start === 'a' ? r.a : r.b;
  const given: Step = {
    title: t('nb.given'),
    lines: () => [
      tex(`f(x) = ${formula.tex} = 0,\\quad [a,b] = [${num(r.a)},\\,${num(r.b)}],\\quad \\varepsilon = ${num(r.epsilon)}`),
    ],
  };
  if (r.exactEndpoint) {
    return [
      given,
      {
        title: t('nb.answer'),
        lines: () => [
          tex(chain(`f(${num(r.root)})`, ...formula.at({ x: r.root }))),
          answer(`x = ${num(r.root)}`),
        ],
      },
    ];
  }
  return [
    given,
    {
      title: t('nb.nwt_derivatives'),
      lines: () => [
        first
          ? tex(`f'(x) = ${first.tex}`)
          : tex(`f'(x) \\approx \\frac{f(x+h)-f(x-h)}{2h},\\quad h = 10^{-6}`),
        second
          ? tex(`f''(x) = ${second.tex}`)
          : tex(`f''(x) \\approx \\frac{f(x+h)-2f(x)+f(x-h)}{h^2}`),
      ],
    },
    {
      title: t('nb.nwt_start'),
      lines: () => [
        text(t('nb.nwt_rule')),
        tex(chain(`f(a) = f(${num(r.a)})`, ...formula.at({ x: r.a }))),
        tex(chain(`f''(a) = f''(${num(r.a)})`, ...(second ? second.at({ x: r.a }) : [eq(r.secondAtA)]))),
        tex(
          `f(a)\\cdot f''(a) = ${arg(r.fa)}\\cdot ${arg(r.secondAtA)} ${eq(r.fa * r.secondAtA)} ${r.start === 'a' ? '> 0' : '\\le 0'}\\;\\Rightarrow\\; x_0 = ${r.start} = ${num(x0)}`,
        ),
      ],
    },
    ...r.steps.map(
      (s): Step => ({
        title: t('nb.iteration', { n: s.iteration }),
        lines: () => {
          const n = s.iteration - 1;
          return [
            tex(chain(`f(x_{${n}}) = f(${num(s.x)})`, ...formula.at({ x: s.x }))),
            tex(chain(`f'(x_{${n}}) = f'(${num(s.x)})`, ...(first ? first.at({ x: s.x }) : [eq(s.derivative)]))),
            tex(
              chain(
                `x_{${n + 1}}`,
                `x_{${n}} - \\frac{f(x_{${n}})}{f'(x_{${n}})}`,
                `= ${num(s.x)} - \\frac{${num(s.fx)}}{${num(s.derivative)}}`,
                `= ${num(s.x)} - ${arg(s.fx / s.derivative)}`,
                eq(s.nextX, 8),
              ),
            ),
            tex(
              `|x_{${n + 1}} - x_{${n}}| = |${num(s.nextX)} - ${arg(s.x)}| ${eq(s.delta, 8)} ${s.done ? '<' : '\\ge'} \\varepsilon`,
            ),
            text(t(s.done ? 'nb.stop' : 'nb.continue')),
          ];
        },
      }),
    ),
    {
      title: t('nb.answer'),
      lines: () => [
        answer(`x \\approx x_{${r.steps.length}} = ${num(r.root, 8)}`),
        tex(chain('f(x)', ...formula.at({ x: r.root }, 8))),
      ],
    },
  ];
}

export function chordNotebook(r: ChordResult, t: Translate): Step[] {
  const { formula } = r;
  const f = (name: string, x: number, digits?: number) =>
    tex(chain(`f(${name}) = f(${num(x)})`, ...formula.at({ x }, digits)));
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(`f(x) = ${formula.tex} = 0,\\quad [a,b] = [${num(r.a)},\\,${num(r.b)}],\\quad \\varepsilon = ${num(r.epsilon)}`),
      ],
    },
    {
      title: t('nb.bis_check'),
      lines: () => [
        f('a', r.a),
        f('b', r.b),
        ...(r.steps.length === 0
          ? [text(t('nb.bis_endpoint'))]
          : [
              tex(`f(a)\\cdot f(b) = ${arg(r.fa)}\\cdot ${arg(r.fb)} ${eq(r.fa * r.fb)} < 0`),
              text(t('nb.bis_has_root')),
            ]),
      ],
    },
    ...(r.steps.length === 0
      ? []
      : [
          {
            title: t('nb.formula'),
            lines: () => [
              text(t('nb.chord_formula')),
              tex('x_n = b - \\frac{b-a}{f(b)-f(a)}\\cdot f(b)'),
              text(t('nb.chord_keep')),
            ],
          },
        ]),
    ...r.steps.map((s, index): Step => {
      const name = `x_{${s.iteration}}`;
      const previous = index === 0 ? r.b : r.steps[index - 1].c;
      return {
        title: t('nb.iteration', { n: s.iteration }),
        lines: () => [
          ...(index === 0 ? [] : [tex(`f(a) = f(${num(s.a)}) ${eq(s.fa)},\\qquad f(b) = f(${num(s.b)}) ${eq(s.fb)}`)]),
          tex(
            chain(
              name,
              `${num(s.b)} - \\frac{${num(s.b)} - ${arg(s.a)}}{${num(s.fb)} - ${arg(s.fa)}}\\cdot ${arg(s.fb)}`,
              eq(s.c, 8),
            ),
          ),
          f(name, s.c),
          tex(
            `|${name} - ${index === 0 ? 'b' : `x_{${index}}`}| = |${num(s.c, 8)} - ${arg(previous, 8)}| ${eq(s.delta, 8)} ${s.delta < r.epsilon ? '<' : '\\ge'} \\varepsilon`,
          ),
          ...(s.keep === null
            ? [text(t('nb.stop'))]
            : [
                tex(
                  `f(a)\\cdot f(${name}) = ${arg(s.fa)}\\cdot ${arg(s.fc)} ${signOf(s.fa * s.fc)}\\;\\Rightarrow\\; ${
                    s.keep === 'left'
                      ? `b := ${name},\\quad [a,b] = [${num(s.a)},\\,${num(s.c)}]`
                      : `a := ${name},\\quad [a,b] = [${num(s.c)},\\,${num(s.b)}]`
                  }`,
                ),
              ]),
        ],
      };
    }),
    {
      title: t('nb.answer'),
      lines: () => [answer(`x \\approx ${num(r.root, 8)}`), f('x', r.root, 8)],
    },
  ];
}

export function iterationNotebook(r: IterationResult, t: Translate): Step[] {
  const { formula, derivative, M } = r;
  const slope = (name: string, x: number, value: number) =>
    tex(chain(`f'(${name}) = f'(${num(x)})`, ...(derivative ? derivative.at({ x }) : [eq(value)])));
  const phi = (name: string, value: number, slopeAt: number) =>
    tex(
      `|\\varphi'(${name})| = \\left|1 - \\frac{${num(slopeAt)}}{${num(M)}}\\right| ${eq(value)} ${value < 1 ? '< 1' : '\\ge 1'}`,
    );
  const converges = r.phiA < 1 && r.phiB < 1;
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(`f(x) = ${formula.tex} = 0,\\quad [a,b] = [${num(r.a)},\\,${num(r.b)}],\\quad \\varepsilon = ${num(r.epsilon)}`),
      ],
    },
    {
      title: t('nb.it_slopes'),
      lines: () => [
        tex(derivative ? `f'(x) = ${derivative.tex}` : `f'(x) \\approx \\frac{f(x+h)-f(x-h)}{2h}`),
        slope('a', r.a, r.slopeA),
        slope('b', r.b, r.slopeB),
      ],
    },
    {
      title: t('nb.it_m'),
      lines: () => [
        text(t('nb.it_m_rule')),
        tex(
          `|M| = \\lceil \\max(${num(Math.abs(r.slopeA))};\\ ${num(Math.abs(r.slopeB))}) \\rceil + 1 = ${Math.abs(M)}\\;\\Rightarrow\\; M = ${M}`,
        ),
        tex(`\\varphi(x) = x - \\frac{f(x)}{M} = x - \\frac{${formula.tex}}{${M}}`),
      ],
    },
    {
      title: t('nb.it_condition'),
      lines: () => [
        tex(`\\varphi'(x) = 1 - \\frac{f'(x)}{M}`),
        phi('a', r.phiA, r.slopeA),
        phi('b', r.phiB, r.slopeB),
        text(t(converges ? 'nb.it_ok' : 'nb.it_bad')),
      ],
    },
    ...r.steps.map(
      (s): Step => ({
        title: t(s.iteration === 0 ? 'nb.it_start' : 'nb.iteration', { n: s.iteration }),
        lines: () => {
          const name = `x_{${s.iteration}}`;
          return [
            ...(s.iteration === 0 ? [tex(`x_0 = b = ${num(s.x)}`)] : []),
            tex(chain(`f(${name}) = f(${num(s.x)})`, ...formula.at({ x: s.x }, 8))),
            ...(s.next === null
              ? [tex(`|f(${name})| ${eq(Math.abs(s.fx), 8)} \\le \\varepsilon = ${num(r.epsilon)}`), text(t('nb.stop'))]
              : [
                  tex(`|f(${name})| > \\varepsilon`),
                  tex(
                    chain(
                      `x_{${s.iteration + 1}}`,
                      `${name} - \\frac{f(${name})}{M}`,
                      `= ${num(s.x, 8)} - \\frac{${num(s.fx, 8)}}{${M}}`,
                      eq(s.next, 8),
                    ),
                  ),
                ]),
          ];
        },
      }),
    ),
    {
      title: t('nb.answer'),
      lines: () => [
        answer(`x \\approx ${num(r.root, 8)}`),
        tex(chain('f(x)', ...formula.at({ x: r.root }, 8))),
      ],
    },
  ];
}
