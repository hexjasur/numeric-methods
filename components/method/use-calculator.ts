'use client';

import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { useToast } from '@/components/ui/toast';
import { useScrollToResult } from '@/components/ui/use-scroll-to-result';
import { describeError } from '@/lib/errors';
import { decodeExample, writeExample } from '@/lib/example-link';

type TextKeys<Input> = {
  [Key in keyof Input]: Input[Key] extends string ? Key : never;
}[keyof Input];

interface Run<Input, Output> {
  /** The input that produced the output; the form may have changed since. */
  input: Input;
  output: Output | null;
  cause: unknown;
}

interface Options<Input> {
  /** Last change to the form values before solving. */
  prepare?: (input: Input) => Input;
  /** Keeps the example in the address, so it survives a refresh and can be shared. */
  linked?: boolean;
  /** Checks choices that come from a link; numbers and formulas are checked while solving. */
  accepts?: (input: Input) => boolean;
}

const TYPING_PAUSE_MS = 400;

/**
 * State of a calculator page: the form, the last run and its answer or error. The error
 * is translated while rendering, so it follows a change of language.
 */
export function useCalculator<Input extends object, Output>(
  solve: (input: Input) => Output,
  initial: Input,
  { prepare = (input) => input, linked = true, accepts = () => true }: Options<Input> = {},
) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [start] = useState(initial);
  const [input, setInput] = useState(start);
  const [state, setState] = useState<Run<Input, Output> | null>(null);
  const resultRef = useScrollToResult(state);

  const run = (form: Input) => {
    const values = { ...prepare(form) };
    setInput(values);
    if (linked) writeExample(values);
    try {
      setState({ input: values, output: solve(values), cause: null });
    } catch (cause) {
      setState({ input: values, output: null, cause });
    }
  };
  const change = (values: Partial<Input>) => setInput((current) => ({ ...current, ...values }));

  const openLink = useEffectEvent(() => {
    const example = decodeExample(window.location.search, start);
    if (example === null) return;
    if (example === 'damaged' || !accepts(example)) {
      showToast('error', t('share.damaged'));
      return;
    }
    const values = prepare(example);
    setInput(values);
    try {
      setState({ input: values, output: solve(values), cause: null });
    } catch {
      // The page was refreshed before the example was finished: only the form is restored
    }
  });
  useEffect(() => {
    if (!linked) return;
    // After hydration, so the first client render matches the static page
    const timer = window.setTimeout(() => openLink(), 0);
    return () => window.clearTimeout(timer);
  }, [linked]);

  useEffect(() => {
    if (!linked || input === start) return;
    const timer = window.setTimeout(() => writeExample(input), TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [linked, input, start]);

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
    linked,
    /** Puts the form into the address now, without waiting for a pause in typing. */
    saveLink: useCallback(() => writeExample(input), [input]),
  };
}

export type Calculator<Input extends object, Output> = ReturnType<
  typeof useCalculator<Input, Output>
>;
