'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, Field, FieldGrid, Preview } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { Chart, type Series } from '@/components/ui/chart';
import { Segmented } from '@/components/ui/segmented';
import {
  ELLIPTIC_PRESETS,
  ELLIPTIC_SCHEMES,
  EMPTY_ELLIPTIC_INPUT,
  solveElliptic,
  type EllipticInput,
  type EllipticResult,
} from '@/lib/elliptic-equation';
import { formatTrimmed, formatTrimmedSigned } from '@/lib/format';
import { ellipticNotebook } from '@/lib/notebook/elliptic';
import { fieldTerm } from '@/lib/tex';

const problemTex = ({ f, a, b, c, d, left, right, bottom, top }: EllipticInput) => {
  const [A, B, C, D] = [[a, 'a'], [b, 'b'], [c, 'c'], [d, 'd']].map(([value, name]) => fieldTerm(value, name).tex);
  const side = (value: string) => fieldTerm(value, '\\dots').tex;
  return `\\begin{cases} u_{xx} + u_{yy} = ${fieldTerm(f, 'f(x,y)').tex} \\\\ u(${A},y) = ${side(left)},\\; u(${B},y) = ${side(right)} \\\\ u(x,${C}) = ${side(bottom)},\\; u(x,${D}) = ${side(top)}\\end{cases}`;
};

const accepts = ({ scheme }: EllipticInput) => ELLIPTIC_SCHEMES.includes(scheme);

export function EllipticEquationMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solveElliptic, EMPTY_ELLIPTIC_INPUT, { accepts });
  return (
    <MethodPage
      id="elliptic"
      calc={calc}
      wide
      map={[null, String.raw`u_{i,j}=\tfrac14\left(u_{i-1,j}+u_{i+1,j}+u_{i,j-1}+u_{i,j+1}-h^2f_{i,j}\right)`]}
      form={
        <>
          <Examples items={ELLIPTIC_PRESETS} label={({ task }) => t('nb.example_n', { n: task })} onPick={({ input }) => calc.run(input)} />
          <Preview tex={problemTex(calc.input)} />
          <div className="mb-4">
            <Segmented
              label={t('elliptic.scheme')}
              value={calc.input.scheme}
              onChange={(scheme) => calc.change({ scheme })}
              options={ELLIPTIC_SCHEMES.map((value) => ({ value, label: t(`elliptic.${value}`) }))}
            />
          </div>
          <Field className="mb-4" label={t('nb.f_right_side')} placeholder="6*x + 6*y" {...calc.field('f')} />
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="a" placeholder="0" {...calc.field('a')} />
            <Field label="b" placeholder="1" {...calc.field('b')} />
            <Field label="c" placeholder="0" {...calc.field('c')} />
            <Field label="d" placeholder="1" {...calc.field('d')} />
          </div>
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <Field label="u(a, y)" placeholder="y^3" {...calc.field('left')} />
            <Field label="u(b, y)" placeholder="1 + y^3" {...calc.field('right')} />
            <Field label="u(x, c)" placeholder="x^3" {...calc.field('bottom')} />
            <Field label="u(x, d)" placeholder="1 + x^3" {...calc.field('top')} />
          </div>
          <FieldGrid columns={3}>
            <Field label={t('nb.f_x_parts')} hint="2 … 20" {...calc.field('n')} />
            <Field label={t('nb.f_y_parts')} hint="2 … 20" {...calc.field('m')} />
            <Field label={t('nb.f_eps')} {...calc.field('epsilon')} />
          </FieldGrid>
          <Field className="mb-4" label={t('nb.f_exact_optional')} hint="u(x, y)" {...calc.field('exact')} />
        </>
      }
    >
      {(input, result) => <Result input={input} result={result} />}
    </MethodPage>
  );
}

function Result({ input, result }: { input: EllipticInput; result: EllipticResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => ellipticNotebook(input, result, t), [input, result, t]);
  const { xs, ys, u, n, m, error, residual, cornerGap, scheme } = result;
  const [i, j] = [Math.floor(n / 2), Math.floor(m / 2)];
  const value = (p: number, q: number) =>
    `u(${formatTrimmed(xs[p], 4)}; ${formatTrimmed(ys[q], 4)}) ≈ ${formatTrimmedSigned(u[q][p])}`;
  return (
    <Solution
      answer={{ label: t('nb.el_middle'), value: value(i, j) }}
      stats={[
        { label: t('nb.iterations'), value: result.steps.length },
        { label: t('nb.residual'), value: residual.toExponential(2) },
        ...(error === null ? [] : [{ label: t('nb.max_error'), value: error.toExponential(2) }]),
      ]}
      summary={`${t('nav.elliptic')}: ${Array.from({ length: n - 1 }, (_, k) => value(k + 1, j)).join('; ')}`}
      fileName={`elliptic-${scheme}`}
      notes={cornerGap ? [t('nb.el_corner')] : []}
      steps={steps}
      chartTitle={t('nb.el_chart')}
      chart={<SliceChart key={`${n}-${m}`} result={result} />}
      table={{
        title: t('nb.el_table'),
        columns: [
          { head: 'y \\ x', cell: (row) => ys[row.j] },
          ...xs.map((x, k) => ({ head: `x = ${formatTrimmed(x, 4)}`, cell: (row: { j: number }) => u[row.j][k] })),
        ],
        // The top side comes first, as the region is drawn
        rows: ys.map((_, k) => ({ j: m - k })),
        isMarked: (row) => row.j === j,
      }}
    />
  );
}

/** u(x) on one horizontal line of the grid; the scale of u stays the same for all of them. */
function SliceChart({ result }: { result: EllipticResult }) {
  const { t } = useI18n();
  const { xs, ys, u, exact, m } = result;
  const [j, setJ] = useState(Math.floor(m / 2));
  const series = useMemo((): Series[] => {
    const line = (row: number[]) => row.map((value, i) => [xs[i], value] as const);
    return [
      { label: t('nb.approx_solution'), color: 1, dots: true, points: line(u[j]) },
      ...(exact ? [{ label: t('nb.exact'), color: 3 as const, dashed: true, points: line(exact[j]) }] : []),
    ];
  }, [xs, u, exact, j, t]);
  const yDomain = useMemo(() => [Math.min(...u.flat()), Math.max(...u.flat())] as const, [u]);
  return (
    <>
      <Chart series={series} label={t('nb.el_chart')} yDomain={yDomain} />
      <label className="no-export mt-4 flex items-center gap-3 font-mono text-[14px] text-ink-2">
        <span className="shrink-0">y = {formatTrimmed(ys[j], 4)}</span>
        <input
          type="range"
          min={0}
          max={m}
          value={j}
          onChange={(event) => setJ(Number(event.target.value))}
          className="w-full accent-[var(--brand)]"
          aria-label={t('nb.el_slice')}
        />
        <span className="w-16 shrink-0 text-right">j = {j}</span>
      </label>
    </>
  );
}
