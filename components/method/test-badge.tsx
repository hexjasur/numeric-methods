'use client';

import { useI18n } from '@/components/i18n-provider';

/** Marks a method that is still being checked, in the same colours as in the sidebar. */
export function TestBadge({ className = '' }: { className?: string }) {
  const { t } = useI18n();
  return (
    <span
      title={t('nb.testing')}
      className={`shrink-0 rounded border border-cyan/30 bg-cyan/15 px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-cyan ${className}`}
    >
      test
    </span>
  );
}
