'use client';

import { useState, type ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Epsi } from '@/components/mascot/epsi';
import { Notebook } from '@/components/notebook/notebook';
import { TOOL_BUTTON } from '@/components/ui/copy-button';
import { PsNote, PsPanel, PsPanelHead } from '@/components/ui/print-stream';
import { ResultTools } from '@/components/ui/result-tools';
import { Tex } from '@/components/ui/tex';
import { formatTrimmedSigned } from '@/lib/format';
import type { Step } from '@/lib/notebook/types';

/** Shown in place of the solution: before the first run, or with the reason it failed. */
export function Placeholder({ error }: { error: string }) {
  const { t } = useI18n();
  return (
    <PsPanel className={error ? 'border-neg!' : ''}>
      <div
        className="grid min-h-[300px] place-content-center justify-items-center gap-3 p-4 text-center"
        role={error ? 'alert' : undefined}
      >
        <Epsi mood={error ? 'sad' : 'think'} className="w-32" />
        <b className="text-[16px] text-ink">{t(error ? 'nb.error_title' : 'nb.empty_title')}</b>
        <p className="max-w-md text-[14.5px] leading-relaxed text-muted">
          {error || t('nb.empty_text')}
        </p>
      </div>
    </PsPanel>
  );
}

export interface Stat {
  label: string;
  value: ReactNode;
}

export interface Column<Row> {
  /** Plain name, also used in the CSV file */
  head: string;
  /** LaTeX of the heading when the plain name is not enough */
  tex?: string;
  cell: (row: Row) => number | string | null;
  digits?: number;
  strong?: boolean;
}

export interface Table<Row> {
  title: string;
  columns: Column<Row>[];
  rows: Row[];
  /** Highlights the row that holds the answer. */
  isMarked?: (row: Row, index: number) => boolean;
}

/**
 * A finished calculation: the answer, the written solution, the picture and the table.
 * Every method shows its result through this component.
 */
export function Solution<Row>({
  answer,
  stats = [],
  summary,
  fileName,
  notes = [],
  steps,
  notebookControls,
  chart,
  chartTitle,
  table,
}: {
  answer: Stat;
  stats?: Stat[];
  /** One line for the clipboard. */
  summary: string;
  fileName: string;
  /** Warnings about this answer, e.g. an unstable scheme. */
  notes?: string[];
  steps: Step[];
  notebookControls?: ReactNode;
  chart: ReactNode;
  chartTitle: string;
  table: Table<Row>;
}) {
  const csv = () => [
    table.columns.map((column) => column.head),
    ...table.rows.map((row) => table.columns.map((column) => String(column.cell(row) ?? ''))),
  ];
  return (
    <>
      <section className="rounded-[10px] border border-line bg-[linear-gradient(120deg,var(--brand-soft),transparent_65%)] bg-panel p-5 shadow-[var(--shadow)] sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="min-w-0 max-w-full">
            <span className="block text-[14px] font-semibold text-muted">{answer.label}</span>
            <strong className="mt-1.5 block overflow-x-auto font-mono text-[clamp(22px,3vw,36px)] leading-tight tracking-[-.03em] text-brand">
              {answer.value}
            </strong>
          </div>
          {stats.length > 0 && (
            <dl className="flex flex-wrap gap-x-7 gap-y-3">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-[13px] text-muted">{stat.label}</dt>
                  <dd className="mt-0.5 font-mono text-[17px] font-semibold text-ink">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <ResultTools summary={summary} csv={csv} fileName={fileName} />
      </section>
      {notes.length > 0 && (
        <div className="grid gap-2 [&>*]:m-0">
          {notes.map((note) => (
            <PsNote key={note} variant="orange">
              {note}
            </PsNote>
          ))}
        </div>
      )}
      <Notebook steps={steps} controls={notebookControls} />
      <ChartPanel title={chartTitle}>{chart}</ChartPanel>
      <DataTable {...table} />
    </>
  );
}

function ChartPanel({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <PsPanel>
      <PsPanelHead eyebrow={t('nb.plot')} title={title} idx="03" />
      {children}
    </PsPanel>
  );
}

const FIRST_ROWS = 60;

function DataTable<Row>({ title, columns, rows, isMarked }: Table<Row>) {
  const { t } = useI18n();
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, FIRST_ROWS);
  return (
    <PsPanel>
      <PsPanelHead eyebrow={t('nb.table')} title={title} idx="04" />
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={title}>
        <table className="w-full border-collapse text-right font-mono text-sm tabular-nums">
          <thead className="bg-bg-2 text-ink">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.head}
                  scope="col"
                  className="whitespace-nowrap border-b border-line px-3 py-2.5 font-semibold first:text-left"
                >
                  {column.tex ? <Tex tex={column.tex} /> : column.head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, index) => (
              <tr
                key={index}
                className={`border-b border-line last:border-0 ${isMarked?.(row, index) ? 'bg-brand-soft font-semibold' : ''}`}
              >
                {columns.map((column) => {
                  const value = column.cell(row);
                  return (
                    <td
                      key={column.head}
                      className={`whitespace-nowrap px-3 py-2 first:text-left ${column.strong ? 'font-semibold text-brand' : 'text-ink-2'}`}
                    >
                      {typeof value === 'number'
                        ? formatTrimmedSigned(value, column.digits ?? 6)
                        : (value ?? '—')}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all && rows.length > FIRST_ROWS && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className={`no-print mt-3 ${TOOL_BUTTON}`}
        >
          {t('nb.all_rows', { count: rows.length })}
        </button>
      )}
    </PsPanel>
  );
}

/** Two or three choices that change what is shown, e.g. the scheme of a grid method. */
export function Segmented<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Value;
  options: Array<{ value: Value; label: string }>;
  onChange: (value: Value) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="no-print inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-bg-2 p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`rounded-md px-3 py-1.5 text-[13.5px] font-semibold transition-colors ${
            option.value === value ? 'bg-ink text-panel' : 'text-muted hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
