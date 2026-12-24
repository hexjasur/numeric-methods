'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { useToast } from '@/components/ui/toast';

export const TOOL_BUTTON =
  'inline-flex items-center gap-1.5 rounded-lg border border-line bg-bg-2 px-3 py-1.5 font-mono text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand';

/** Copies text to the clipboard. `getText` runs on click, so long texts cost nothing before. */
export function CopyButton({ getText, label }: { getText: () => string; label?: string }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('error', t('actions.copy_error'));
    }
  };

  return (
    <button type="button" onClick={copy} className={TOOL_BUTTON}>
      {copied ? <Check size={14} className="text-pos" /> : <Copy size={14} />}
      <span aria-live="polite">{copied ? t('actions.copied') : (label ?? t('actions.copy'))}</span>
    </button>
  );
}
