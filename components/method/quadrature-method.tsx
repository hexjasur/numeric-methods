'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, ExpressionField, Field, FieldGrid } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { useCalculator, type Calculator } from '@/components/method/use-calculator';
import { fieldTerm } from '@/lib/tex';
import { integrand, type QuadratureInput } from '@/lib/quadrature';

export const INTEGRALS: QuadratureInput[] = [
  { expression: 'dx/sqrt(1+2*x^2)', a: '0.6', b: '1.6', n: '8' },
  { expression: 'x^2', a: '0', b: '1', n: '4' },
  { expression: 'sin(x)', a: '0', b: 'pi', n: '6' },
];

/** Live preview of the integral that is being typed. */
function integralTex({ expression, a, b }: QuadratureInput): string {
  const bound = (value: string, fallback: string) => fieldTerm(value, fallback).tex;
  return `\\int_{${bound(a, 'a')}}^{${bound(b, 'b')}} ${fieldTerm(integrand(expression), 'f(x)').tex}\\,dx`;
}

/** Fields of a definite integral. */
export function QuadratureFields({
  calc,
  even = false,
}: {
  calc: Calculator<QuadratureInput, unknown>;
  even?: boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      <Examples
        items={INTEGRALS}
        label={(item) => `∫ ${item.expression.replace(/^dx/, '1')}`}
        onPick={calc.run}
      />
      <ExpressionField
        label={t('nb.f_x')}
        symbol="f(x)"
        preview={integralTex(calc.input)}
        {...calc.field('expression')}
      />
      <FieldGrid columns={3}>
        <Field label={t('nb.f_a')} {...calc.field('a')} />
        <Field label={t('nb.f_b')} {...calc.field('b')} />
        <Field className="col-span-2 sm:col-span-1" label={t(even ? 'nb.f_n_even' : 'nb.f_n')} {...calc.field('n')} />
      </FieldGrid>
    </>
  );
}

/** Page of one of the three integration rules. */
export function QuadratureMethod<Result>({
  id,
  solve,
  map,
  children,
}: {
  id: 'rectangles' | 'trapezoid' | 'simpson';
  solve: (input: QuadratureInput) => Result;
  map: Array<string | null>;
  children: (input: QuadratureInput, result: Result) => ReactNode;
}) {
  const calc = useCalculator(solve, INTEGRALS[0]);
  return (
    <MethodPage
      id={id}
      calc={calc}
      map={map}
      form={<QuadratureFields calc={calc} even={id === 'simpson'} />}
    >
      {children}
    </MethodPage>
  );
}
