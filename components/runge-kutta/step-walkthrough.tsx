'use client';

import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import type { RK4Result } from '@/lib/runge-kutta';

type Translate = (key: string, params?: Record<string, string | number>) => string;

const SUBSCRIPT: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
};

const sub = (value: number | string): string =>
  String(value).replace(/\d/g, (digit) => SUBSCRIPT[digit]);

/** Rounds for display only. The stored values keep full precision. */
const fmt = (value: number): string => {
  const rounded = Number(value.toFixed(6));
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

/** Replaces x and y in the expression with concrete numbers, e.g. "x^2 + y" → "((0)^2 + (1))". */
function substitute(expression: string, x: number, y: number): string {
  const xs = `(${fmt(x)})`;
  const ys = `(${fmt(y)})`;
  return `(${expression.replace(/\bx\b/g, xs).replace(/\by\b/g, ys)})`;
}

interface StageView {
  label: 'k0' | 'k1' | 'k2' | 'k3';
  hint: string;
  lines: string[];
}

interface StepView {
  index: number;
  title: string;
  stages: StageView[];
  update: string[];
}

function buildStep(
  row: RK4Result,
  next: RK4Result,
  expression: string,
  t: Translate,
): StepView {
  const { step: i, x, y, h } = row;
  const stages: StageView[] = row.stages.map((stage) => {
    const n = stage.label.slice(1);
    const k = row[stage.label];
    return {
      label: stage.label,
      hint: t(`rk4.hint_${stage.label}`),
      lines: [
        `k${sub(n)} = h · f(${fmt(stage.x)}, ${fmt(stage.y)})`,
        `   = ${fmt(h)} · ${substitute(expression, stage.x, stage.y)}`,
        `   = ${fmt(h)} · ${fmt(stage.slope)} = ${fmt(k)}`,
      ],
    };
  });

  const sum = row.k0 + 2 * row.k1 + 2 * row.k2 + row.k3;
  const update = [
    `y${sub(i + 1)} = y${sub(i)} + (k₀ + 2k₁ + 2k₂ + k₃) / 6`,
    `   = ${fmt(y)} + (${fmt(row.k0)} + 2·${fmt(row.k1)} + 2·${fmt(row.k2)} + ${fmt(row.k3)}) / 6`,
    `   = ${fmt(y)} + ${fmt(sum)} / 6 = ${fmt(y)} + ${fmt(sum / 6)} = ${fmt(next.y)}`,
    `x${sub(i + 1)} = x${sub(i)} + h = ${fmt(x)} + ${fmt(h)} = ${fmt(next.x)}`,
  ];

  return {
    index: i,
    title: t('rk4.walk_step_title', { i, x: fmt(x), y: fmt(y) }),
    stages,
    update,
  };
}

interface RK4StepWalkthroughProps {
  rows: RK4Result[];
  expression: string;
  /** Number of steps rendered on screen. Copy always includes every step. */
  maxVisible?: number;
}

export function RK4StepWalkthrough({
  rows,
  expression,
  maxVisible = 100,
}: RK4StepWalkthroughProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const steps = useMemo<(StepView | null)[]>(
    () =>
      rows.map((row, index) =>
        index < rows.length - 1 && rows[index + 1]
          ? buildStep(row, rows[index + 1], expression, t)
          : null,
      ),
    [rows, expression, t],
  );

  const plainText = useMemo(
    () =>
      steps
        .filter((step): step is StepView => step !== null)
        .map((step) =>
          [
            step.title,
            ...step.stages.flatMap((stage) => stage.lines),
            ...step.update,
          ].join('\n'),
        )
        .join('\n\n'),
    [steps],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = plainText;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const visible = steps.slice(0, maxVisible);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-sm text-ink-2">{t('rk4.walk_intro')}</p>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 text-xs font-semibold text-ink hover:bg-bg-2"
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copied ? t('rk4.walk_copied') : t('rk4.walk_copy')}
        </button>
      </div>

      {visible.map((step, index) =>
        step ? (
          <details
            key={step.index}
            open={index === 0}
            className="group rounded-lg border border-line bg-bg-2/50 px-3 py-2"
          >
            <summary className="cursor-pointer font-mono text-sm font-semibold text-ink">
              {step.title}
            </summary>
            <div className="mt-3 space-y-4">
              {step.stages.map((stage) => (
                <div key={stage.label}>
                  <p className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">
                    {stage.hint}
                  </p>
                  <pre className="overflow-x-auto whitespace-pre font-mono text-xs leading-relaxed text-ink-2">
                    {stage.lines.join('\n')}
                  </pre>
                </div>
              ))}
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">
                  {t('rk4.walk_update_title')}
                </p>
                <pre className="overflow-x-auto whitespace-pre font-mono text-xs leading-relaxed text-brand">
                  {step.update.join('\n')}
                </pre>
              </div>
            </div>
          </details>
        ) : (
          <p
            key={`last-${index}`}
            className="rounded-lg border border-cyan/20 bg-cyan-soft px-3 py-2 text-sm text-ink-2"
          >
            {t('rk4.walk_last')}
          </p>
        ),
      )}

      {steps.length > maxVisible && (
        <p className="text-xs text-muted">
          {t('rk4.walk_more', { count: steps.length - maxVisible })}
        </p>
      )}
    </div>
  );
}
