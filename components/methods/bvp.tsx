'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, Field, FieldGrid, Preview } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { Chart, type Series } from '@/components/ui/chart';
import { TOOL_BUTTON } from '@/components/ui/copy-button';
import { useToast } from '@/components/ui/toast';
import { solveBvp, type BvpInput, type BvpResult } from '@/lib/bvp-finite-difference';
import { describeError } from '@/lib/errors';
import { formatTrimmed } from '@/lib/format';
import { bvpNotebook } from '@/lib/notebook/linear';
import { parseBvpProblem } from '@/lib/parse-bvp-problem';
import { fieldTerm, operatorLhsTex } from '@/lib/tex';

const INITIAL: BvpInput = {
  p: '0', q: '0', f: '0', a: '0', b: '1', h: '0.25', intervals: '4',
  m0: '1', m1: '0', m2: '0', g0: '1', g1: '0', g2: '1',
};
interface ProblemText {
  equation: string;
  left: string;
  right: string;
}
const EXAMPLES: ProblemText[] = [
  { equation: "y'' - 2(1 + x^2)y = 0", left: 'y(0) = 0', right: 'y(0.8) = 3.5' },
  { equation: "y'' - x y' + 2x y = 0.8", left: "y(1.2) - 0.5 y'(1.2) = 1", right: "y'(1.6) = 2" },
];

const toInput = ({ equation, left, right }: ProblemText, current: BvpInput) =>
  parseBvpProblem([equation, left, right].join('\n'), current);

function problemTex({ p, q, f }: BvpInput): string {
  const term = (source: string) => fieldTerm(source, '0');
  return `${operatorLhsTex({ tex: '1', atomic: true }, term(p), term(q), 'y')} = ${term(f).tex}`;
}

export function BvpFiniteDifferenceMethod() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const calc = useCalculator(solveBvp, INITIAL);
  const [text, setText] = useState<ProblemText>({ equation: '', left: '', right: '' });

  const read = (problem: ProblemText, solveNow: boolean) => {
    setText(problem);
    try {
      const input = toInput(problem, calc.input);
      if (solveNow) calc.run(input);
      else calc.fill(input);
    } catch (cause) {
      showToast('error', describeError(cause, t, 'bvp.err_equation'));
    }
  };
  const textField = (key: keyof ProblemText) => ({
    value: text[key],
    onChange: (value: string) => setText({ ...text, [key]: value }),
  });

  return (
    <MethodPage
      id="bvp"
      calc={calc}
      wide
      map={[
        String.raw`y''\approx\frac{y_{i+1}-2y_i+y_{i-1}}{h^2}`,
        String.raw`u_i=-\frac{c_i}{m_i},\;v_i=\frac{d_i-a_iv_{i-1}}{m_i}`,
        'y_i=u_iy_{i+1}+v_i',
      ]}
      form={
        <>
          <Examples items={EXAMPLES} label={(item) => item.equation} onPick={(item) => read(item, true)} />
          <div className="mb-5 grid gap-3 rounded-lg border border-line p-3 sm:p-4">
            <Field label={t('bvp.full_problem_label')} placeholder={EXAMPLES[1].equation} {...textField('equation')} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="x = a" placeholder={EXAMPLES[1].left} {...textField('left')} />
              <Field label="x = b" placeholder={EXAMPLES[1].right} {...textField('right')} />
            </div>
            <button type="button" className={`justify-self-start ${TOOL_BUTTON}`} onClick={() => read(text, false)}>
              {t('bvp.parse_button')}
            </button>
          </div>
          <Preview tex={problemTex(calc.input)} />
          <FieldGrid columns={3}>
            <Field label="P(x)" {...calc.field('p')} />
            <Field label="Q(x)" {...calc.field('q')} />
            <Field label="f(x)" {...calc.field('f')} />
            <Field label="a" {...calc.field('a')} />
            <Field label="b" {...calc.field('b')} />
            <Field label={t('nb.f_n')} {...calc.field('intervals')} />
          </FieldGrid>
          <Preview tex={String.raw`m_0\,y(a)+m_1\,y'(a)=m_2,\qquad g_0\,y(b)+g_1\,y'(b)=g_2`} />
          <FieldGrid columns={3}>
            <Field label="m₀" {...calc.field('m0')} />
            <Field label="m₁" {...calc.field('m1')} />
            <Field label="m₂" {...calc.field('m2')} />
            <Field label="g₀" {...calc.field('g0')} />
            <Field label="g₁" {...calc.field('g1')} />
            <Field label="g₂" {...calc.field('g2')} />
          </FieldGrid>
        </>
      }
    >
      {(input, result) => <Result input={input} result={result} />}
    </MethodPage>
  );
}

function Result({ input, result }: { input: BvpInput; result: BvpResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => bvpNotebook(input, result, t), [input, result, t]);
  const series = useMemo(
    (): Series[] => [{ label: 'y(x)', color: 1, dots: true, points: result.rows.map((row) => [row.at, row.x]) }],
    [result],
  );
  const middle = result.rows[Math.floor(result.n / 2)];
  const value = `y(${formatTrimmed(middle.at)}) ≈ ${formatTrimmed(middle.x)}`;
  return (
    <Solution
      answer={{ label: t('nb.middle_value'), value }}
      stats={[
        { label: 'h', value: formatTrimmed(result.h) },
        { label: 'n', value: result.n },
        { label: t('nb.residual'), value: result.maxResidual.toExponential(2) },
      ]}
      summary={`${t('nav.bvp')}: ${result.rows.map((row) => `y(${formatTrimmed(row.at)}) ≈ ${formatTrimmed(row.x)}`).join('; ')}`}
      fileName="bvp"
      steps={steps}
      chartTitle={t('nb.chart_ode')}
      chart={<Chart series={series} label={t('nb.chart_ode')} />}
      table={{
        title: t('nb.table_sweep'),
        columns: [
          { head: 'i', cell: (row) => row.i },
          { head: 'xᵢ', tex: 'x_i', cell: (row) => row.at },
          { head: 'aᵢ', tex: 'a_i', cell: (row) => row.a },
          { head: 'bᵢ', tex: 'b_i', cell: (row) => row.b },
          { head: 'cᵢ', tex: 'c_i', cell: (row) => row.c },
          { head: 'dᵢ', tex: 'd_i', cell: (row) => row.d },
          { head: 'uᵢ', tex: 'u_i', cell: (row) => row.u },
          { head: 'vᵢ', tex: 'v_i', cell: (row) => row.v },
          { head: 'yᵢ', tex: 'y_i', cell: (row) => row.x, strong: true },
        ],
        rows: result.rows,
      }}
    />
  );
}
