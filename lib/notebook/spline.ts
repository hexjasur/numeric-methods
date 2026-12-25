import { pointTable } from '@/lib/notebook/interpolation';
import { sweepSteps } from '@/lib/notebook/linear';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import type { CubicSpline, QuadraticPiece, Spline, SplinePiece } from '@/lib/spline';
import { arg, chain, eq, joinSigned, num, polynomialTex } from '@/lib/tex';

const S = String.raw;

const interval = ({ from, to }: SplinePiece) => `[${num(from.x)};\\,${num(to.x)}]`;
const given = (r: Spline<SplinePiece>, extra = ''): Line[] => [
  pointTable(r.points),
  tex(`x^{*} = ${num(r.target)}${extra}`),
];
const lengths = (r: Spline<SplinePiece>): Line[] =>
  r.pieces.map(({ i, from, to, h }) =>
    tex(`h_{${i}} = x_{${i + 1}} - x_{${i}} = ${num(to.x)} - ${arg(from.x)} ${eq(h)}`),
  );

/** The finished spline and its value at x*; both splines end the same way. */
function ending(r: Spline<SplinePiece>, t: Translate): Step[] {
  const { active, target, value } = r;
  const inside = target >= r.points[0].x && target <= r.points[r.points.length - 1].x;
  const powers = active.polynomial
    .map((c, k) => ({ c, k }))
    .filter(({ c }) => c !== 0)
    .reverse();
  return [
    {
      title: t('nb.sp_function'),
      lines: () => [
        tex(
          S`S(x) = \begin{cases}${r.pieces
            .map((piece) => `${polynomialTex(piece.polynomial)}, & x\\in ${interval(piece)}`)
            .join(S` \\ `)}\end{cases}`,
        ),
      ],
    },
    {
      title: t('nb.at_point', { x: num(target) }),
      lines: () => [
        inside ? tex(`x^{*} = ${num(target)} \\in ${interval(active)}\\;\\Rightarrow\\; S_{${active.i}}(x)`) : text(t('nb.sp_outside')),
        tex(
          chain(
            `S_{${active.i}}(${num(target)})`,
            joinSigned(
              powers.map(({ c, k }) => (k === 0 ? num(c) : `${num(c)}\\cdot ${arg(target)}${k > 1 ? `^{${k}}` : ''}`)),
            ),
            eq(value, 8),
          ),
        ),
        answer(`S(${num(target)}) \\approx ${num(value, 8)}`),
      ],
    },
  ];
}

export function quadraticSplineNotebook(r: Spline<QuadraticPiece>, t: Translate): Step[] {
  return [
    { title: t('nb.given'), lines: () => given(r, `,\\quad f'(x_0) = ${num(r.pieces[0].slope)}`) },
    { title: t('nb.sp_lengths'), lines: () => lengths(r) },
    {
      title: t('nb.formula'),
      lines: () => [
        text(t('nb.sq_idea')),
        tex(S`S_i(x) = a_0 + a_1x + a_2x^2`),
        tex(S`\begin{cases}S_i(x_i) = y_i \\ S_i(x_{i+1}) = y_{i+1} \\ S_i'(x_i) = m_i\end{cases}\;\Rightarrow\; a_2 = \frac{y_{i+1}-y_i-m_ih_i}{h_i^2},\quad a_1 = m_i - 2a_2x_i,\quad a_0 = y_i - a_1x_i - a_2x_i^2`),
      ],
    },
    ...r.pieces.map((piece): Step => {
      const { i, from, to, h, slope, nextSlope, polynomial } = piece;
      const [a0 = 0, a1 = 0, a2 = 0] = polynomial;
      return {
        title: t('nb.sp_piece', { n: i + 1, from: num(from.x), to: num(to.x) }),
        lines: () => [
          tex(`m_{${i}} = ${num(slope)}`),
          tex(chain('a_2', S`\frac{${num(to.y)} - ${arg(from.y)} - ${arg(slope)}\cdot ${num(h)}}{${num(h)}^2}`, eq(a2))),
          tex(chain('a_1', S`${num(slope)} - 2\cdot ${arg(a2)}\cdot ${arg(from.x)}`, eq(a1))),
          tex(chain('a_0', S`${num(from.y)} - ${arg(a1)}\cdot ${arg(from.x)} - ${arg(a2)}\cdot ${arg(from.x)}^2`, eq(a0))),
          tex(`S_{${i}}(x) = ${polynomialTex(polynomial)}`),
          ...(i < r.pieces.length - 1
            ? [tex(chain(`m_{${i + 1}} = S_{${i}}'(x_{${i + 1}})`, S`${num(a1)} + 2\cdot ${arg(a2)}\cdot ${arg(to.x)}`, eq(nextSlope)))]
            : []),
        ],
      };
    }),
    ...ending(r, t),
  ];
}

export function cubicSplineNotebook(r: CubicSpline, t: Translate): Step[] {
  const { points, pieces, moments, rows } = r;
  const last = moments.length - 1;
  return [
    { title: t('nb.given'), lines: () => given(r) },
    { title: t('nb.sp_lengths'), lines: () => lengths(r) },
    {
      title: t('nb.sc_system'),
      lines: () => [
        text(t('nb.sc_idea')),
        tex(
          S`h_{i-1}M_{i-1} + 2(h_{i-1}+h_i)M_i + h_iM_{i+1} = 6\left[\frac{y_{i+1}-y_i}{h_i} - \frac{y_i-y_{i-1}}{h_{i-1}}\right]`,
        ),
        tex(`M_0 = 0,\\qquad M_{${last}} = 0`),
      ],
    },
    ...rows.map((row, k): Step => {
      const i = k + 1;
      const [before, after] = [pieces[k], pieces[k + 1]];
      const { y } = points[i];
      return {
        title: t('nb.sc_row', { i }),
        lines: () => [
          tex(
            chain(
              `d_{${i}}`,
              S`6\left[\frac{${num(points[i + 1].y)} - ${arg(y)}}{${num(after.h)}} - \frac{${num(y)} - ${arg(points[k].y)}}{${num(before.h)}}\right]`,
              eq(row.d),
            ),
          ),
          tex(
            `${joinSigned([
              i > 1 ? `${num(before.h)}M_{${k}}` : '',
              `${num(row.b)}M_{${i}}`,
              i + 1 < last ? `${num(after.h)}M_{${i + 1}}` : '',
            ])} = ${num(row.d)}`,
          ),
        ],
      };
    }),
    ...sweepSteps(rows, rows.map((_, k) => `M_{${k + 1}}`), 1, t),
    {
      title: t('nb.sc_pieces'),
      lines: () => [
        tex(
          S`S_i(x) = \frac{M_i(x_{i+1}-x)^3 + M_{i+1}(x-x_i)^3}{6h_i} + \left(\frac{y_i}{h_i}-\frac{M_ih_i}{6}\right)(x_{i+1}-x) + \left(\frac{y_{i+1}}{h_i}-\frac{M_{i+1}h_i}{6}\right)(x-x_i)`,
        ),
      ],
    },
    ...pieces.map((piece): Step => {
      const { i, from, to, h } = piece;
      const [m, next] = [moments[i], moments[i + 1]];
      const right = `(${to.x === 0 ? '' : num(to.x)}-x)`;
      const left = from.x === 0 ? 'x' : `(x${from.x < 0 ? '+' : '-'}${num(Math.abs(from.x))})`;
      const term = (factor: number, variable: string) => (Math.abs(factor) < 1e-12 ? '' : `${num(factor)}\\,${variable}`);
      return {
        title: t('nb.sp_piece', { n: i + 1, from: num(from.x), to: num(to.x) }),
        lines: () => [
          tex(
            `S_{${i}}(x) = ${joinSigned([
              term(m / (6 * h), `${right}^3`),
              term(next / (6 * h), `${left}^3`),
              term(from.y / h - (m * h) / 6, right),
              term(to.y / h - (next * h) / 6, left),
            ])}`,
          ),
          tex(`S_{${i}}(x) = ${polynomialTex(piece.polynomial)}`),
        ],
      };
    }),
    ...ending(r, t),
  ];
}
