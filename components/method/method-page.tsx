'use client';

import type { FormEvent, ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { Placeholder } from '@/components/method/results';
import { TestBadge } from '@/components/method/test-badge';
import type { Calculator } from '@/components/method/use-calculator';
import { PsHero, PsMap, PsPanel, PsPanelHead, PsStrip } from '@/components/ui/print-stream';
import { ShareExample, SharedNote } from '@/components/ui/share-example';
import { Tex } from '@/components/ui/tex';
import { METHODS, methodById, type MethodId } from '@/lib/methods';

/** Form above the solution, so no form needs a scroll area of its own. */
export function Workbench<Input extends object, Output>({
  calc,
  title,
  form,
  children,
}: {
  calc: Calculator<Input, Output>;
  title: string;
  form: ReactNode;
  children: (input: Input, result: Output) => ReactNode;
}) {
  const { solved, error, resultRef } = calc;
  const { t } = useI18n();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    calc.run(calc.input);
  };
  return (
    <div className="grid gap-[18px]">
      <SharedNote />
      <div className="mx-auto w-full min-w-0 max-w-3xl">
        <PsPanel>
          <PsPanelHead eyebrow={t('nb.input')} title={title} idx="01" />
          <form onSubmit={submit} noValidate>
            {form}
            <button
              type="submit"
              className="mt-1.5 flex w-full items-center justify-between gap-3 rounded-lg border border-ink bg-ink px-[18px] py-4 text-[15px] font-[650] text-panel transition-colors hover:border-brand hover:bg-brand hover:text-brand-ink"
            >
              {t('nb.solve')} <ArrowUpRight size={20} />
            </button>
          </form>
          <ShareExample onOpen={calc.saveLink} />
        </PsPanel>
      </div>
      <div ref={resultRef} className="grid min-w-0 scroll-mt-24 gap-[18px]">
        {solved ? (
          children(solved.input, solved.result)
        ) : (
          <Placeholder error={error} />
        )}
      </div>
    </div>
  );
}

/**
 * Frame of every calculator: strip, title, method map, form and the solution below it. Texts come from the dictionary namespace of the method; `map` holds formulas
 * that replace the text of a map step.
 */
export function MethodPage<Input extends object, Output>({
  id,
  calc,
  map = [],
  form,
  children,
}: {
  id: MethodId;
  calc: Calculator<Input, Output>;
  map?: Array<string | null>;
  form: ReactNode;
  /** Draws a solved problem. */
  children: (input: Input, result: Output) => ReactNode;
}) {
  const { t } = useI18n();
  const { ns, key, number, category, formula, testing } = methodById(id);
  const copy = (name: string) => t(`${ns}.${name}`);

  return (
    <div className="mx-auto max-w-[1180px] pb-12">
      <PsStrip eyebrow={`${number} / ${METHODS.length}`} id={t(`dashboard.cat_${category}`)} name={t(`nav.${key}`)} />
      {testing && <TestBadge className="mt-3 inline-block" />}
      <PsHero
        art={`/illustrations/methods/${id}.svg`}
        eyebrow={copy('eyebrow')}
        title={copy('title')}
        titleHighlight={copy('highlight')}
        lead={copy('lead')}
        conditionMain={<Tex tex={formula} />}
        conditionSub={copy('condition')}
      />
      <PsMap
        eyebrow={t('nb.map')}
        title={copy('map_title')}
        steps={[1, 2, 3].map((n) => ({
          n: `0${n}`,
          t: copy(`map_${n}_t`),
          s: map[n - 1] ? <Tex tex={map[n - 1] as string} /> : copy(`map_${n}_s`),
        }))}
      />
      <Workbench calc={calc} title={copy('panel_input')} form={form}>
        {children}
      </Workbench>
    </div>
  );
}
