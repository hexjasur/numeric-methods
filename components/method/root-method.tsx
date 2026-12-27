'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, ExpressionField, Field, FieldGrid } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { useCalculator, type Calculator } from '@/components/method/use-calculator';
import type { RootInput } from '@/lib/root-problem';

/** Fields of f(x) = 0 on [a, b]. */
export function RootFields({
  calc,
  examples,
}: {
  calc: Calculator<RootInput, unknown>;
  examples: RootInput[];
}) {
  const { t } = useI18n();
  return (
    <>
      <Examples items={examples} label={(item) => item.expression} onPick={calc.run} />
      <ExpressionField label={t('nb.f_x')} symbol="f(x)" {...calc.field('expression')} />
      <FieldGrid columns={3}>
        <Field label={t('nb.f_a')} {...calc.field('a')} />
        <Field label={t('nb.f_b')} {...calc.field('b')} />
        <Field className="col-span-2 sm:col-span-1" label={t('nb.f_eps')} hint="0.01, 1e-6" {...calc.field('epsilon')} />
      </FieldGrid>
    </>
  );
}

/** Page of a method that looks for one root. */
export function RootMethod<Result>({
  id,
  solve,
  examples,
  map,
  children,
}: {
  id: 'bisection' | 'chord' | 'newton' | 'iteration';
  solve: (input: RootInput) => Result;
  /** The first one fills the form. */
  examples: RootInput[];
  map: Array<string | null>;
  children: (input: RootInput, result: Result) => ReactNode;
}) {
  const calc = useCalculator(solve, examples[0]);
  return (
    <MethodPage
      id={id}
      calc={calc}
      map={map}
      form={<RootFields calc={calc} examples={examples} />}
    >
      {children}
    </MethodPage>
  );
}
