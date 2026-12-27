'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Examples, ExpressionField, Field, FieldGrid } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { useCalculator, type Calculator } from '@/components/method/use-calculator';
import { findExactSolution, type ExactSolution } from '@/lib/exact-ode';
import { parseOde, type OdeInput, type OdeProblem } from '@/lib/ode';
import { fieldTerm } from '@/lib/tex';

export const ODES: OdeInput[] = [
  { expression: 'x - 2*y', x0: '-1', xEnd: '2', y0: '1', h: '0.6' },
  { expression: 'x^2 + y', x0: '0', xEnd: '1', y0: '1', h: '0.1' },
  { expression: 'x*y', x0: '0', xEnd: '1', y0: '1', h: '0.1' },
  { expression: 'sin(x) + y', x0: '0', xEnd: '1', y0: '0', h: '0.1' },
];

export interface OdeAnswer<Row> {
  problem: OdeProblem;
  exact: ExactSolution;
  rows: Row[];
}

/** Fields of the Cauchy problem. */
export function OdeFields({ calc }: { calc: Calculator<OdeInput, unknown> }) {
  const { t } = useI18n();
  const { expression, x0, y0 } = calc.input;
  return (
    <>
      <Examples items={ODES} label={(item) => `y′ = ${item.expression}`} onPick={calc.run} />
      <ExpressionField
        label={t('nb.f_xy')}
        symbol="y'"
        preview={`y' = ${fieldTerm(expression, 'f(x,y)').tex},\\quad y(${fieldTerm(x0, 'x_0').tex}) = ${fieldTerm(y0, 'y_0').tex}`}
        {...calc.field('expression')}
      />
      <FieldGrid columns={4}>
        <Field label="x₀" hint={t('nb.f_a')} {...calc.field('x0')} />
        <Field label="b" hint={t('nb.f_b')} {...calc.field('xEnd')} />
        <Field label="y₀" hint="y(x₀)" {...calc.field('y0')} />
        <Field label="h" hint={t('nb.f_h')} {...calc.field('h')} />
      </FieldGrid>
    </>
  );
}

/** Page of Euler, Runge–Kutta and Adams. */
export function OdePage<Row>({
  id,
  solve,
  map,
  initial = ODES[0],
  children,
}: {
  id: 'euler' | 'runge-kutta' | 'adams-predictor';
  solve: (problem: OdeProblem) => Row[];
  map: Array<string | null>;
  initial?: OdeInput;
  children: (input: OdeInput, answer: OdeAnswer<Row>) => ReactNode;
}) {
  const calc = useCalculator((input: OdeInput): OdeAnswer<Row> => {
    const problem = parseOde(input);
    return {
      problem,
      rows: solve(problem),
      exact: findExactSolution(problem.formula, problem.x0, problem.y0),
    };
  }, initial);
  return (
    <MethodPage
      id={id}
      calc={calc}
      map={map}
      form={<OdeFields calc={calc} />}
    >
      {children}
    </MethodPage>
  );
}
