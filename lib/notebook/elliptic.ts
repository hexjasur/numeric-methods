import type { EllipticInput, EllipticResult } from '@/lib/elliptic-equation';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import { arg, chain, eq, formulaOf, num, shorten, sumOf } from '@/lib/tex';

const S = String.raw;

export function ellipticNotebook(input: EllipticInput, r: EllipticResult, t: Translate): Step[] {
  const { n, m, xs, ys, hx, hy, weights, steps, scheme, noSource } = r;
  const { wx, wy, w0 } = weights;
  const [f, left, right, bottom, top] = [input.f, input.left, input.right, input.bottom, input.top].map(formulaOf);
  const square = Math.abs(hx - hy) < 1e-12 * hx;
  const inner = Array.from({ length: m - 1 }, (_, q) => q + 1).flatMap((j) =>
    Array.from({ length: n - 1 }, (_, p) => ({ i: p + 1, j })),
  );
  const last = steps[steps.length - 1];
  // Two-digit indices need a comma to be read
  const at = (i: number | string, j: number | string) => `u_{${i}${n > 9 || m > 9 || typeof i === 'string' ? ',' : ''}${j}}`;
  const load = (i: number, j: number) => w0 * r.f[j][i];

  const pass = (k: number): Line[] => {
    const before = r.gridAt(k - 1);
    const after = r.gridAt(k);
    return inner.map(({ i, j }) => {
      const now = scheme === 'seidel' ? after : before;
      // Left and lower neighbours are already new in Seidel's method
      const horizontal = [now[j][i - 1], before[j][i + 1]];
      const vertical = [now[j - 1][i], before[j + 1][i]];
      const source = noSource ? '' : ` - ${arg(load(i, j))}`;
      const sums = [horizontal, vertical].map(([p, q]) => p + q);
      return tex(
        square
          ? chain(
              `${at(i, j)}^{(${k})}`,
              S`\frac{1}{4}\left(${sumOf([...horizontal, ...vertical])}\right)${source}`,
              ...(noSource ? [] : [`= ${num((sums[0] + sums[1]) / 4)}${source}`]),
              eq(after[j][i]),
            )
          : chain(
              `${at(i, j)}^{(${k})}`,
              S`${num(wx)}\left(${sumOf(horizontal)}\right) + ${num(wy)}\left(${sumOf(vertical)}\right)${source}`,
              `= ${num(wx * sums[0])} + ${arg(wy * sums[1])}${source}`,
              eq(after[j][i]),
            ),
      );
    });
  };
  const side = (name: string, formula: typeof f, points: number[], variable: 'x' | 'y'): Line =>
    tex(
      `${name} = ${formula.tex}:\\quad ${shorten(
        points.map((value) => num(formula.value(variable === 'x' ? { x: value, y: 0 } : { y: value, x: 0 }))),
        9,
        '\\dots',
      ).join(',\\;')}`,
    );
  const upper = (k: string, own: string) => (scheme === 'seidel' ? own : k);

  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(S`\frac{\partial^2u}{\partial x^2} + \frac{\partial^2u}{\partial y^2} = ${f.tex}`),
        tex(`u(${num(r.a)},y) = ${left.tex},\\quad u(${num(r.b)},y) = ${right.tex}`),
        tex(`u(x,${num(r.c)}) = ${bottom.tex},\\quad u(x,${num(r.d)}) = ${top.tex}`),
      ],
    },
    {
      title: t('nb.el_grid'),
      lines: () => [
        tex(
          S`h = \frac{b-a}{n} = \frac{${num(r.b)} - ${arg(r.a)}}{${n}} ${eq(hx)},\qquad l = \frac{d-c}{m} = \frac{${num(r.d)} - ${arg(r.c)}}{${m}} ${eq(hy)}`,
        ),
        tex(S`x_i = ${num(r.a)} + i\,h,\qquad y_j = ${num(r.c)} + j\,l,\qquad u_{i,j} \approx u(x_i,y_j)`),
        text(t('nb.el_unknowns', { count: inner.length })),
      ],
    },
    {
      title: t('nb.el_scheme'),
      lines: () => [
        text(t('nb.el_scheme_note')),
        tex(S`\frac{u_{i-1,j}-2u_{i,j}+u_{i+1,j}}{h^2} + \frac{u_{i,j-1}-2u_{i,j}+u_{i,j+1}}{l^2} = f_{i,j}`),
        tex(
          square
            ? S`u_{i,j} = \frac{1}{4}\left(u_{i-1,j}+u_{i+1,j}+u_{i,j-1}+u_{i,j+1}\right)${noSource ? '' : S` - \frac{h^2}{4}f_{i,j}`}`
            : S`u_{i,j} = ${num(wx)}\left(u_{i-1,j}+u_{i+1,j}\right) + ${num(wy)}\left(u_{i,j-1}+u_{i,j+1}\right)${noSource ? '' : ` - ${num(w0)}f_{i,j}`}`,
        ),
      ],
    },
    {
      title: t('nb.el_boundary'),
      lines: () => [
        side(`u(${num(r.a)},y_j)`, left, ys, 'y'),
        side(`u(${num(r.b)},y_j)`, right, ys, 'y'),
        side(`u(x_i,${num(r.c)})`, bottom, xs, 'x'),
        side(`u(x_i,${num(r.d)})`, top, xs, 'x'),
      ],
    },
    ...(noSource
      ? []
      : [
          {
            title: t('nb.el_source'),
            lines: () =>
              inner.map(({ i, j }) =>
                tex(
                  S`${chain(`f_{${i},${j}} = f(${num(xs[i])},\\,${num(ys[j])})`, eq(r.f[j][i]))},\qquad ${num(w0)}\cdot ${arg(r.f[j][i])} ${eq(load(i, j))}`,
                ),
              ),
          },
        ]),
    {
      title: t('nb.el_iteration'),
      lines: () => [
        text(t(`nb.el_${scheme}`)),
        tex(
          square
            ? S`u_{i,j}^{(k)} = \frac{1}{4}\left(u_{i-1,j}^{(${upper('k-1', 'k')})}+u_{i+1,j}^{(k-1)}+u_{i,j-1}^{(${upper('k-1', 'k')})}+u_{i,j+1}^{(k-1)}\right)${noSource ? '' : S` - \frac{h^2}{4}f_{i,j}`}`
            : S`u_{i,j}^{(k)} = ${num(wx)}\left(u_{i-1,j}^{(${upper('k-1', 'k')})}+u_{i+1,j}^{(k-1)}\right) + ${num(wy)}\left(u_{i,j-1}^{(${upper('k-1', 'k')})}+u_{i,j+1}^{(k-1)}\right)${noSource ? '' : ` - ${num(w0)}f_{i,j}`}`,
        ),
        text(t('nb.el_start')),
        tex(S`u_{i,j}^{(0)} = 0`),
      ],
    },
    ...steps.map(
      ({ k, delta, done }): Step => ({
        title: t('nb.iteration', { n: k }),
        lines: () => [
          ...pass(k),
          tex(
            S`\max|u_{i,j}^{(${k})} - u_{i,j}^{(${k - 1})}| \approx ${num(delta)} ${done ? '<' : '\\ge'} \varepsilon = ${num(r.epsilon)}`,
          ),
          text(t(done ? 'nb.stop' : 'nb.continue')),
        ],
      }),
    ),
    {
      title: t('nb.answer'),
      lines: () => [
        ...shorten(
          Array.from({ length: m - 1 }, (_, q) => m - 1 - q).map((j) =>
            answer(
              shorten(
                Array.from({ length: n - 1 }, (_, p) => p + 1).map(
                  (i) => `u(${num(xs[i])};\\,${num(ys[j])}) \\approx ${num(r.u[j][i])}`,
                ),
                4,
                '\\dots',
              ).join(',\\;'),
            ),
          ),
          6,
          tex('\\dots'),
        ),
      ],
    },
    {
      title: t('nb.check'),
      lines: () => [
        ...(r.exact
          ? [
              tex(`u^{*}(x,y) = ${formulaOf(input.exact).tex}`),
              tex(S`\max|u_{i,j}^{(${last.k})} - u^{*}(x_i,y_j)| \approx ${num(r.error ?? 0)}`),
            ]
          : []),
        text(t('nb.el_residual')),
        tex(S`\max\left|\frac{u_{i-1,j}-2u_{i,j}+u_{i+1,j}}{h^2} + \frac{u_{i,j-1}-2u_{i,j}+u_{i,j+1}}{l^2} - f_{i,j}\right| \approx ${num(r.residual < 1e-11 ? 0 : r.residual)}`),
      ],
    },
  ];
}
