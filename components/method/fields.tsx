'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Tex } from '@/components/ui/tex';
import { fieldTerm } from '@/lib/tex';

const INPUT =
  'w-full min-w-0 rounded-lg border border-line-2 bg-bg-2 px-3.5 py-3 font-mono text-[15px] font-medium text-ink outline-none transition-shadow focus:border-brand focus:bg-panel focus:ring-4 focus:ring-brand-soft';

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/** Text field for a number or a constant such as 1/4 or pi/2. */
export function Field({ label, hint, value, onChange, placeholder, className = '' }: FieldProps) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-[13.5px] font-semibold text-ink">
        <span>{label}</span>
        {hint && <em className="truncate font-mono text-xs font-medium not-italic text-muted">{hint}</em>}
      </span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className={INPUT}
      />
    </label>
  );
}

/** Live preview of the typed problem. An unfinished expression is shown as a question. */
export function Preview({ tex }: { tex: string }) {
  const { t } = useI18n();
  return (
    <div className="mb-4 grid min-h-[52px] place-items-center overflow-x-auto rounded-lg border border-dashed border-line-2 bg-bg-2 px-3 py-2 text-cyan">
      {tex.includes('\\text{?}') ? (
        <span className="font-mono text-[13px] font-medium text-neg">{t('errors.preview')}</span>
      ) : (
        <Tex tex={tex} />
      )}
    </div>
  );
}

/** Field for a function with a preview of how it was understood. */
export function ExpressionField({
  symbol,
  preview,
  ...field
}: FieldProps & { /** Left side of the preview, e.g. f(x) */ symbol: string; preview?: string }) {
  return (
    <>
      <Field {...field} className="mb-2" hint={field.hint ?? 'Math.js'} />
      <Preview tex={preview ?? `${symbol} = ${fieldTerm(field.value, '\\dots').tex}`} />
    </>
  );
}

const COLUMNS = { 2: '', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4' };

/** Fields in one row; phones get two per row. */
export function FieldGrid({ children, columns = 2 }: { children: ReactNode; columns?: 2 | 3 | 4 }) {
  return (
    <div className={`mb-4 grid grid-cols-2 items-end gap-3 ${COLUMNS[columns]}`}>
      {children}
    </div>
  );
}

/** Ready-made problems. A click fills the form and solves it right away. */
export function Examples<Input>({
  items,
  label,
  onPick,
}: {
  items: Input[];
  label: (item: Input, index: number) => string;
  onPick: (item: Input) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="mb-4">
      <strong className="mb-2 block font-mono text-xs font-semibold uppercase tracking-[.1em] text-muted">
        {t('nb.examples')}
      </strong>
      <div className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <button
            key={index}
            type="button"
            onClick={() => onPick(item)}
            className="rounded-md border border-line-2 bg-bg-2 px-2.5 py-1.5 text-left font-mono text-[13px] font-semibold text-brand transition-colors hover:border-brand hover:bg-brand-soft"
          >
            {label(item, index)}
          </button>
        ))}
      </div>
    </div>
  );
}
