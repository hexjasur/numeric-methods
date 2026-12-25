'use client';

import { useCallback } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, Field, FieldGrid, Preview } from '@/components/method/fields';
import { LayersResult } from '@/components/method/layers-result';
import { MethodPage } from '@/components/method/method-page';
import { useCalculator } from '@/components/method/use-calculator';
import { formatTrimmed } from '@/lib/format';
import { waveNotebook, type Scheme } from '@/lib/notebook/pde';
import { fieldTerm } from '@/lib/tex';
import {
  EMPTY_WAVE_INPUT,
  solveWave,
  WAVE_PRESETS,
  type WaveInput,
  type WaveResult,
} from '@/lib/wave-equation';

const problemTex = ({ c, f, a, b, phi1, phi2, left, right }: WaveInput) => {
  const speed = fieldTerm(c, 'c').tex;
  return `\\begin{cases} u_{tt} = ${speed === '1' ? '' : `${speed}^2\\,`}u_{xx} + ${fieldTerm(f, 'f(x,t)').tex} \\\\ u(x,0) = ${fieldTerm(phi1, '\\varphi_1(x)').tex},\\; u_t(x,0) = ${fieldTerm(phi2, '\\varphi_2(x)').tex} \\\\ u(${fieldTerm(a, 'a').tex},t) = ${fieldTerm(left, '\\psi_1(t)').tex},\\; u(${fieldTerm(b, 'b').tex},t) = ${fieldTerm(right, '\\psi_2(t)').tex}\\end{cases}`;
};

export function WaveEquationMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solveWave, EMPTY_WAVE_INPUT, { linked: false });
  return (
    <MethodPage
      id="wave"
      calc={calc}
      wide
      map={[String.raw`u_i^1=u_i^0+\tau\varphi_2(x_i)`, String.raw`u_i^{j+1}=2u_i^j-u_i^{j-1}+\sigma^2\delta^2u_i^j+\tau^2f_i^j`, String.raw`\sigma=\frac{c\tau}{h}\le 1`]}
      form={
        <>
          <Examples items={WAVE_PRESETS} label={(item) => t(`wave.preset_${item.id}`)} onPick={(item) => calc.run(item.input)} />
          <Preview tex={problemTex(calc.input)} />
          <FieldGrid columns={3}>
            <Field label="c" placeholder="1" {...calc.field('c')} />
            <Field label="a" placeholder="0" {...calc.field('a')} />
            <Field label="b" placeholder="1" {...calc.field('b')} />
            <Field label="T" placeholder="1" {...calc.field('T')} />
            <Field label="n" hint="h = (b − a)/n" placeholder="6" {...calc.field('n')} />
            <Field label="m" hint="τ = T/m" placeholder="10" {...calc.field('m')} />
          </FieldGrid>
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <Field label="u(x, 0) = φ₁" placeholder="sin(pi*x)" {...calc.field('phi1')} />
            <Field label="u_t(x, 0) = φ₂" placeholder="0" {...calc.field('phi2')} />
            <Field label="u(a, t) = ψ₁" placeholder="0" {...calc.field('left')} />
            <Field label="u(b, t) = ψ₂" placeholder="0" {...calc.field('right')} />
            <Field label="f(x, t)" placeholder="0" {...calc.field('f')} />
            <Field label={t('nb.f_exact_optional')} hint="u(x, t)" {...calc.field('exact')} />
          </div>
        </>
      }
    >
      {(input, result) => <Result input={input} result={result} />}
    </MethodPage>
  );
}

function Result({ input, result }: { input: WaveInput; result: WaveResult }) {
  const { t } = useI18n();
  const build = useCallback((scheme: Scheme) => waveNotebook(input, result, scheme, t), [input, result, t]);
  const { sigma, stable, cornerGaps } = result;
  const gap = Math.max(Math.abs(cornerGaps.left), Math.abs(cornerGaps.right)) > 1e-9;
  return (
    <LayersResult
      result={result}
      build={build}
      title={t('nav.wave')}
      stable={stable}
      fileName="wave"
      stats={[{ label: 'σ = cτ/h', value: formatTrimmed(sigma, 4) }]}
      notes={[
        ...(stable ? [] : [t('nb.wave_unstable', { r: formatTrimmed(sigma, 4) })]),
        ...(gap ? [t('nb.corner_gap')] : []),
      ]}
    />
  );
}
