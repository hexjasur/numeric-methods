'use client';

import { useMemo } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { BoundaryFields, CountPicker } from '@/components/method/boundary-fields';
import { Examples, Field } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { Chart, sampleCurve, type Series } from '@/components/ui/chart';
import { Tex } from '@/components/ui/tex';
import { Segmented } from '@/components/ui/segmented';
import type { BoundaryInput } from '@/lib/boundary';
import { formatTrimmed } from '@/lib/format';
import { legendreBasis, solveGalerkin, type GalerkinResult } from '@/lib/galerkin';
import { galerkinNotebook } from '@/lib/notebook/boundary';
import { joinSigned, num, polynomialTex } from '@/lib/tex';

const BASIS_KINDS = ['auto', 'legendre', 'template'] as const;
type BasisKind = (typeof BASIS_KINDS)[number];
const COUNTS = [1, 2, 3, 4, 5, 6];

interface Input extends BoundaryInput {
  phi0: string;
  /** φᵢ(x) written with i, e.g. sin(i*x) */
  template: string;
  kind: BasisKind;
  count: number;
  robin: boolean;
  /** Blackboard variant: the basis need not vanish at the ends. */
  freeEnds: boolean;
}

const EMPTY: Input = {
  a2: '', a1: '', a0: '', f: '', a: '', b: '',
  alpha0: '1', alpha1: '0', alphaValue: '', beta0: '1', beta1: '0', betaValue: '',
  phi0: '', template: '', kind: 'auto', count: 2, robin: false, freeEnds: false,
};

const EXAMPLES: Input[] = [
  { ...EMPTY, a2: '1', a0: '-1', f: '2*x', a: '0', b: '1', alphaValue: '0', betaValue: '0' },
  {
    ...EMPTY, a2: '1', a1: '-cos(x)', a0: 'sin(x)', f: 'sin(x)', a: '0', b: 'pi',
    alphaValue: '1', betaValue: '2', kind: 'template', template: 'sin(i*x)',
  },
];

function basisOf({ kind, template, count, a, b }: Input): string[] {
  if (kind === 'legendre') return legendreBasis(a, b, count);
  if (kind === 'auto' || !template.trim()) return [];
  return Array.from({ length: count }, (_, k) =>
    // sin(1*x) is written as sin(x)
    template.replace(/\bi\s*\*\s*/g, k === 0 ? '' : `${k + 1}*`).replace(/\bi\b/g, String(k + 1)),
  );
}

/** The simple form asks only for u(a) and u(b). */
const complete = (input: Input): Input =>
  input.robin ? input : { ...input, alpha0: '1', alpha1: '0', beta0: '1', beta1: '0' };

const solve = (input: Input) =>
  solveGalerkin({
    ...input,
    basis: basisOf(input),
    autoCount: input.count,
    allowNonHomogeneousBasis: input.freeEnds,
  });

const accepts = ({ kind, count }: Input) => BASIS_KINDS.includes(kind) && COUNTS.includes(count);

export function GalerkinMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solve, EMPTY, { prepare: complete, accepts });
  const { input } = calc;
  const toggle = (key: 'robin' | 'freeEnds', label: string) => (
    <label className="mb-3 flex items-start gap-2.5 text-[14px] leading-relaxed text-muted">
      <input
        type="checkbox"
        checked={input[key]}
        onChange={(event) => calc.change({ [key]: event.target.checked })}
        className="mt-1 size-4 accent-[var(--brand)]"
      />
      {label}
    </label>
  );
  return (
    <MethodPage
      id="galerkin"
      calc={calc}
      wide
      map={[
        String.raw`u\approx\varphi_0+\sum c_i\varphi_i`,
        String.raw`a_{ki}=\int\varphi_kL(\varphi_i)\,dx`,
        String.raw`\sum a_{ki}c_i=b_k`,
      ]}
      form={
        <>
          <Examples items={EXAMPLES} label={(_, i) => t('nb.example_n', { n: i + 1 })} onPick={calc.run} />
          <BoundaryFields calc={calc} robin={input.robin}>
            {toggle('robin', t('galerkin.advanced'))}
            <CountPicker
              label={t('collocation.basis_count').replace('2', '1')}
              value={input.count}
              options={COUNTS}
              onChange={(count) => calc.change({ count })}
            />
            <div className="mb-4">
              <Segmented
                label={t('nb.basis')}
                value={input.kind}
                onChange={(kind) => calc.change({ kind })}
                options={BASIS_KINDS.map((value) => ({
                  value,
                  label: t(`galerkin.basis_${value}`),
                }))}
              />
              <p className="mt-2 text-[13.5px] text-muted">{t(`galerkin.basis_${input.kind}_hint`)}</p>
            </div>
            {input.kind === 'template' && (
              <Field className="mb-4" label="φᵢ(x)" placeholder="sin(i*x)" {...calc.field('template')} />
            )}
            <Field className="mb-4" label={t('galerkin.phi0_label')} {...calc.field('phi0')} />
            {toggle('freeEnds', t('galerkin.board_label'))}
          </BoundaryFields>
        </>
      }
    >
      {(solved, result) => <Result input={solved} result={result} />}
    </MethodPage>
  );
}

function Result({ input, result }: { input: Input; result: GalerkinResult }) {
  const { t } = useI18n();
  const { conditions, solution, system, phi0, basis, u, residual } = result;
  const steps = useMemo(
    () => galerkinNotebook({ ...input, basis: basisOf(input) }, result, t),
    [input, result, t],
  );
  const series = useMemo((): Series[] => {
    const curve = (f: (x: number) => number) => sampleCurve(f, conditions.a, conditions.b, 160);
    return [
      { label: 'u(x)', color: 1, points: curve(u) },
      { label: 'R(x) = L(u) − f', color: 2, dashed: true, points: curve(residual) },
    ];
  }, [u, residual, conditions]);
  const formula = solution
    ? polynomialTex(solution)
    : joinSigned([
        phi0.tex === '0' ? '' : phi0.tex,
        ...basis.map(
          (fn, i) => `${num(system.x[i])}\\,${fn.atomic ? fn.tex : `\\left(${fn.tex}\\right)`}`,
        ),
      ]);
  const rows = Array.from({ length: 11 }, (_, k) => conditions.a + ((conditions.b - conditions.a) * k) / 10);
  return (
    <Solution
      answer={{ label: t('nb.approx_solution'), value: <Tex tex={`u(x)\\approx ${formula}`} /> }}
      stats={[
        ...system.x.map((value, i) => ({ label: `c${i + 1}`, value: formatTrimmed(value) })),
        { label: 'max |R(x)|', value: formatTrimmed(result.residualMax, 4) },
      ]}
      summary={`${t('nav.galerkin')}: u(x) ≈ ${formula}`}
      fileName="galerkin"
      notes={input.freeEnds ? [t('galerkin.board_notice')] : []}
      steps={steps}
      chartTitle={t('nb.chart_solution')}
      chart={<Chart series={series} label={t('nb.chart_solution')} />}
      table={{
        title: t('nb.table_values'),
        columns: [
          { head: 'x', cell: (x) => x },
          { head: 'u(x)', cell: u, strong: true, digits: 8 },
          { head: 'R(x)', cell: residual, digits: 8 },
        ],
        rows,
      }}
    />
  );
}
