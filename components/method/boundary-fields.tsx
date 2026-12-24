'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Field, FieldGrid, Preview } from '@/components/method/fields';
import type { Calculator } from '@/components/method/use-calculator';
import type { BoundaryInput } from '@/lib/boundary';
import { coefficientOf, fieldTerm, joinSigned, operatorLhsTex } from '@/lib/tex';

/** Coefficients of a₂u″ + a₁u′ + a₀u = f and its two boundary conditions. */
export function BoundaryFields<Input extends BoundaryInput, Output>({
  calc,
  robin,
  children,
}: {
  calc: Calculator<Input, Output>;
  /** Shows α₁ and β₁ as well; otherwise only u(a) and u(b) are asked. */
  robin: boolean;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const { input } = calc;
  const field = (key: keyof BoundaryInput) => ({
    value: input[key],
    onChange: (value: string) => calc.change({ [key]: value } as Partial<Input>),
  });
  const term = (source: string, fallback: string) => fieldTerm(source, fallback);
  const condition = (c0: string, c1: string, at: string, value: string) => {
    const point = term(at, at === input.a ? 'a' : 'b').tex;
    const left = joinSigned([
      coefficientOf(term(c0, '0'), `u(${point})`),
      coefficientOf(term(c1, '0'), `u'(${point})`),
    ]);
    return `${left} = ${term(value, '\\dots').tex}`;
  };
  return (
    <>
      <Preview
        tex={`${operatorLhsTex(term(input.a2, '1'), term(input.a1, '0'), term(input.a0, '0'))} = ${term(input.f, '0').tex}`}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="a₂(x)" hint="u″" placeholder="1" {...field('a2')} />
        <Field label="a₁(x)" hint="u′" placeholder="0" {...field('a1')} />
        <Field label="a₀(x)" hint="u" placeholder="0" {...field('a0')} />
        <Field label="f(x)" placeholder="0" {...field('f')} />
      </div>
      <FieldGrid>
        <Field label="a" placeholder="0" {...field('a')} />
        <Field label="b" placeholder="1" {...field('b')} />
        {!robin && (
          <>
            <Field label="u(a)" placeholder="0" {...field('alphaValue')} />
            <Field label="u(b)" placeholder="0" {...field('betaValue')} />
          </>
        )}
      </FieldGrid>
      {robin && (
        <>
          <Preview
            tex={`${condition(input.alpha0, input.alpha1, input.a, input.alphaValue)},\\qquad ${condition(input.beta0, input.beta1, input.b, input.betaValue)}`}
          />
          <FieldGrid columns={3}>
            <Field label="α₀" hint="u(a)" {...field('alpha0')} />
            <Field label="α₁" hint="u′(a)" {...field('alpha1')} />
            <Field label="A" {...field('alphaValue')} />
            <Field label="β₀" hint="u(b)" {...field('beta0')} />
            <Field label="β₁" hint="u′(b)" {...field('beta1')} />
            <Field label="B" {...field('betaValue')} />
          </FieldGrid>
          <p className="mb-4 text-[13.5px] text-muted">{t('nb.robin_hint')}</p>
        </>
      )}
      {children}
    </>
  );
}

/** Small choice of a whole number, e.g. the size of the basis. */
export function CountPicker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: number[];
  onChange: (value: number) => void;
}) {
  return (
    <fieldset className="mb-4">
      <legend className="mb-1.5 text-[13.5px] font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={`min-w-10 rounded-md border py-2 font-mono text-[15px] ${
              option === value
                ? 'border-brand bg-brand-soft font-bold text-brand'
                : 'border-line-2 text-muted hover:text-ink'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
