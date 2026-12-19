'use client';

import { useMemo, useState } from 'react';
import { useScrollToResult } from '@/components/ui/use-scroll-to-result';
import katex from 'katex';
import { Activity, BookOpen, ChevronDown } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '@/components/i18n-provider';
import {
  PsHero,
  PsPanel,
  PsPanelHead,
  PsStrip,
} from '@/components/ui/print-stream';
import { findExactSolution, type ExactODEResult } from '@/lib/euler';
import {
  calculateRK4,
  type RK4Options,
  type RK4Result,
} from '@/lib/runge-kutta';
import { ResultActions } from '@/components/ui/result-actions';
import { ODEParameterForm } from '@/components/ode-parameter-form';

const initialInputs = {
  expression: 'x^2 + y',
  x0: '0',
  y0: '1',
  xEnd: '0.3',
  h: '0.1',
};
const formula = katex.renderToString(
  String.raw`\begin{aligned}k_0&=h f(x_i,y_i)\\k_1&=h f\left(x_i+\frac{h}{2},y_i+\frac{k_0}{2}\right)\\k_2&=h f\left(x_i+\frac{h}{2},y_i+\frac{k_1}{2}\right)\\k_3&=h f(x_i+h,y_i+k_2)\\y_{i+1}&=y_i+\frac{k_0+2k_1+2k_2+k_3}{6},\quad x_{i+1}=x_i+h\end{aligned}`,
  { throwOnError: false, displayMode: true },
);
const number = (value: number) => value.toFixed(6);

function MathFormula({ html }: { html: string }) {
  return (
    <div
      className="overflow-x-auto text-cyan [&_.katex-display]:!my-1 [&_.katex-display]:!w-max [&_.katex-display]:!min-w-full [&_.katex]:!max-w-none"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function safeMathMarkup(tex: string): string {
  try {
    return katex.renderToString(tex, {
      throwOnError: false,
      displayMode: true,
    });
  } catch {
    return tex;
  }
}

export function RungeKuttaMethod() {
  const { t } = useI18n();
  const [inputs, setInputs] = useState(initialInputs);
  const [calculationInputs, setCalculationInputs] = useState(initialInputs);
  const calculation = useMemo(() => {
    const options: RK4Options = {
      x0: Number(calculationInputs.x0),
      y0: Number(calculationInputs.y0),
      xEnd: Number(calculationInputs.xEnd),
      h: Number(calculationInputs.h),
    };
    try {
      const rows = calculateRK4(calculationInputs.expression, options);
      const exactResult = findExactSolution(
        calculationInputs.expression,
        options.x0,
        options.y0,
        t,
      );
      return { rows, exactResult, error: '' };
    } catch {
      return {
        rows: [] as RK4Result[],
        exactResult: null as ExactODEResult | null,
        error: t('rk4.error'),
      };
    }
  }, [calculationInputs, t]);
  const { rows, exactResult, error } = calculation;
  const exactSolution = exactResult?.hasExact ? exactResult : null;
  const exactMarkup = useMemo(
    () => (exactSolution ? safeMathMarkup(exactSolution.tex) : ''),
    [exactSolution],
  );
  const chartData = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        exact: exactSolution ? exactSolution.fn(row.x) : null,
      })),
    [rows, exactSolution],
  );
  const resultRef = useScrollToResult(calculation);

  return (
    <div className="relative mx-auto max-w-[1160px] px-0 sm:px-2 md:px-4 pb-12">
      <PsStrip eyebrow="ODE-002" id="RK4" name={t('rk4.strip')} />
      <PsHero art="/illustrations/methods/runge-kutta.svg"
        eyebrow={t('rk4.eyebrow')}
        title={t('rk4.title')}
        titleHighlight={t('rk4.highlight')}
        lead={t('rk4.lead')}
        conditionMain={<>y&apos; = f(x, y),&nbsp;&nbsp;y(x₀) = y₀</>}
        conditionSub={t('rk4.condition')}
      />

      <div className="min-w-0 space-y-[18px]">
        <aside className="mx-auto w-full min-w-0 max-w-3xl space-y-[18px]">
          <PsPanel>
            <PsPanelHead
              eyebrow="INPUT / PARAMETERS"
              title={t('rk4.parameters')}
              idx="01"
            />
            <ODEParameterForm
              inputs={inputs}
              onChange={(key, value) => setInputs((current) => ({ ...current, [key]: value }))}
              onSubmit={(event) => {
                event.preventDefault();
                setCalculationInputs({ ...inputs });
              }}
              calculateLabel={t('rk4.calculate')}
              expressionHint={t('rk4.expression_hint')}
              error={error}
            />
            <div className="mt-6 border-t border-line pt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                {t('rk4.formulas')}
              </p>
              <MathFormula html={formula} />
            </div>
          </PsPanel>
        </aside>

        <div ref={resultRef} className="min-w-0 scroll-mt-24 space-y-[18px]">
          <PsPanel>
            <PsPanelHead
              eyebrow="ANALYTIC / EXACT"
              title={t('rk4.exact_title')}
              idx="02"
            />
            {exactSolution ? (
              <>
                <MathFormula html={exactMarkup} />
                <p className="mt-2 text-xs text-muted">
                  {t('rk4.exact_description')}
                </p>
              </>
            ) : (
              <p className="rounded-lg border border-line bg-bg-2 px-3 py-3 text-sm text-ink-2">
                {exactResult && !exactResult.hasExact
                  ? exactResult.reasonText
                  : t('rk4.exact_unavailable')}
              </p>
            )}
          </PsPanel>

          {rows.length > 0 && (
            <ResultActions
              summaryText={`Runge-Kutta 4-tartib: f(x,y) = ${calculationInputs.expression}, x₀=${calculationInputs.x0}, y₀=${calculationInputs.y0}, xEnd=${calculationInputs.xEnd}, h=${calculationInputs.h} → y(${rows[rows.length - 1].x.toFixed(4)}) ≈ ${rows[rows.length - 1].y.toFixed(8)}`}
              csvData={rows.map((row) => {
                const exactValue = exactSolution?.fn(row.x);
                const base: Record<string, string | number> = {
                  i: row.step,
                  x: row.x.toFixed(6),
                  'y (RK4)': row.y.toFixed(8),
                  k0: row.k0.toFixed(8),
                  k1: row.k1.toFixed(8),
                  k2: row.k2.toFixed(8),
                  k3: row.k3.toFixed(8),
                };
                if (exactValue !== undefined) {
                  base['y (exact)'] = exactValue.toFixed(8);
                  base['|error|'] = Math.abs(row.y - exactValue).toFixed(8);
                }
                return base;
              })}
              csvFileName="runge-kutta-natija.csv"
              imageFileName="runge-kutta-natija.png"
            />
          )}

          <PsPanel>
            <PsPanelHead
              eyebrow="VISUALIZATION / RK4"
              title={t('rk4.chart_title')}
              idx="03"
            />
            {chartData.length > 0 ? (
              <div
                className="h-[300px] w-full"
                role="img"
                aria-label={t('rk4.chart_title')}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 12, right: 16, bottom: 4, left: 4 }}
                  >
                    <CartesianGrid stroke="var(--line)" strokeDasharray="4 4" />
                    <XAxis
                      dataKey="x"
                      type="number"
                      domain={['dataMin', 'dataMax']}
                      tick={{ fill: 'var(--muted)', fontSize: 12 }}
                    />
                    <YAxis
                      tick={{ fill: 'var(--muted)', fontSize: 12 }}
                      width={58}
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--panel)',
                        border: '1px solid var(--line)',
                        borderRadius: 8,
                        color: 'var(--ink)',
                      }}
                      labelFormatter={(label) =>
                        `x = ${Number(label).toFixed(4)}`
                      }
                      formatter={(value, name) => [
                        Number(value).toFixed(8),
                        name === 'y' ? 'RK4' : t('rk4.exact'),
                      ]}
                    />
                    <Legend
                      formatter={(value) =>
                        value === 'y' ? 'RK4' : t('rk4.exact')
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="y"
                      name="y"
                      stroke="var(--brand)"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                    {exactSolution && (
                      <Line
                        type="monotone"
                        dataKey="exact"
                        name="exact"
                        stroke="var(--cyan)"
                        strokeWidth={2}
                        strokeDasharray="6 4"
                        dot={false}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-muted">
                {t('rk4.no_chart')}
              </p>
            )}
            <div className="mt-2 flex items-center gap-2 text-xs text-muted">
              <Activity size={14} aria-hidden="true" />
              {exactSolution
                ? t('rk4.chart_note')
                : t('rk4.chart_note_no_exact')}
            </div>
          </PsPanel>

          <PsPanel>
            <PsPanelHead
              eyebrow="RESULTS / STEP TABLE"
              title={t('rk4.table_title')}
              idx="04"
            />
            {rows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead className="bg-bg-2 text-xs uppercase tracking-wide text-muted">
                    <tr>
                      {[
                        'i',
                        'xᵢ',
                        'yᵢ (RK4)',
                        'k₀',
                        'k₁',
                        'k₂',
                        'k₃',
                        ...(exactSolution
                          ? [t('rk4.exact_col'), t('rk4.error_col')]
                          : []),
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="border-b border-line px-3 py-3 font-semibold"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const exactValue = exactSolution?.fn(row.x);
                      return (
                        <tr
                          key={row.step}
                          className="border-b border-line last:border-0 hover:bg-bg-2/70"
                        >
                          <td className="px-3 py-3 text-muted">{row.step}</td>
                          <td className="px-3 py-3 font-mono">
                            {row.x.toFixed(4)}
                          </td>
                          <td className="px-3 py-3 font-mono font-semibold text-brand">
                            {number(row.y)}
                          </td>
                          {[row.k0, row.k1, row.k2, row.k3].map(
                            (value, index) => (
                              <td
                                key={index}
                                className="px-3 py-3 font-mono text-xs text-muted"
                              >
                                {number(value)}
                              </td>
                            ),
                          )}
                          {exactValue !== undefined && (
                            <td className="px-3 py-3 font-mono text-cyan">
                              {number(exactValue)}
                            </td>
                          )}
                          {exactValue !== undefined && (
                            <td className="px-3 py-3 font-mono text-muted">
                              {number(Math.abs(row.y - exactValue))}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted">
                {t('rk4.no_results')}
              </p>
            )}
            {rows.length > 0 && (
              <p className="mt-4 rounded-lg border border-cyan/20 bg-cyan-soft px-3 py-2 text-sm text-ink-2">
                {t('rk4.final_value')}:{' '}
                <strong className="font-mono text-brand">
                  y({rows[rows.length - 1].x.toFixed(4)}) ≈{' '}
                  {number(rows[rows.length - 1].y)}
                </strong>
                {exactSolution && (
                  <span className="ml-2">
                    · {t('rk4.exact_value')}:{' '}
                    <strong className="font-mono text-cyan">
                      {number(exactSolution.fn(rows[rows.length - 1].x))}
                    </strong>
                  </span>
                )}
              </p>
            )}
          </PsPanel>

          {rows.length > 1 && (
            <PsPanel>
              <PsPanelHead
                eyebrow="STEP-BY-STEP / DERIVATION"
                title="Qadamma-qadam yechim va izohlar"
                idx="05"
              />
              <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-cyan/25 bg-cyan-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink-2">
                <BookOpen size={15} className="mt-0.5 shrink-0 text-cyan" aria-hidden="true" />
                <p>
                  Har bir qadamda funksiya qiyaligi to‘rt nuqtada baholanadi:{' '}
                  <strong className="font-mono text-ink">k₀</strong> — boshlanishda,{' '}
                  <strong className="font-mono text-ink">k₁</strong> va{' '}
                  <strong className="font-mono text-ink">k₂</strong> — oraliq o‘rtasida,{' '}
                  <strong className="font-mono text-ink">k₃</strong> — qadam oxirida.
                  So‘ngra ular <strong className="font-mono text-ink">1 : 2 : 2 : 1</strong>{' '}
                  vaznlar bilan o‘rtachalanib, keyingi <strong className="font-mono text-ink">yᵢ₊₁</strong> qiymati topiladi.
                </p>
              </div>

              <div className="space-y-3">
                {rows.slice(0, Math.min(rows.length - 1, 20)).map((row, idx) => {
                  const next = rows[idx + 1];
                  const hStep = Number((next.x - row.x).toFixed(8));
                  const xMid = Number((row.x + hStep / 2).toFixed(6));
                  const yMid0 = Number((row.y + row.k0 / 2).toFixed(6));
                  const yMid1 = Number((row.y + row.k1 / 2).toFixed(6));
                  const xEndStep = Number((row.x + hStep).toFixed(6));
                  const yEndStep = Number((row.y + row.k2).toFixed(6));
                  const weightedSum = Number(
                    ((row.k0 + 2 * row.k1 + 2 * row.k2 + row.k3) / 6).toFixed(6),
                  );

                  const stepTex = String.raw`\begin{aligned}
k_0 &= ${hStep} \cdot f(${row.x.toFixed(4)},\, ${row.y.toFixed(6)}) = ${row.k0.toFixed(6)} \\
k_1 &= ${hStep} \cdot f(${xMid},\, ${yMid0}) = ${row.k1.toFixed(6)} \\
k_2 &= ${hStep} \cdot f(${xMid},\, ${yMid1}) = ${row.k2.toFixed(6)} \\
k_3 &= ${hStep} \cdot f(${xEndStep},\, ${yEndStep}) = ${row.k3.toFixed(6)} \\
y_{${idx + 1}} &= ${row.y.toFixed(6)} + \frac{${row.k0.toFixed(6)} + 2(${row.k1.toFixed(6)}) + 2(${row.k2.toFixed(6)}) + ${row.k3.toFixed(6)}}{6} = ${row.y.toFixed(6)} + ${weightedSum} = \mathbf{${next.y.toFixed(6)}}
\end{aligned}`;

                  return (
                    <details
                      key={row.step}
                      open={idx === 0}
                      className="group rounded-xl border border-line bg-bg-2/60 transition-colors open:border-brand/35 open:bg-bg-2"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-6 items-center rounded-md border border-brand/30 bg-brand-soft px-2 font-mono text-xs font-bold text-brand">
                            Qadam {idx + 1}
                          </span>
                          <span className="font-mono text-xs text-muted">
                            x_{idx} = {row.x.toFixed(4)} → x_{idx + 1} = {next.x.toFixed(4)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-semibold text-cyan">
                            y_{idx + 1} ≈ {next.y.toFixed(6)}
                          </span>
                          <ChevronDown
                            size={16}
                            className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                            aria-hidden="true"
                          />
                        </div>
                      </summary>
                      <div className="border-t border-line px-4 py-3">
                        <MathFormula html={safeMathMarkup(stepTex)} />
                      </div>
                    </details>
                  );
                })}
              </div>

              {rows.length - 1 > 20 && (
                <p className="mt-3 text-center text-xs text-muted">
                  Dastlabki 20 ta qadam ko‘rsatilmoqda (jami {rows.length - 1} ta qadam).
                </p>
              )}
            </PsPanel>
          )}
        </div>
      </div>
    </div>
  );
}
