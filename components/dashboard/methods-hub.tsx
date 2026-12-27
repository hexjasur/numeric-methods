'use client';

import { memo, useDeferredValue, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { METHOD_ICONS } from '@/components/shell/navigation';
import { CategoryIcon } from '@/components/ui/category-icons';
import { TestBadge } from '@/components/method/test-badge';
import { TOOL_BUTTON } from '@/components/ui/copy-button';
import { PsPanel, PsPanelHead } from '@/components/ui/print-stream';
import { Tex } from '@/components/ui/tex';
import { METHOD_CATEGORIES, METHODS, type Method, type MethodCategory } from '@/lib/methods';

const ACCENT: Record<MethodCategory, { text: string; pill: string }> = {
  equations: { text: 'text-cyan', pill: 'border-cyan/25 bg-cyan-soft text-cyan' },
  linear: {
    text: 'text-violet-600 dark:text-violet-400',
    pill: 'border-violet-500/25 bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
  interpolation: { text: 'text-cyan', pill: 'border-cyan/25 bg-cyan-soft text-cyan' },
  quadrature: { text: 'text-pos', pill: 'border-pos/25 bg-pos/10 text-pos' },
  eigen: {
    text: 'text-violet-600 dark:text-violet-400',
    pill: 'border-violet-500/25 bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
  odes: { text: 'text-brand', pill: 'border-brand/25 bg-brand-soft text-brand' },
  pdes: { text: 'text-brand', pill: 'border-brand/25 bg-brand-soft text-brand' },
  integral: { text: 'text-pos', pill: 'border-pos/25 bg-pos/10 text-pos' },
};

/** Link to a calculator with its formula. Also used on the 404 page. */
export const MethodCard = memo(function MethodCard({ method }: { method: Method }) {
  const { t } = useI18n();
  const Icon = METHOD_ICONS[method.id];
  return (
    <Link
      href={method.href}
      prefetch={false}
      className="group flex flex-col rounded-xl border border-line bg-bg-2 p-5 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-1 hover:border-brand hover:bg-panel"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[12px] font-bold text-muted">{method.number}</span>
        {method.testing && <TestBadge className="ml-auto" />}
        <span className={`rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${ACCENT[method.category].pill}`}>
          {t(`dashboard.cat_${method.category}`)}
        </span>
      </div>
      <div className="my-3 flex items-center gap-2.5">
        <span className="rounded-lg border border-line bg-panel p-2 text-brand">
          <Icon size={18} />
        </span>
        <h3 className="text-[17px] font-[650] leading-tight tracking-[-.02em] text-ink transition-colors group-hover:text-brand">
          {t(`nav.${method.key}`)}
        </h3>
      </div>
      <p className="line-clamp-2 text-[14px] leading-normal text-muted">
        {t(`dashboard.desc_${method.key}`)}
      </p>
      <div className="mt-auto overflow-x-auto pt-4 text-[13.5px] text-cyan [scrollbar-width:none]">
        <Tex tex={method.formula} />
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[13px] text-muted">
        <span>
          {t('dashboard.complexity_label')}: <Tex tex={method.order} className="text-ink" />
        </span>
        <ArrowUpRight
          size={17}
          className="text-brand transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
      </div>
    </Link>
  );
});

export function MethodsHub() {
  const { t } = useI18n();
  const [selected, setSelected] = useState<MethodCategory | null>(null);
  const [query, setQuery] = useState('');

  const matching = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return METHODS.filter(
      ({ category, key }) =>
        (!selected || category === selected) &&
        `${t(`nav.${key}`)} ${t(`dashboard.desc_${key}`)}`.toLowerCase().includes(needle),
    );
  }, [selected, query, t]);
  // The pressed button and the typed letter are shown first, the cards right after them
  const visible = useDeferredValue(matching);

  return (
    <PsPanel className="mb-[18px]">
      <PsPanelHead
        eyebrow={t('dashboard.catalog_eyebrow')}
        title={t('dashboard.catalog_title', { count: METHODS.length, topics: METHOD_CATEGORIES.length })}
        idx="HUB"
      />

      {/* A row to swipe on phones, so the methods themselves stay close to the top */}
      <div className="mb-5 flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] max-lg:-mx-4 max-lg:px-4 lg:grid lg:grid-cols-4 lg:gap-3 lg:overflow-visible lg:pb-0 xl:grid-cols-8">
        {METHOD_CATEGORIES.map((category) => {
          const active = selected === category;
          const count = METHODS.filter((method) => method.category === category).length;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelected(active ? null : category)}
              aria-pressed={active}
              className={`relative flex shrink-0 flex-col gap-2 rounded-xl border bg-panel p-2 text-left transition-[transform,border-color] ${
                active
                  ? 'border-brand shadow-[0_0_0_3px_var(--brand-soft)]'
                  : 'border-line hover:-translate-y-0.5 hover:border-line-2'
              }`}
            >
              <Image
                src={`/illustrations/cat-${category}.svg`}
                alt=""
                width={240}
                height={160}
                className="h-auto w-full rounded-lg max-lg:hidden"
              />
              <span className="flex items-center gap-2 px-1 text-[13px] font-semibold leading-tight text-ink max-lg:whitespace-nowrap lg:pb-1 xl:px-0">
                <CategoryIcon id={category} className={`shrink-0 lg:hidden ${ACCENT[category].text}`} />
                {t(`dashboard.cat_${category}`)}
                {/* Over the corner of the picture, where it can never touch the name */}
                <span className="rounded-md bg-bg-2 px-1.5 py-0.5 font-mono text-[12px] text-muted lg:absolute lg:right-1.5 lg:top-1.5 lg:border lg:border-line lg:bg-panel">
                  {count}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t('dashboard.search_placeholder')}
            placeholder={t('dashboard.search_placeholder')}
            className="w-full pl-9 pr-3 py-2.5 text-[14px] bg-bg-2 border border-line rounded-lg text-ink placeholder:text-muted focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft transition-colors"
          />
        </div>
        {selected && (
          <button type="button" onClick={() => setSelected(null)} className={TOOL_BUTTON}>
            <X size={14} /> {t(`dashboard.cat_${selected}`)}
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="grid place-content-center min-h-[160px] text-center text-muted font-mono text-xs p-6 border border-dashed border-line-2 rounded-lg bg-bg-2">
          {t('dashboard.no_methods_found')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5">
          {visible.map((method) => (
            <MethodCard key={method.id} method={method} />
          ))}
        </div>
      )}
    </PsPanel>
  );
}
