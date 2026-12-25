'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, ExpressionField, Field, FieldGrid } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { useCalculator } from '@/components/method/use-calculator';

export interface RootInput {
  expression: string;
  a: string;
  b: string;
  epsilon: string;
}

/** Form of f(x) = 0 on [a, b], shared by the methods that look for one root. */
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
  const { t } = useI18n();
  const calc = useCalculator(solve, examples[0]);
  return (
    <MethodPage
      id={id}
      calc={calc}
      map={map}
      form={
        <>
          <Examples items={examples} label={(item) => item.expression} onPick={calc.run} />
          <ExpressionField label={t('nb.f_x')} symbol="f(x)" {...calc.field('expression')} />
          <FieldGrid>
            <Field label={t('nb.f_a')} {...calc.field('a')} />
            <Field label={t('nb.f_b')} {...calc.field('b')} />
          </FieldGrid>
          <Field className="mb-4" label={t('nb.f_eps')} hint="0.01, 1e-6" {...calc.field('epsilon')} />
        </>
      }
    >
      {children}
    </MethodPage>
  );
}
