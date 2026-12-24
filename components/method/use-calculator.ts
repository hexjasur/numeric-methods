'use client';

import { useState } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { useScrollToResult } from '@/components/ui/use-scroll-to-result';
import { describeError } from '@/lib/errors';

type TextKeys<Input> = {
  [Key in keyof Input]: Input[Key] extends string ? Key : never;
}[keyof Input];

interface Run<Input, Output> {
  /** The input that produced the output; the form may have changed since. */
  input: Input;
  output: Output | null;
  cause: unknown;
}

/**
 * State of a calculator page: the form, the last run and its answer or error. The error
 * is translated while rendering, so it follows a change of language.
 */
export function useCalculator<Input extends object, Output>(
  solve: (input: Input) => Output,
  initial: Input,
) {
  const { t } = useI18n();
  const [input, setInput] = useState(initial);
  const [state, setState] = useState<Run<Input, Output> | null>(null);
  const resultRef = useScrollToResult(state);

  const run = (values: Input) => {
    setInput(values);
    try {
      setState({ input: values, output: solve(values), cause: null });
    } catch (cause) {
      setState({ input: values, output: null, cause });
    }
  };
  const change = (values: Partial<Input>) => setInput((current) => ({ ...current, ...values }));

  return {
    input,
    change,
    /** Fills the form without solving. */
    fill: setInput,
    /** Value and handler of one text field. */
    field: (key: TextKeys<Input>) => ({
      value: input[key] as string,
      onChange: (value: string) => change({ [key]: value } as unknown as Partial<Input>),
    }),
    run,
    solved: state && state.output !== null ? { input: state.input, result: state.output } : null,
    error: state?.cause ? describeError(state.cause, t, 'errors.general') : '',
    resultRef,
  };
}

export type Calculator<Input extends object, Output> = ReturnType<
  typeof useCalculator<Input, Output>
>;
