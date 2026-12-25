'use client';

import { useSyncExternalStore } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/components/i18n-provider';
import { METHOD_ICONS } from '@/components/shell/navigation';
import { TOOL_BUTTON } from '@/components/ui/copy-button';
import { PsPanel } from '@/components/ui/print-stream';
import { Tex } from '@/components/ui/tex';
import { methodById } from '@/lib/methods';
import {
  clearRecentExamples,
  exampleNote,
  getRecentExamples,
  subscribeRecentExamples,
  type RecentExample,
} from '@/lib/recent-examples';

const NOTHING: RecentExample[] = [];

/** Problems solved last on this device. Not shown before the first one. */
export function RecentExamples() {
  const { t } = useI18n();
  const items = useSyncExternalStore(subscribeRecentExamples, getRecentExamples, () => NOTHING);
  if (items.length === 0) return null;
  return (
    <PsPanel className="mb-[18px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div>
          <h2 className="text-[18px] font-[650] tracking-[-.02em] text-ink">{t('dashboard.recent')}</h2>
          <p className="mt-0.5 text-[13.5px] text-muted">{t('dashboard.recent_hint')}</p>
        </div>
        <button type="button" className={TOOL_BUTTON} onClick={clearRecentExamples}>
          <X size={14} /> {t('dashboard.recent_clear')}
        </button>
      </div>
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Item key={item.href} item={item} />
        ))}
      </ul>
    </PsPanel>
  );
}

function Item({ item }: { item: RecentExample }) {
  const { t } = useI18n();
  const Icon = METHOD_ICONS[item.id];
  const note = exampleNote(item);
  return (
    <li className="min-w-0">
      <Link
        href={item.href}
        prefetch={false}
        className="group flex h-full items-start gap-3 rounded-xl border border-line bg-bg-2 p-3.5 transition-colors hover:border-brand"
      >
        <span className="rounded-lg border border-line bg-panel p-1.5 text-brand">
          <Icon size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block truncate text-[14.5px] font-semibold text-ink">{note || t(`nav.${methodById(item.id).key}`)}</b>
          {/* Collocation and Galerkin answer with a formula */}
          <span className="mt-1 block truncate font-mono text-[13px] text-muted">
            {item.text.includes('^{') ? <Tex tex={item.text.replace('≈', '\\approx')} /> : item.text}
          </span>
        </span>
        <ArrowUpRight size={16} aria-hidden="true" className="shrink-0 text-muted transition-colors group-hover:text-brand" />
      </Link>
    </li>
  );
}
