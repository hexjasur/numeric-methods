'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, Field, FieldGrid, Preview } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { SuccessiveResult } from '@/components/method/successive-result';
import { useCalculator } from '@/components/method/use-calculator';
import { Chart, type Series } from '@/components/ui/chart';
import { Segmented } from '@/components/ui/segmented';
import type { DegenerateResult } from '@/lib/degenerate-kernel';
import { formatTrimmed, formatTrimmedSigned } from '@/lib/format';
import {
  EMPTY_FREDHOLM_INPUT,
  FREDHOLM_METHODS,
  FREDHOLM_PRESETS,
  QUADRATURE_RULES,
  solveFredholm,
  type FredholmInput,
  type FredholmResult,
  type QuadratureResult,
} from '@/lib/fredholm';
import { degenerateNotebook, quadratureNotebook } from '@/lib/notebook/integral-equations';
import { integralEquationPreview } from '@/lib/tex';

const accepts = ({ method, rule }: FredholmInput) =>
  FREDHOLM_METHODS.includes(method) && QUADRATURE_RULES.includes(rule);

export function FredholmMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solveFredholm, EMPTY_FREDHOLM_INPUT, { accepts });
  const { input } = calc;
  return (
    <MethodPage
      id="fredholm"
      calc={calc}
      map={[
        String.raw`K(x,s)\approx\sum\alpha_i(x)\beta_i(s)`,
        String.raw`u_k=f+\lambda\int_a^bK\,u_{k-1}\,ds`,
        String.raw`u_i-\lambda\sum A_jK_{ij}u_j=f_i`,
      ]}
      form={
        <>
          <Examples
            items={FREDHOLM_PRESETS}
            label={({ method, task }) => t('fredholm.preset', { method: t(`fredholm.${method}`), n: task })}
            onPick={(item) => calc.run(item.input)}
          />
          <div className="mb-4">
            <Segmented
              label={t('fredholm.method')}
              value={input.method}
              onChange={(method) => calc.change({ method })}
              options={FREDHOLM_METHODS.map((value) => ({ value, label: t(`fredholm.${value}`) }))}
            />
            <p className="mt-2 text-[13.5px] text-muted">{t(`fredholm.${input.method}_hint`)}</p>
          </div>
          <Preview tex={integralEquationPreview(input)} />
          <div className="mb-4 grid items-end gap-3 sm:grid-cols-2">
            <Field label={t('nb.f_free')} placeholder="sin(x)" {...calc.field('f')} />
            <Field label={t('nb.f_kernel')} placeholder="2 - x*exp(x*s)" {...calc.field('kernel')} />
          </div>
          {input.method === 'quadrature' && (
            <div className="mb-4">
              <Segmented
                label={t('fredholm.rule')}
                value={input.rule}
                onChange={(rule) => calc.change({ rule })}
                options={QUADRATURE_RULES.map((value) => ({ value, label: t(`fredholm.${value}`) }))}
              />
            </div>
          )}
          <FieldGrid columns={4}>
            <Field label={t('nb.f_lambda')} placeholder="1" {...calc.field('lambda')} />
            <Field label={t('nb.f_int_a')} placeholder="0" {...calc.field('a')} />
            <Field label={t('nb.f_int_b')} placeholder="1" {...calc.field('b')} />
            {input.method === 'degenerate' && <Field label={t('nb.f_terms')} {...calc.field('terms')} />}
            {input.method === 'iteration' && <Field label={t('nb.f_eps')} {...calc.field('epsilon')} />}
            {input.method === 'quadrature' && (
              <Field label={t(input.rule === 'simpson' ? 'nb.f_n_even' : 'nb.f_n')} {...calc.field('n')} />
            )}
          </FieldGrid>
          <div className="mb-4 grid items-end gap-3 sm:grid-cols-2">
            {input.method === 'iteration' && (
              <Field label={t('nb.f_u0')} hint={t('nb.f_u0_hint')} {...calc.field('u0')} />
            )}
            <Field
              className={input.method === 'iteration' ? '' : 'sm:col-span-2'}
              label={t('nb.f_exact_u')}
              {...calc.field('exact')}
            />
          </div>
        </>
      }
    >
      {(solved, result) => <Result input={solved} result={result} />}
    </MethodPage>
  );
}

function Result({ input, result }: { input: FredholmInput; result: FredholmResult }) {
  const { t } = useI18n();
  const title = `${t('nav.fredholm')} (${t(`fredholm.${result.method}`)})`;
  if (result.method === 'iteration') return <SuccessiveResult input={input} result={result.data} title={title} />;
  return result.method === 'degenerate' ? (
    <Degenerate input={input} result={result.data} title={title} />
  ) : (
    <Quadrature input={input} result={result.data} title={title} />
  );
}

/** The solution as a curve, with the exact one when it is known. */
function useSolutionSeries({ a, b, u, exact }: Pick<DegenerateResult, 'a' | 'b' | 'u' | 'exact'>): Series[] {
  const { t } = useI18n();
  return useMemo(() => {
    const line = (fn: (x: number) => number) =>
      Array.from({ length: 81 }, (_, k) => {
        const x = a + ((b - a) * k) / 80;
        return [x, fn(x)] as const;
      });
    return [
      { label: t('nb.approx_solution'), color: 1, points: line(u) },
      ...(exact ? [{ label: t('nb.exact'), color: 3 as const, dashed: true, points: line(exact) }] : []),
    ];
  }, [a, b, u, exact, t]);
}

const errorColumns = (exact: ((x: number) => number) | null, names: { exact: string; error: string }) =>
  exact
    ? [
        { head: names.exact, cell: (row: Row) => exact(row.x), digits: 8 },
        { head: names.error, cell: (row: Row) => Math.abs(row.u - exact(row.x)), digits: 8 },
      ]
    : [];
interface Row {
  x: number;
  u: number;
}
const valuesText = (rows: Row[]) =>
  rows.map(({ x, u }) => `u(${formatTrimmed(x, 4)}) ≈ ${formatTrimmedSigned(u)}`).join('; ');

function Degenerate({ input, result, title }: { input: FredholmInput; result: DegenerateResult; title: string }) {
  const { t } = useI18n();
  const steps = useMemo(() => degenerateNotebook(input, result, t), [input, result, t]);
  const series = useSolutionSeries(result);
  const { a, b, u, system, residual, nextDifference, exact } = result;
  const rows = useMemo(
    () => Array.from({ length: 11 }, (_, k) => a + ((b - a) * k) / 10).map((x) => ({ x, u: u(x) })),
    [a, b, u],
  );
  return (
    <Solution
      answer={{ label: t('nb.middle_value'), value: valuesText([rows[5]]) }}
      stats={[
        ...system.x.map((value, i) => ({ label: `C${'₁₂₃₄₅₆₇₈₉'[i] ?? i + 1}`, value: formatTrimmedSigned(value, 5) })),
        ...(residual === null ? [] : [{ label: t('nb.ie_residual_stat'), value: residual.toExponential(2) }]),
        ...(nextDifference === null ? [] : [{ label: t('nb.ie_next_stat'), value: formatTrimmed(nextDifference, 4) }]),
      ]}
      summary={`${title}: ${valuesText([rows[0], rows[5], rows[10]])}`}
      fileName="fredholm-degenerate"
      notes={residual === null ? [t('nb.ie_unbounded')] : []}
      steps={steps}
      chartTitle={t('nb.chart_solution')}
      chart={<Chart series={series} label={t('nb.chart_solution')} />}
      table={{
        title: t('nb.ie_values'),
        columns: [
          { head: 'x', cell: (row) => row.x },
          { head: 'u(x)', cell: (row) => row.u, digits: 8, strong: true },
          ...errorColumns(exact, { exact: t('nb.exact'), error: t('nb.error') }),
        ],
        rows,
      }}
    />
  );
}

function Quadrature({ input, result, title }: { input: FredholmInput; result: QuadratureResult; title: string }) {
  const { t } = useI18n();
  const steps = useMemo(() => quadratureNotebook(input, result, t), [input, result, t]);
  const series = useSolutionSeries(result);
  const { xs, weights, f, system, refinement, exact, n, h, madeEven } = result;
  const rows = xs.map((x, i) => ({ i: i + 1, x, weight: weights[i], f: f[i], u: system.x[i] }));
  return (
    <Solution
      answer={{ label: t('nb.ie_values'), value: valuesText(rows.length > 4 ? [rows[0], rows[Math.floor(n / 2)], rows[n]] : rows) }}
      stats={[
        { label: 'n', value: n },
        { label: 'h', value: formatTrimmed(h) },
        { label: t('nb.ie_half_stat'), value: refinement.toExponential(2) },
      ]}
      summary={`${title}: ${valuesText(rows)}`}
      fileName="fredholm-quadrature"
      notes={madeEven ? [t('nb.simp_made_even', { n })] : []}
      steps={steps}
      chartTitle={t('nb.chart_solution')}
      chart={
        <Chart
          series={series}
          label={t('nb.chart_solution')}
          foreground={(scale) =>
            rows.map(({ i, x, u }) => (
              <circle key={i} cx={scale.x(x)} cy={scale.y(u)} r={5} fill="var(--chart-2)" stroke="var(--bg-2)" strokeWidth={2} />
            ))
          }
        />
      }
      table={{
        title: t('nb.table_nodes'),
        columns: [
          { head: 'i', cell: (row) => row.i },
          { head: 'xᵢ', cell: (row) => row.x },
          { head: 'Aᵢ', cell: (row) => row.weight },
          { head: 'f(xᵢ)', cell: (row) => row.f },
          { head: 'uᵢ', cell: (row) => row.u, digits: 8, strong: true },
          ...errorColumns(exact, { exact: t('nb.exact'), error: t('nb.error') }),
        ],
        rows,
      }}
    />
  );
}
