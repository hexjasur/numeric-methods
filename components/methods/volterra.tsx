'use client';

import { useI18n } from '@/components/i18n-provider';
import { Examples, Field, FieldGrid, Preview } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { SuccessiveResult } from '@/components/method/successive-result';
import { useCalculator } from '@/components/method/use-calculator';
import { integralEquationPreview } from '@/lib/tex';
import { EMPTY_VOLTERRA_INPUT, solveVolterra, VOLTERRA_PRESETS } from '@/lib/volterra';

export function VolterraMethod() {
  const { t } = useI18n();
  const calc = useCalculator(solveVolterra, EMPTY_VOLTERRA_INPUT);
  return (
    <MethodPage
      id="volterra"
      calc={calc}
      map={[
        null,
        String.raw`u_k=f+\lambda\int_a^xK\,u_{k-1}\,ds`,
        String.raw`\max|u_k-u_{k-1}|<\varepsilon`,
      ]}
      form={
        <>
          <Examples items={VOLTERRA_PRESETS} label={({ task }) => t('volterra.preset', { n: task })} onPick={({ input }) => calc.run(input)} />
          <Preview tex={integralEquationPreview({ ...calc.input, b: 'x' })} />
          <div className="mb-4 grid items-end gap-3 sm:grid-cols-2">
            <Field label={t('nb.f_free')} placeholder="1" {...calc.field('f')} />
            <Field label={t('nb.f_kernel')} placeholder="x - s" {...calc.field('kernel')} />
          </div>
          <FieldGrid columns={4}>
            <Field label={t('nb.f_lambda')} placeholder="-1" {...calc.field('lambda')} />
            <Field label={t('nb.f_int_a')} placeholder="0" {...calc.field('a')} />
            <Field label={t('nb.f_view_b')} placeholder="1" {...calc.field('b')} />
            <Field label={t('nb.f_eps')} placeholder="0.001" {...calc.field('epsilon')} />
          </FieldGrid>
          <div className="mb-4 grid items-end gap-3 sm:grid-cols-2">
            <Field label={t('nb.f_u0')} hint={t('nb.f_u0_hint')} placeholder="0" {...calc.field('u0')} />
            <Field label={t('nb.f_exact_u')} {...calc.field('exact')} />
          </div>
        </>
      }
    >
      {(input, result) => <SuccessiveResult input={input} result={result} title={t('nav.volterra')} />}
    </MethodPage>
  );
}
