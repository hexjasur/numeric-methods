'use client';

import { useCallback } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, Field, FieldGrid, Preview } from '@/components/method/fields';
import { LayersResult } from '@/components/method/layers-result';
import { MethodPage } from '@/components/method/method-page';
import { useCalculator } from '@/components/method/use-calculator';
import { formatTrimmed } from '@/lib/format';
import {
  EMPTY_HEAT_INPUT,
  HEAT_PRESETS,
  solveHeat,
  type HeatInput,
  type HeatResult,
} from '@/lib/heat-equation';
import { heatNotebook, type Scheme } from '@/lib/notebook/pde';
import { coefficientOf, fieldTerm } from '@/lib/tex';

const problemTex = ({ c2, f, a, b, u0, left, right }: HeatInput) =>
  `\\begin{cases} u_t = ${coefficientOf(fieldTerm(c2, 'c^2'), 'u_{xx}')} + ${fieldTerm(f, 'f(x,t)').tex} \\\\ u(x,0) = ${fieldTerm(u0, 'u_0(x)').tex} \\\\ u(${fieldTerm(a, 'a').tex},t) = ${fieldTerm(left, '\\dots').tex},\\; u(${fieldTerm(b, 'b').tex},t) = ${fieldTerm(right, '\\dots').tex}\\end{cases}`;

export function HeatEquationMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solveHeat, EMPTY_HEAT_INPUT, { linked: false });
  return (
    <MethodPage
      id="heat"
      calc={calc}
      wide
      map={[null, String.raw`u_i^{j+1}=u_i^j+r\,\delta^2u_i^j+\tau f_i^j`, String.raw`-ru_{i-1}+(1+2r)u_i-ru_{i+1}=d_i`]}
      form={
        <>
          <Examples items={HEAT_PRESETS} label={(item) => t(`heat.preset_${item.id}`)} onPick={(item) => calc.run(item.input)} />
          <Preview tex={problemTex(calc.input)} />
          <FieldGrid columns={3}>
            <Field label="c²" placeholder="1" {...calc.field('c2')} />
            <Field label="a" placeholder="0" {...calc.field('a')} />
            <Field label="b" placeholder="1" {...calc.field('b')} />
            <Field label="T" placeholder="1" {...calc.field('T')} />
            <Field label="n" hint="h = (b − a)/n" placeholder="5" {...calc.field('n')} />
            <Field label="m" hint="τ = T/m" placeholder="10" {...calc.field('m')} />
          </FieldGrid>
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <Field label="f(x, t)" placeholder="2*t - 2" {...calc.field('f')} />
            <Field label="u(x, 0)" placeholder="1 + x^2" {...calc.field('u0')} />
            <Field label="u(a, t)" placeholder="t^2" {...calc.field('left')} />
            <Field label="u(b, t)" placeholder="1 + t^2" {...calc.field('right')} />
            <Field className="sm:col-span-2" label={t('nb.f_exact_optional')} hint="u(x, t)" {...calc.field('exact')} />
          </div>
        </>
      }
    >
      {(input, result) => <Result input={input} result={result} />}
    </MethodPage>
  );
}

function Result({ input, result }: { input: HeatInput; result: HeatResult }) {
  const { t } = useI18n();
  const build = useCallback((scheme: Scheme) => heatNotebook(input, result, scheme, t), [input, result, t]);
  const { r, tauLimit, explicitStable, cornerGaps } = result;
  const gap = Math.max(Math.abs(cornerGaps.left), Math.abs(cornerGaps.right)) > 1e-9;
  return (
    <LayersResult
      result={result}
      build={build}
      title={t('nav.heat')}
      stable={explicitStable}
      fileName="heat"
      stats={[{ label: 'r = c²τ/h²', value: formatTrimmed(r, 4) }]}
      notes={[
        ...(explicitStable ? [] : [t('nb.heat_unstable', { r: formatTrimmed(r, 4), tau: formatTrimmed(tauLimit) })]),
        ...(gap ? [t('nb.corner_gap')] : []),
      ]}
    />
  );
}
