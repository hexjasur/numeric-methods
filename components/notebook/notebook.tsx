'use client';

import { memo, useState, type ReactNode } from 'react';
import { ChevronsDown, Presentation } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { Epsi } from '@/components/mascot/epsi';
import { Blackboard } from '@/components/notebook/blackboard';
import { CopyButton, TOOL_BUTTON } from '@/components/ui/copy-button';
import { PsPanel, PsPanelHead } from '@/components/ui/print-stream';
import { Tex } from '@/components/ui/tex';
import { notebookToLatex, type Line, type Step } from '@/lib/notebook/types';

const FIRST_STEPS = 10;
const MORE_STEPS = 25;

export function NotebookLine({ line }: { line: Line }) {
  if ('text' in line) return <p className="nb-text">{line.text}</p>;
  return <Tex tex={line.tex} block className={line.answer ? 'nb-line nb-answer' : 'nb-line'} />;
}

const NotebookStep = memo(function NotebookStep({ step, number }: { step: Step; number: number }) {
  return (
    <li className="nb-step">
      <span className="nb-number" aria-hidden>
        {number}
      </span>
      <h3 className="nb-title">
        <span className="sr-only">{number}. </span>
        {step.title}
      </h3>
      {step.lines().map((line, index) => (
        <NotebookLine key={index} line={line} />
      ))}
    </li>
  );
});

/**
 * The written solution: every step shows the formula, the numbers put into it, the
 * arithmetic and the value, so it can be copied into an exercise book as it is.
 */
export function Notebook({ steps, controls }: { steps: Step[]; controls?: ReactNode }) {
  const { t } = useI18n();
  // Remembered together with the solution it belongs to: a new problem starts folded again
  const [opened, setOpened] = useState({ steps, count: FIRST_STEPS });
  const visible = opened.steps === steps ? opened.count : FIRST_STEPS;
  const setVisible = (count: number) => setOpened({ steps, count });
  const [boardOpen, setBoardOpen] = useState(false);

  // The conclusion is always shown, even when the middle of a long solution is folded
  const folded = steps.length > visible + 1;
  const shown = folded ? steps.slice(0, visible) : steps;
  const hidden = steps.length - 1 - visible;
  const last = steps[steps.length - 1];

  return (
    <PsPanel>
      <PsPanelHead eyebrow={t('nb.eyebrow')} title={t('nb.title')} idx="02" />
      <div className="no-print no-export mb-4 flex flex-wrap items-center gap-2">
        {controls}
        <button
          type="button"
          onClick={() => setBoardOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand/40 bg-brand-soft px-3 py-1.5 font-mono text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-brand-ink"
        >
          <Presentation size={14} />
          {t('nb.board_open')}
        </button>
        <CopyButton getText={() => notebookToLatex(steps)} label={t('nb.copy_latex')} />
        <span className="ml-auto font-mono text-xs text-muted">
          {t('nb.count', { count: steps.length })}
        </span>
      </div>

      <div className="nb-paper">
        <Epsi mood="point" className="nb-mascot" />
        <ol>
          {shown.map((step, index) => (
            <NotebookStep key={index} step={step} number={index + 1} />
          ))}
          {folded && (
            <>
              <li className="nb-fold no-print">
                <button
                  type="button"
                  onClick={() => setVisible(visible + MORE_STEPS)}
                  className={TOOL_BUTTON}
                >
                  <ChevronsDown size={14} />
                  {t('nb.more', { count: Math.min(MORE_STEPS, hidden), hidden })}
                </button>
                {hidden > MORE_STEPS && (
                  <button
                    type="button"
                    onClick={() => setVisible(steps.length)}
                    className={TOOL_BUTTON}
                  >
                    {t('nb.all')}
                  </button>
                )}
              </li>
              <NotebookStep step={last} number={steps.length} />
            </>
          )}
        </ol>
      </div>
      {boardOpen && <Blackboard steps={steps} onClose={() => setBoardOpen(false)} />}
    </PsPanel>
  );
}
