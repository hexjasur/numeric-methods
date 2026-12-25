'use client';

import { useMemo, type ReactNode } from 'react';
import { ArrowUpRight, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/components/i18n-provider';
import { Workbench } from '@/components/method/method-page';
import { OdeFields, ODES } from '@/components/method/ode-page';
import { INTEGRALS, QuadratureFields } from '@/components/method/quadrature-method';
import { RootFields } from '@/components/method/root-method';
import { useCalculator, type Calculator } from '@/components/method/use-calculator';
import { Chart, type Series } from '@/components/ui/chart';
import { PsHero, PsPanel, PsPanelHead, PsStrip } from '@/components/ui/print-stream';
import {
  compareOde,
  compareQuadrature,
  compareRoots,
  type ComparedMethod,
  type CompareTopic,
  type Comparison,
} from '@/lib/compare';
import { describeError } from '@/lib/errors';
import { formatTrimmed } from '@/lib/format';
import type { RootInput } from '@/lib/root-problem';

const TOPICS: Array<{ id: CompareTopic; href: string }> = [
  { id: 'equations', href: '/compare' },
  { id: 'quadrature', href: '/compare/integrals' },
  { id: 'odes', href: '/compare/odes' },
];
const EQUATIONS: RootInput[] = [
  { expression: 'x^3 + x - 1', a: '0', b: '1', epsilon: '1e-6' },
  { expression: 'x^2 - 2', a: '1', b: '2', epsilon: '1e-6' },
  { expression: 'exp(x) - 3*x', a: '0', b: '1', epsilon: '1e-6' },
];

// The first example of each form shows the difference between the methods well
export function CompareRoots() {
  const calc = useCalculator(compareRoots, EQUATIONS[0]);
  return <ComparePage topic="equations" calc={calc} form={<RootFields calc={calc} examples={EQUATIONS} />} />;
}
export function CompareIntegrals() {
  const calc = useCalculator(compareQuadrature, INTEGRALS[0]);
  return <ComparePage topic="quadrature" calc={calc} form={<QuadratureFields calc={calc} />} />;
}
export function CompareOdes() {
  const calc = useCalculator(compareOde, ODES[1]);
  return <ComparePage topic="odes" calc={calc} form={<OdeFields calc={calc} />} />;
}

function ComparePage<Input extends object>({
  topic,
  calc,
  form,
}: {
  topic: CompareTopic;
  calc: Calculator<Input, Comparison>;
  form: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-[1180px] pb-12">
      <PsStrip eyebrow="A / B" id={t('compare.eyebrow')} name={t(`compare.tab_${topic}`)} />
      <PsHero
        art="/illustrations/compare.svg"
        eyebrow={t('compare.eyebrow')}
        title={t('compare.title')}
        titleHighlight={t('compare.highlight')}
        lead={t('compare.lead')}
      />
      <nav aria-label={t('compare.eyebrow')} className="mb-[18px] flex flex-wrap gap-2">
        {TOPICS.map(({ id, href }) => (
          <Link
            key={id}
            href={href}
            aria-current={id === topic ? 'page' : undefined}
            className={`rounded-lg border px-4 py-2.5 text-[14.5px] font-semibold transition-colors ${
              id === topic
                ? 'border-ink bg-ink text-panel'
                : 'border-line bg-panel text-ink hover:border-brand hover:text-brand'
            }`}
          >
            {t(`compare.tab_${id}`)}
          </Link>
        ))}
      </nav>
      <Workbench calc={calc} title={t('compare.panel_input')} form={form}>
        {(_, result) => <Results topic={topic} result={result} />}
      </Workbench>
    </div>
  );
}

const SLOTS = [1, 2, 3, 4] as const;
/** An exact hit has no logarithm; it is drawn at the limit of double precision. */
const PRECISION = 1e-16;

function Results({ topic, result }: { topic: CompareTopic; result: Comparison }) {
  const { t } = useI18n();
  const { methods, best, reference } = result;
  const series = useMemo(
    (): Series[] =>
      methods.flatMap(({ label, errors }, index) =>
        errors.length === 0
          ? []
          : [
              {
                label: t(label),
                color: SLOTS[index],
                dots: true,
                points: errors.map(([x, error]) => [x, Math.log10(Math.max(error, PRECISION))]),
              },
            ],
      ),
    [methods, t],
  );
  return (
    <>
      <PsPanel>
        <PsPanelHead eyebrow={t('compare.eyebrow')} title={t('compare.results')} idx="02" />
        {reference !== null && (
          <p className="mb-3 text-[14.5px] text-muted">
            {t('compare.exact')}: <b className="font-mono text-ink">{formatTrimmed(reference, 10)}</b>
          </p>
        )}
        <ul className="grid gap-2.5">
          {methods.map((method, index) => (
            <Row key={method.label} topic={topic} method={method} slot={SLOTS[index]} isBest={method === best} />
          ))}
        </ul>
      </PsPanel>
      {series.length > 0 && (
        <PsPanel>
          <PsPanelHead eyebrow={t('nb.plot')} title={t(`compare.chart_${topic}`)} idx="03" />
          <p className="mb-4 text-[14.5px] leading-relaxed text-muted">{t(`compare.chart_hint_${topic}`)}</p>
          <Chart series={series} label={t(`compare.chart_${topic}`)} />
        </PsPanel>
      )}
    </>
  );
}

function Row({
  topic,
  method,
  slot,
  isBest,
}: {
  topic: CompareTopic;
  method: ComparedMethod;
  slot: number;
  isBest: boolean;
}) {
  const { t } = useI18n();
  const { label, href, value, error, work, cause } = method;
  const facts: Array<[string, string]> =
    value === null
      ? []
      : [
          [t('compare.value'), formatTrimmed(value, 8)],
          [t('compare.error'), error === null ? '—' : error.toExponential(1)],
          [t(`compare.work_${topic}`), String(work)],
        ];
  return (
    <li
      className={`rounded-xl border p-4 ${isBest ? 'border-brand bg-brand-soft' : 'border-line bg-bg-2'}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <i aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ background: `var(--chart-${slot})` }} />
        <h3 className="text-[16.5px] font-[650] tracking-[-.01em] text-ink">{t(label)}</h3>
        {isBest && (
          <span className="flex items-center gap-1.5 rounded-full border border-brand/30 bg-panel px-2.5 py-0.5 text-[12.5px] font-semibold text-brand">
            <Trophy size={13} aria-hidden="true" /> {t(`compare.best_${topic}`)}
          </span>
        )}
        {value !== null && (
          <Link
            href={href}
            prefetch={false}
            className="ml-auto flex items-center gap-1 text-[13.5px] font-semibold text-brand hover:underline"
          >
            {t('compare.open')} <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        )}
      </div>
      {value === null ? (
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          <b className="text-neg">{t('compare.failed')}.</b> {describeError(cause, t, 'errors.general')}
        </p>
      ) : (
        <dl className="mt-3 grid grid-cols-3 items-end gap-x-3 gap-y-2">
          {facts.map(([name, text]) => (
            <div key={name}>
              <dt className="text-[12.5px] text-muted">{name}</dt>
              <dd className="mt-0.5 font-mono text-[13.5px] font-semibold tabular-nums sm:text-[16px] text-ink">{text}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}
