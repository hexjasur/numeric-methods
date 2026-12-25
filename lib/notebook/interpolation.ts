import type { LagrangeResult } from '@/lib/lagrange';
import type { NewtonInterpolationResult } from '@/lib/newton-interpolation';
import { answer, tex, text, type Line, type Step, type Translate } from '@/lib/notebook/types';
import { polyValue } from '@/lib/polynomial';
import { arg, chain, eq, joinSigned, num, polynomialTex, sumOf } from '@/lib/tex';

const S = String.raw;

/** (x − 2), (x + 1) or just x for a node at zero. */
const factor = (node: number, variable = 'x') =>
  node === 0 ? variable : `(${variable} ${node < 0 ? '+' : '-'} ${num(Math.abs(node))})`;
const product = (nodes: number[]) => nodes.map((node) => factor(node)).join('') || '1';
const differences = (from: number, nodes: number[]) =>
  nodes.map((node) => `(${num(from)} - ${arg(node)})`).join('\\cdot ');

export function pointTable(points: Array<{ x: number; y: number }>): Line {
  return tex(
    S`\begin{array}{c|${'c'.repeat(points.length)}} i & ${points.map((_, i) => i).join(' & ')} \\ \hline x_i & ${points
      .map(({ x }) => num(x))
      .join(' & ')} \\ y_i & ${points.map(({ y }) => num(y)).join(' & ')} \end{array}`,
  );
}

/** Pₙ(x*) from the expanded polynomial, power by power. */
function evaluation(coefficients: number[], target: number, value: number): Line {
  const powers = coefficients
    .map((c, k) => ({ c, k }))
    .filter(({ c }) => c !== 0)
    .reverse();
  const written = joinSigned(
    powers.map(({ c, k }) =>
      k === 0 ? num(c) : `${num(c)}\\cdot ${arg(target)}${k > 1 ? `^{${k}}` : ''}`,
    ),
  );
  return tex(
    chain(
      `P_{${coefficients.length - 1}}(${num(target)})`,
      written || '0',
      ...(powers.length > 1 ? [`= ${sumOf(powers.map(({ c, k }) => c * target ** k))}`] : []),
      eq(value, 8),
    ),
  );
}

export function lagrangeNotebook(r: LagrangeResult, t: Translate): Step[] {
  const { points, bases, target } = r;
  const n = points.length - 1;
  const xs = points.map((point) => point.x);
  const others = (i: number) => xs.filter((_, j) => j !== i);
  return [
    {
      title: t('nb.given'),
      lines: () => [pointTable(points), tex(`n = ${n},\\quad x^{*} = ${num(target)}`)],
    },
    {
      title: t('nb.formula'),
      lines: () => [
        tex(S`P_{${n}}(x) = \sum_{i=0}^{${n}} y_i\,\ell_i(x),\qquad \ell_i(x) = \prod_{j\ne i}\frac{x-x_j}{x_i-x_j}`),
      ],
    },
    ...bases.map(
      (basis, i): Step => ({
        title: t('nb.lag_basis', { i }),
        lines: () => [
          tex(
            chain(
              `\\ell_{${i}}(x)`,
              S`\frac{${product(others(i))}}{${differences(xs[i], others(i))}}`,
              S`= \frac{${product(others(i))}}{${num(basis.denominator)}}`,
            ),
          ),
          tex(chain(product(others(i)), polynomialTex(basis.numerator))),
          tex(
            chain(
              `y_{${i}}\\,\\ell_{${i}}(x)`,
              S`${arg(points[i].y)}\cdot\frac{${polynomialTex(basis.numerator)}}{${num(basis.denominator)}}`,
              `= ${polynomialTex(basis.numerator.map((c) => (c * points[i].y) / basis.denominator))}`,
            ),
          ),
        ],
      }),
    ),
    {
      title: t('nb.lag_sum'),
      lines: () => [
        text(t('nb.lag_collect')),
        ...r.polynomial.map((total, power) => {
          const parts = bases.map(
            (basis, i) => ((basis.numerator[power] ?? 0) * points[i].y) / basis.denominator,
          );
          const name = power === 0 ? '1' : power === 1 ? 'x' : `x^{${power}}`;
          return tex(chain(`${name}:\\quad c_{${power}}`, sumOf(parts), eq(total)));
        }),
        answer(`P_{${n}}(x) = ${polynomialTex(r.polynomial)}`),
      ],
    },
    {
      title: t('nb.at_point', { x: num(target) }),
      lines: () => [evaluation(r.polynomial, target, r.value)],
    },
    {
      title: t('nb.lag_check'),
      lines: () => [
        ...bases.map((basis, i) =>
          tex(
            chain(
              `\\ell_{${i}}(${num(target)})`,
              S`\frac{${differences(target, others(i))}}{${num(basis.denominator)}}`,
              S`= \frac{${num(basis.numeratorAtTarget)}}{${num(basis.denominator)}}`,
              eq(basis.atTarget),
            ),
          ),
        ),
        tex(
          chain(
            S`P_{${n}}(${num(target)}) = \sum y_i\ell_i`,
            bases.map((basis, i) => `${arg(points[i].y)}\\cdot ${arg(basis.atTarget)}`).join(' + '),
            eq(r.value, 8),
          ),
        ),
      ],
    },
    ...(r.exact
      ? [
          {
            title: t('nb.error_estimate'),
            lines: () => {
              const { formula, value, error } = r.exact!;
              return [
                tex(chain(`f(${num(target)})`, ...formula.at({ x: target }))),
                tex(`|f(x^{*}) - P_{${n}}(x^{*})| = |${num(value)} - ${arg(r.value)}| ${eq(error, 8)}`),
              ];
            },
          },
        ]
      : []),
    { title: t('nb.answer'), lines: () => [answer(`P_{${n}}(${num(target)}) \\approx ${num(r.value, 8)}`)] },
  ];
}

export function newtonInterpolationNotebook(r: NewtonInterpolationResult, t: Translate): Step[] {
  const { points, targetX, coefficients, basisNodes, evaluationTerms, spacing } = r;
  const n = points.length - 1;
  const divided = r.mode === 'divided';
  const backward = r.direction === 'backward';
  const symbol = backward ? '\\nabla' : '\\Delta';
  const power = (order: number) => (order === 1 ? '' : `^{${order}}`);
  const name = (order: number, index: number) => {
    if (order === 0) return `y_{${index}}`;
    if (!divided) return `${symbol}${power(order)} y_{${index}}`;
    return `f[${Array.from({ length: order + 1 }, (_, k) => `x_{${index + k}}`).join(',')}]`;
  };
  const byOrder = Array.from({ length: n }, (_, k) => k + 1);

  return [
    {
      title: t('nb.given'),
      lines: () => [
        pointTable(points),
        tex(`n = ${n},\\quad x^{*} = ${num(targetX)}`),
        ...(spacing === null
          ? []
          : [
              tex(`h = x_1 - x_0 = ${num(points[1].x)} - ${arg(points[0].x)} = ${num(spacing)}`),
              text(t(backward ? 'nb.ni_backward' : 'nb.ni_forward')),
            ]),
      ],
    },
    {
      title: t('nb.formula'),
      lines: () => [
        tex(
          divided
            ? S`f[x_i,\dots,x_{i+k}] = \frac{f[x_{i+1},\dots,x_{i+k}] - f[x_i,\dots,x_{i+k-1}]}{x_{i+k}-x_i}`
            : backward
              ? S`\nabla^{k}y_i = \nabla^{k-1}y_i - \nabla^{k-1}y_{i-1}`
              : S`\Delta^{k}y_i = \Delta^{k-1}y_{i+1} - \Delta^{k-1}y_i`,
        ),
        tex(S`P_n(x) = a_0 + a_1(x-x_${backward ? 'n' : '0'}) + a_2(x-x_${backward ? 'n' : '0'})(x-x_${backward ? '{n-1}' : '1'}) + \cdots`),
      ],
    },
    ...byOrder.map(
      (order): Step => ({
        title: t('nb.ni_order', { order }),
        lines: () =>
          r.differenceSteps
            .filter((step) => step.order === order)
            .map((step) => {
              const top = `${num(step.leftValue)} - ${arg(step.rightValue)}`;
              if (step.denominator === null) {
                return tex(`${name(order, step.index)} = ${top} ${eq(step.result)}`);
              }
              return tex(
                chain(
                  name(order, step.index),
                  S`\frac{${top}}{${num(step.endX)} - ${arg(step.startX)}}`,
                  S`= \frac{${num(step.leftValue - step.rightValue)}}{${num(step.denominator)}}`,
                  eq(step.result),
                ),
              );
            }),
      }),
    ),
    {
      title: t('nb.ni_coefficients'),
      lines: () =>
        coefficients.map((value, k) => {
          const index = backward ? n : 0;
          if (k === 0 || divided) return tex(`a_{${k}} = ${name(k, index)} ${eq(value)}`);
          const difference = r.differenceTable[index][k];
          return tex(
            chain(
              S`a_{${k}} = \frac{${name(k, index)}}{${k}!\,h^{${k}}}`,
              S`\frac{${num(difference)}}{${k}!\cdot ${arg(spacing!)}^{${k}}}`,
              eq(value),
            ),
          );
        }),
    },
    {
      title: t('nb.ni_polynomial'),
      lines: () => [
        tex(
          `P_{${n}}(x) = ${joinSigned(
            coefficients.map((c, k) => (k === 0 ? num(c) : `${num(c)}${product(basisNodes[k])}`)),
          )}`,
        ),
        answer(`P_{${n}}(x) = ${polynomialTex(r.expandedCoefficients)}`),
      ],
    },
    {
      title: t('nb.at_point', { x: num(targetX) }),
      lines: () => [
        ...evaluationTerms.slice(1).map((term) =>
          tex(
            chain(
              `T_{${term.order}}`,
              `${arg(term.coefficient)}\\cdot ${differences(targetX, term.nodes)}`,
              `= ${arg(term.coefficient)}\\cdot ${arg(term.productAtTarget)}`,
              eq(term.value),
            ),
          ),
        ),
        tex(chain(`P_{${n}}(${num(targetX)})`, sumOf(evaluationTerms.map((term) => term.value), 6, 14), eq(r.interpolatedValue, 8))),
      ],
    },
    {
      title: t('nb.check'),
      lines: () => [
        text(t('nb.ni_check')),
        evaluation(r.expandedCoefficients, targetX, polyValue(r.expandedCoefficients, targetX)),
      ],
    },
    {
      title: t('nb.answer'),
      lines: () => [answer(`P_{${n}}(${num(targetX)}) \\approx ${num(r.interpolatedValue, 8)}`)],
    },
  ];
}
