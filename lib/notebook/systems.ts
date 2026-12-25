import type { LinearIterationResult } from '@/lib/linear-iteration';
import type { Equation, NonlinearResult } from '@/lib/nonlinear-iteration';
import { cases, linearRow } from '@/lib/notebook/linear';
import { answer, tex, text, type Step, type Translate } from '@/lib/notebook/types';
import { arg, chain, eq, joinSigned, num, vectorTex } from '@/lib/tex';

const S = String.raw;

/** a·x with numbers; a factor of 1 is not written. */
function times(factor: number, value: number): string {
  if (Math.abs(factor) !== 1) return `${num(factor)}\\cdot ${arg(value)}`;
  return `${factor < 0 ? '-' : ''}${arg(value)}`;
}

export function linearIterationNotebook(r: LinearIterationResult, t: Translate): Step[] {
  const { matrix, rhs, kind } = r;
  const names = rhs.map((_, i) => `x_{${i + 1}}`);
  const at = (i: number, k: number | string) => `x_{${i + 1}}^{(${k})}`;
  /** Seidel already has the new values of the unknowns above row i. */
  const fresh = (i: number, j: number) => kind === 'seidel' && j < i;
  const row = (i: number, term: (value: number, j: number) => string) => {
    const known = matrix[i].map((value, j) => (j === i || value === 0 ? '' : term(-value, j)));
    return S`\frac{${joinSigned([rhs[i] === 0 && known.some(Boolean) ? '' : num(rhs[i]), ...known])}}{${num(matrix[i][i])}}`;
  };
  const coefficient = (value: number) => (value === 1 ? '' : value === -1 ? '-' : num(value));

  return [
    {
      title: t('nb.given'),
      lines: () => [tex(cases(matrix.map((values, i) => linearRow(values, names, rhs[i])))), tex(S`\varepsilon = ${num(r.epsilon)}`)],
    },
    {
      title: t('nb.it_condition'),
      lines: () => [
        ...matrix.map((values, i) => {
          const others = values.filter((_, j) => j !== i);
          const sum = others.reduce((total, value) => total + Math.abs(value), 0);
          return tex(
            `|a_{${i + 1}${i + 1}}| = ${num(Math.abs(values[i]))} ${Math.abs(values[i]) > sum ? '>' : '\\le'} ${others.map((value) => num(Math.abs(value))).join(' + ')}${others.length > 1 ? ` = ${num(sum)}` : ''}`,
          );
        }),
        text(t(r.diagonallyDominant ? 'nb.li_dominant' : 'nb.li_not_dominant')),
      ],
    },
    {
      title: t('nb.li_formula'),
      lines: () => [
        text(t(`nb.li_${kind}`)),
        ...names.map((_, i) =>
          tex(`${at(i, 'k+1')} = ${row(i, (value, j) => `${coefficient(value)}${at(j, fresh(i, j) ? 'k+1' : 'k')}`)}`),
        ),
      ],
    },
    {
      title: t('nb.li_start'),
      lines: () =>
        r.start.map((value, i) =>
          tex(`${at(i, 0)} = \\frac{b_{${i + 1}}}{a_{${i + 1}${i + 1}}} = \\frac{${num(rhs[i])}}{${num(matrix[i][i])}} ${eq(value)}`),
        ),
    },
    ...r.steps.map((s, index): Step => {
      const previous = index === 0 ? r.start : r.steps[index - 1].x;
      return {
        title: t('nb.iteration', { n: s.iteration }),
        lines: () => [
          ...s.x.map((value, i) =>
            tex(
              chain(
                at(i, s.iteration),
                row(i, (a, j) => times(a, fresh(i, j) ? s.x[j] : previous[j])),
                eq(value),
              ),
            ),
          ),
          tex(
            S`\max_i\left|x_i^{(${s.iteration})}-x_i^{(${s.iteration - 1})}\right| = \max(${s.deltas.map((delta) => num(delta)).join(';\\ ')}) ${eq(s.max)} ${s.max < r.epsilon ? '<' : '\\ge'} \varepsilon`,
          ),
          text(t(s.max < r.epsilon ? 'nb.stop' : 'nb.continue')),
        ],
      };
    }),
    {
      title: t('nb.answer'),
      lines: () => [
        answer(`x \\approx ${vectorTex(r.solution)}`),
        text(t('nb.li_check')),
        ...matrix.map((values, i) => {
          const left = values.reduce((sum, value, j) => sum + value * r.solution[j], 0);
          const terms = values.map((value, j) => (value === 0 ? '' : times(value, r.solution[j])));
          return tex(`${joinSigned(terms)} ${eq(left)} \\approx ${num(rhs[i])}`);
        }),
      ],
    },
  ];
}

export function nonlinearNotebook(r: NonlinearResult, t: Translate): Step[] {
  const { first: F, second: G } = r;
  const point = { x: r.x0, y: r.y0 };
  const partial = (name: string, variable: 'x' | 'y', equation: Equation) => {
    const formula = variable === 'x' ? equation.dx : equation.dy;
    const value = variable === 'x' ? equation.dxAt : equation.dyAt;
    const left = S`\frac{\partial ${name}}{\partial ${variable}}`;
    if (!formula) return tex(`${left} ${eq(value)}`);
    const worked = formula.at(point);
    // A constant derivative has nothing to put in
    return tex(worked[0] === formula.tex ? `${left} = ${formula.tex}` : chain(`${left} = ${formula.tex}`, ...worked));
  };
  const condition = (name: 'F' | 'G', equation: Equation) => {
    const [own, cross] = name === 'F' ? [equation.dxAt, equation.dyAt] : [equation.dyAt, equation.dxAt];
    const M = name === 'F' ? 'M_1' : 'M_2';
    return tex(
      S`${M} = ${equation.M}:\quad \left|1 - \frac{${num(own)}}{${equation.M}}\right| + \left|\frac{${num(cross)}}{${equation.M}}\right| ${eq(equation.contraction)} ${equation.contraction < 1 ? '< 1' : '\\ge 1'}`,
    );
  };
  return [
    {
      title: t('nb.given'),
      lines: () => [
        tex(cases([`F(x,y) = ${F.formula.tex} = 0`, `G(x,y) = ${G.formula.tex} = 0`])),
        tex(`x_0 = ${num(r.x0)},\\quad y_0 = ${num(r.y0)},\\quad \\varepsilon = ${num(r.epsilon)}`),
      ],
    },
    {
      title: t('nb.nl_partials'),
      lines: () => [
        text(t('nb.nl_partials_note')),
        partial('F', 'x', F),
        partial('F', 'y', F),
        partial('G', 'x', G),
        partial('G', 'y', G),
      ],
    },
    {
      title: t('nb.nl_m'),
      lines: () => [
        text(t('nb.nl_m_rule')),
        condition('F', F),
        condition('G', G),
        text(t(F.contraction < 1 && G.contraction < 1 ? 'nb.it_ok' : 'nb.it_bad')),
      ],
    },
    {
      title: t('nb.formula'),
      lines: () => [
        tex(S`x_{k+1} = x_k - \frac{F(x_k,y_k)}{${F.M}},\qquad y_{k+1} = y_k - \frac{G(x_k,y_k)}{${G.M}}`),
      ],
    },
    ...r.steps.map((s): Step => {
      const k = s.iteration - 1;
      const at = { x: s.x, y: s.y };
      const update = (name: string, from: number, value: number, M: number, next: number) =>
        tex(chain(`${name}_{${k + 1}}`, S`${num(from)} - \frac{${num(value)}}{${M}}`, eq(next, 8)));
      return {
        title: t('nb.iteration', { n: s.iteration }),
        lines: () => [
          tex(chain(`F(x_{${k}},y_{${k}})`, ...F.formula.at(at))),
          update('x', s.x, s.f, F.M, s.nextX),
          tex(chain(`G(x_{${k}},y_{${k}})`, ...G.formula.at(at))),
          update('y', s.y, s.g, G.M, s.nextY),
          tex(
            `|x_{${k + 1}}-x_{${k}}| ${eq(s.deltaX)},\\qquad |y_{${k + 1}}-y_{${k}}| ${eq(s.deltaY)}`,
          ),
          text(t(s.done ? 'nb.stop' : 'nb.continue')),
        ],
      };
    }),
    {
      title: t('nb.answer'),
      lines: () => [
        answer(`x \\approx ${num(r.x, 8)},\\quad y \\approx ${num(r.y, 8)}`),
        tex(chain('F(x,y)', ...F.formula.at({ x: r.x, y: r.y }))),
        tex(chain('G(x,y)', ...G.formula.at({ x: r.x, y: r.y }))),
      ],
    },
  ];
}
