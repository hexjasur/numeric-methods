import type { DanilevskyResult, EigenPair, KrylovResult } from '@/lib/eigen';
import { apply } from '@/lib/matrix';
import { gaussSteps } from '@/lib/notebook/linear';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import { arg, chain, eq, joinSigned, matrixTex, num, polynomialTex, vectorTex } from '@/lib/tex';

const S = String.raw;

const characteristicTex = (r: { polynomial: number[] }) => polynomialTex(r.polynomial, num, '\\lambda');

/** The equation P(λ) = 0 and its real roots; both methods continue from here. */
function roots(r: DanilevskyResult | KrylovResult, t: Translate): Step[] {
  return [
    {
      title: t('nb.eig_equation'),
      lines: () => [
        tex(S`P(\lambda) = ${joinSigned([
          `\\lambda^{${r.p.length}}`,
          ...r.p.map((_, i) => `-p_{${i + 1}}${i === r.p.length - 1 ? '' : `\\lambda${r.p.length - 1 - i > 1 ? `^{${r.p.length - 1 - i}}` : ''}`}`),
        ])}`),
        tex(`${characteristicTex(r)} = 0`),
      ],
    },
    {
      title: t('nb.eig_values'),
      lines: () => [
        ...(r.pairs.length > 0
          ? [answer(r.pairs.map(({ value }, i) => `\\lambda_{${i + 1}} ${eq(value)}`).join(',\\quad '))]
          : [text(t('nb.eig_no_real'))]),
        ...(r.complexCount > 0 && r.pairs.length > 0 ? [text(t('nb.eig_complex', { count: r.complexCount }))] : []),
      ],
    },
  ];
}

function check(matrix: number[][], { value, vector }: EigenPair, i: number): Line[] {
  return [
    tex(
      S`A X^{(${i})} = ${vectorTex(apply(matrix, vector), 4)},\qquad \lambda_{${i}} X^{(${i})} = ${vectorTex(vector.map((x) => value * x), 4)}`,
    ),
  ];
}

export function danilevskyNotebook(r: DanilevskyResult, t: Translate): Step[] {
  const n = r.matrix.length;
  const name = (index: number) => (index === 0 ? 'A' : `A_{${index}}`);
  // An exchange of rows is a transformation too, so the plain product of M would be wrong
  const exchanged = r.steps.some((step) => step.swappedWith !== null);
  const product = exchanged ? 'S' : r.steps.map(({ k }) => `M_{${k}}`).join('');
  return [
    { title: t('nb.given'), lines: () => [tex(`A = ${matrixTex(r.matrix)}`)] },
    {
      title: t('nb.formula'),
      lines: () => [
        text(t('nb.dan_idea')),
        tex(
          S`P = S^{-1}AS = \begin{pmatrix}p_1 & p_2 & \cdots & p_n \\ 1 & 0 & \cdots & 0 \\ \vdots & \ddots & & \vdots \\ 0 & \cdots & 1 & 0\end{pmatrix}`,
        ),
      ],
    },
    ...r.steps.map((s, index): Step => {
      const { k } = s;
      const source = s.before[k];
      const isLast = index === r.steps.length - 1;
      return {
        title: t('nb.dan_step', { n: index + 1, row: k + 1 }),
        lines: () => [
          ...(s.swappedWith === null
            ? []
            : [text(t('nb.dan_swap', { a: s.swappedWith + 1, b: k })), tex(`${name(index)} := ${matrixTex(s.before)}`)]),
          tex(
            S`m_{${k}${k}} = \frac{1}{a_{${k + 1}${k}}} = \frac{1}{${num(source[k - 1])}},\qquad m_{${k}j} = -\frac{a_{${k + 1}j}}{a_{${k + 1}${k}}} = -\frac{a_{${k + 1}j}}{${num(source[k - 1])}}`,
          ),
          tex(`M_{${k}} = ${matrixTex(s.M)}`),
          tex(S`M_{${k}}^{-1} = ${matrixTex(s.inverse)}`),
          tex(S`${isLast ? 'P' : name(index + 1)} = M_{${k}}^{-1}\,${name(index)}\,M_{${k}} = ${matrixTex(s.after)}`),
        ],
      };
    }),
    ...roots(r, t),
    ...r.pairs.map((pair, index): Step => {
      const i = index + 1;
      const powers = Array.from({ length: n }, (_, k) => (k === n - 1 ? '1' : k === n - 2 ? '\\lambda' : `\\lambda^{${n - 1 - k}}`));
      return {
        title: t('nb.eig_vector', { value: num(pair.value) }),
        lines: () => [
          ...(exchanged && index === 0 ? [tex(`S = ${matrixTex(r.transform)}`)] : []),
          tex(S`y^{(${i})} = \begin{pmatrix}${powers.join(S` \\ `)}\end{pmatrix} = ${vectorTex(pair.y)}`),
          answer(S`X^{(${i})} = ${product}\,y^{(${i})} = ${vectorTex(pair.vector)}`),
          ...check(r.matrix, pair, i),
        ],
      };
    }),
  ];
}

export function krylovNotebook(r: KrylovResult, t: Translate): Step[] {
  const { matrix, vectors, order, system } = r;
  const c = (k: number | string) => `c^{(${k})}`;
  return [
    { title: t('nb.given'), lines: () => [tex(`A = ${matrixTex(matrix)},\\qquad ${c(0)} = ${vectorTex(vectors[0])}`)] },
    {
      title: t('nb.kr_vectors'),
      lines: () => [
        tex(`${c('k')} = A\\,c^{(k-1)}`),
        ...vectors.slice(1).map((vector, k) => tex(`${c(k + 1)} = A\\,${c(k)} = ${matrixTex(matrix)}${vectorTex(vectors[k])} = ${vectorTex(vector)}`)),
        ...(order < matrix.length ? [text(t('nb.kr_dependent', { k: order }))] : []),
      ],
    },
    {
      title: t('nb.kr_system'),
      lines: () => [
        tex(`${joinSigned(r.p.map((_, i) => `p_{${i + 1}}${c(order - 1 - i)}`))} = ${c(order)}`),
      ],
    },
    ...gaussSteps(system.matrix, system.rhs, system.solution, 'p', t),
    ...roots(r, t),
    ...r.pairs.map((pair, index): Step => {
      const i = index + 1;
      return {
        title: t('nb.eig_vector', { value: num(pair.value) }),
        lines: () => [
          tex(S`q_0 = 1,\qquad q_j = \lambda q_{j-1} - p_j`),
          ...pair.q.slice(1).map((value, j) =>
            tex(chain(`q_{${j + 1}}`, `${arg(pair.value)}\\cdot ${arg(pair.q[j])} - ${arg(r.p[j])}`, eq(value))),
          ),
          answer(
            S`X^{(${i})} = ${joinSigned(pair.q.map((value, j) => {
              const factor = num(value);
              return `${factor === '1' ? '' : factor === '-1' ? '-' : `${factor}\\,`}${c(order - 1 - j)}`;
            }))} = ${vectorTex(pair.vector)}`,
          ),
          ...check(matrix, pair, i),
        ],
      };
    }),
  ];
}
