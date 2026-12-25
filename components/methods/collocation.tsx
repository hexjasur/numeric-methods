'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { BoundaryFields, CountPicker } from '@/components/method/boundary-fields';
import { Examples, Field } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { Chart, sampleCurve, type Series } from '@/components/ui/chart';
import { TOOL_BUTTON } from '@/components/ui/copy-button';
import { Tex } from '@/components/ui/tex';
import { solveCollocation, type CollocationInput, type CollocationResult } from '@/lib/collocation';
import { formatTrimmed } from '@/lib/format';
import { parseReal } from '@/lib/input';
import { collocationNotebook } from '@/lib/notebook/boundary';
import { polyDerivative, polyValue } from '@/lib/polynomial';
import { polynomialTex } from '@/lib/tex';

const EXAMPLES: CollocationInput[] = [
  {
    a2: '1', a1: '0', a0: '-1', f: '2*x', a: '0', b: '1',
    alpha0: '1', alpha1: '0', alphaValue: '0', beta0: '1', beta1: '0', betaValue: '0',
    n: 3, points: ['1/4', '1/2', '3/4'],
  },
  {
    a2: '1', a1: 'x', a0: '1', f: '2*x', a: '0', b: '1',
    alpha0: '1', alpha1: '-1', alphaValue: '1', beta0: '1', beta1: '0', betaValue: '0',
    n: 2, points: ['1/3', '2/3'],
  },
];

const COUNTS = [2, 3, 4, 5, 6];
const accepts = ({ n, points }: CollocationInput) => COUNTS.includes(n) && points.length === n;

/** n inner points that split [a, b] evenly, written as fractions of the interval when possible. */
function evenPoints(input: CollocationInput, n: number): string[] {
  let bounds: [number, number] = [0, 1];
  try {
    bounds = [parseReal(input.a, 'a'), parseReal(input.b, 'b')];
  } catch {
    // The interval is not typed yet
  }
  const [a, b] = bounds;
  return Array.from({ length: n }, (_, i) =>
    a === 0 && b === 1 ? `${i + 1}/${n + 1}` : formatTrimmed(a + ((i + 1) * (b - a)) / (n + 1), 8),
  );
}

export function CollocationMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solveCollocation, EXAMPLES[0], { accepts });
  const { input } = calc;
  return (
    <MethodPage
      id="collocation"
      calc={calc}
      wide
      map={[String.raw`u\approx\varphi_0+\sum c_i\varphi_i`, 'L(u)(x_k)=f(x_k)', null]}
      form={
        <>
          <Examples items={EXAMPLES} label={(_, i) => t('nb.example_n', { n: i + 1 })} onPick={calc.run} />
          <BoundaryFields calc={calc} robin>
            <CountPicker
              label={t('collocation.basis_count')}
              value={input.n}
              options={COUNTS}
              onChange={(n) => calc.change({ n, points: evenPoints(input, n) })}
            />
            <div className="mb-4 rounded-lg border border-line p-3 sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13.5px] font-semibold">{t('collocation.points_title')}</span>
                <button type="button" className={TOOL_BUTTON} onClick={() => calc.change({ points: evenPoints(input, input.n) })}>
                  {t('collocation.distribute')}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {input.points.map((point, index) => (
                  <Field
                    key={index}
                    label={`x${index + 1}`}
                    value={point}
                    onChange={(value) =>
                      calc.change({ points: input.points.map((item, i) => (i === index ? value : item)) })
                    }
                  />
                ))}
              </div>
            </div>
          </BoundaryFields>
        </>
      }
    >
      {(solved, result) => <Result input={solved} result={result} />}
    </MethodPage>
  );
}

function Result({ input, result }: { input: CollocationInput; result: CollocationResult }) {
  const { t } = useI18n();
  const { solution, conditions, equations } = result;
  const steps = useMemo(() => collocationNotebook(input, result, t), [input, result, t]);
  const series = useMemo(
    (): Series[] => [
      { label: 'u(x)', color: 1, points: sampleCurve((x) => polyValue(solution, x), conditions.a, conditions.b, 160) },
    ],
    [solution, conditions],
  );
  const derivative = polyDerivative(solution);
  const rows = Array.from({ length: 11 }, (_, k) => conditions.a + ((conditions.b - conditions.a) * k) / 10);
  return (
    <Solution
      answer={{ label: t('nb.approx_solution'), value: <Tex tex={`u(x)\\approx ${polynomialTex(solution)}`} /> }}
      stats={result.system.x.map((value, i) => ({ label: `c${i + 1}`, value: formatTrimmed(value) }))}
      summary={`${t('nav.collocation')}: u(x) ≈ ${polynomialTex(solution)}`}
      fileName="collocation"
      steps={steps}
      chartTitle={t('nb.chart_solution')}
      chart={
        <Chart
          series={series}
          label={t('nb.chart_solution')}
          foreground={({ x, y }) =>
            equations.map((equation) => (
              <circle key={equation.x} cx={x(equation.x)} cy={y(polyValue(solution, equation.x))} r={6} fill="var(--chart-2)" stroke="var(--bg-2)" strokeWidth={2} />
            ))
          }
        />
      }
      table={{
        title: t('nb.table_values'),
        columns: [
          { head: 'x', cell: (x) => x },
          { head: 'u(x)', cell: (x) => polyValue(solution, x), strong: true, digits: 8 },
          { head: 'u′(x)', cell: (x) => polyValue(derivative, x), digits: 8 },
        ],
        rows,
      }}
    />
  );
}
