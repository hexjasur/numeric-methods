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

/** Form on the left, solution on the right. */
export function Workbench<Input extends object, Output>({
  calc,
  title,
  form,
  wide = false,
  children,
}: {
  calc: Calculator<Input, Output>;
  title: string;
  form: ReactNode;
  wide?: boolean;
  children: (input: Input, result: Output) => ReactNode;
}) {
  const { solved, error, resultRef } = calc;
  const { t } = useI18n();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    calc.run(calc.input);
  };
  return (
    <div
      className={
        wide
          ? 'grid gap-[18px]'
          : 'grid grid-cols-1 items-start gap-[18px] lg:grid-cols-[minmax(300px,.8fr)_minmax(0,1.4fr)]'
      }
    >
      <SharedNote />
      <div
        className={
          wide
            ? 'mx-auto w-full min-w-0 max-w-3xl'
            : 'min-w-0 lg:sticky lg:top-[88px] lg:max-h-[calc(100dvh-104px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1'
        }
      >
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
 * Frame of every calculator: strip, title, method map, form on the left, solution on the
 * right. Texts come from the dictionary namespace of the method; `map` holds formulas
 * that replace the text of a map step.
 */
export function MethodPage<Input extends object, Output>({
  id,
  calc,
  map = [],
  form,
  wide = false,
  children,
}: {
  id: MethodId;
  calc: Calculator<Input, Output>;
  map?: Array<string | null>;
  form: ReactNode;
  /** Form above the solution instead of beside it, for problems with many fields. */
  wide?: boolean;
  /** Draws a solved problem. */
  children: (input: Input, result: Output) => ReactNode;
}) {
  const { t } = useI18n();
  const { ns, key, number, category, formula, testing } = methodById(id);
  const copy = (name: string) => t(`${ns}.${name}`);

  return (
    <div className="mx-auto max-w-[1180px] pb-12">
      <PsStrip eyebrow={`${number} / ${METHODS.length}`} id={t(`dashboard.cat_${category}`)} name={t(`nav.${key}`)} />
      {testing && (
        <p className="mt-3 flex items-center gap-2.5 text-[13.5px] text-muted">
          <TestBadge /> {t('nb.testing_note')}
        </p>
      )}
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
      <Workbench calc={calc} title={copy('panel_input')} form={form} wide={wide}>
        {children}
      </Workbench>
    </div>
  );
}
