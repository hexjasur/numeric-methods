'use client';

import { useState, type ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Field, FieldGrid, Preview } from '@/components/method/fields';
import type { Calculator } from '@/components/method/use-calculator';
import { Segmented } from '@/components/ui/segmented';
import {
  CONDITION_COEFFICIENTS,
  conditionKind,
  type BoundaryInput,
  type ConditionKind,
} from '@/lib/boundary';
import { coefficientOf, fieldTerm, joinSigned, operatorLhsTex } from '@/lib/tex';

/** Coefficients of a₂u″ + a₁u′ + a₀u = f and its two boundary conditions. */
export function BoundaryFields<Input extends BoundaryInput, Output>({
  calc,
  robin,
  children,
}: {
  calc: Calculator<Input, Output>;
  /** Lets each end fix u, u′ or both; otherwise only u(a) and u(b) are asked. */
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
          <ConditionFields
            title={t('nb.condition_at', { point: 'x = a' })}
            at="a"
            symbols={['α₀', 'α₁', 'A']}
            fields={[field('alpha0'), field('alpha1'), field('alphaValue')]}
            onCoefficients={([alpha0, alpha1]) => calc.change({ alpha0, alpha1 } as Partial<Input>)}
          />
          <ConditionFields
            title={t('nb.condition_at', { point: 'x = b' })}
            at="b"
            symbols={['β₀', 'β₁', 'B']}
            fields={[field('beta0'), field('beta1'), field('betaValue')]}
            onCoefficients={([beta0, beta1]) => calc.change({ beta0, beta1 } as Partial<Input>)}
          />
        </>
      )}
      {children}
    </>
  );
}

interface FieldState {
  value: string;
  onChange: (value: string) => void;
}

/** Condition at one end. The coefficients are asked only when u and u′ are combined. */
function ConditionFields({
  title,
  at,
  symbols: [symbol0, symbol1, symbolValue],
  fields: [c0, c1, known],
  onCoefficients,
}: {
  title: string;
  at: 'a' | 'b';
  symbols: [string, string, string];
  fields: [FieldState, FieldState, FieldState];
  onCoefficients: (pair: readonly [string, string]) => void;
}) {
  const { t } = useI18n();
  // Keeps the coefficient fields open while 1 and 0 are being typed into them
  const [mixed, setMixed] = useState(false);
  const kind = mixed ? 'mixed' : conditionKind(c0.value, c1.value);
  const names = { value: `u(${at})`, derivative: `u′(${at})` };
  const coefficient = ({ value, onChange }: FieldState): FieldState => ({
    value,
    onChange: (next) => {
      setMixed(true);
      onChange(next);
    },
  });
  const choose = (next: ConditionKind) => {
    setMixed(next === 'mixed');
    if (next !== 'mixed') onCoefficients(CONDITION_COEFFICIENTS[next]);
  };
  return (
    <div className="mb-4 rounded-lg border border-line p-3 sm:p-4">
      <span className="mb-2 block text-[13.5px] font-semibold">{title}</span>
      <Segmented<ConditionKind>
        label={title}
        value={kind}
        onChange={choose}
        options={[
          { value: 'value', label: names.value },
          { value: 'derivative', label: names.derivative },
          { value: 'mixed', label: t('nb.condition_mixed') },
        ]}
      />
      {kind === 'mixed' ? (
        <>
          <p className="my-3 text-[13.5px] text-muted">
            {t('nb.condition_mixed_hint', {
              formula: `${symbol0}·${names.value} + ${symbol1}·${names.derivative} = ${symbolValue}`,
              value: symbolValue,
            })}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label={symbol0} hint={names.value} {...coefficient(c0)} />
            <Field label={symbol1} hint={names.derivative} {...coefficient(c1)} />
            <Field className="col-span-2 sm:col-span-1" label={symbolValue} {...known} />
          </div>
        </>
      ) : (
        <Field className="mt-3" label={`${names[kind]} =`} placeholder="0" {...known} />
      )}
    </div>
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
