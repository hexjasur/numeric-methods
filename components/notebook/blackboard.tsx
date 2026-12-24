'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { Epsi } from '@/components/mascot/epsi';
import { NotebookLine } from '@/components/notebook/notebook';
import type { Step } from '@/lib/notebook/types';

const BUTTON =
  'inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 font-mono text-sm font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent';

/** Lecture mode: the same solution on a blackboard, one line per key press. */
export function Blackboard({ steps, onClose }: { steps: Step[]; onClose: () => void }) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [{ step, line }, setPosition] = useState({ step: 0, line: 0 });
  const lines = useMemo(() => steps[step].lines(), [steps, step]);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [step, line]);

  const atStart = step === 0 && line === 0;
  const atEnd = step === steps.length - 1 && line === lines.length - 1;
  const next = () => {
    if (line < lines.length - 1) setPosition({ step, line: line + 1 });
    else if (step < steps.length - 1) setPosition({ step: step + 1, line: 0 });
  };
  const back = () => {
    if (line > 0) setPosition({ step, line: line - 1 });
    else if (step > 0) {
      setPosition({ step: step - 1, line: steps[step - 1].lines().length - 1 });
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Space on a focused button already clicks it
    const onButton = event.target instanceof HTMLButtonElement;
    if (event.key === 'ArrowRight' || (event.key === ' ' && !onButton)) {
      event.preventDefault();
      next();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      back();
    }
  };

  // Rendered into <body>: inside <main> the font size setting's CSS `zoom` would
  // also scale the board's viewport units and push it off screen.
  return createPortal(
    <dialog
      ref={dialog}
      onClose={onClose}
      onKeyDown={onKeyDown}
      aria-labelledby="board-title"
      className="nb-board"
    >
      <header className="flex items-center gap-3 px-5 pt-4 sm:px-8 sm:pt-6">
        <span className="shrink-0 font-mono text-sm text-white/70">
          {step + 1} / {steps.length}
        </span>
        <h1 id="board-title" className="min-w-0 flex-1 text-lg font-semibold sm:text-2xl">
          {steps[step].title}
        </h1>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label={t('nb.board_close')}
          className="rounded-lg p-2 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X size={22} />
        </button>
      </header>
      <div className="nb-board-body" aria-live="polite">
        {lines.slice(0, line + 1).map((item, index) => (
          <div key={`${step}-${index}`} className="nb-chalk">
            <NotebookLine line={item} />
          </div>
        ))}
        <div ref={end} />
      </div>
      <footer className="relative flex items-center gap-2 border-t border-white/15 px-5 py-3 sm:px-8">
        <Epsi mood={atEnd ? 'happy' : 'point'} className="-my-6 mr-auto w-16 sm:w-20" />
        <button type="button" onClick={back} disabled={atStart} className={BUTTON}>
          <ArrowLeft size={16} />
          {t('nb.board_back')}
        </button>
        <button type="button" onClick={next} disabled={atEnd} autoFocus className={BUTTON}>
          {t('nb.board_next')}
          <ArrowRight size={16} />
        </button>
        <span
          aria-hidden
          className="absolute inset-x-0 -top-px h-0.5 origin-left bg-[#ffcf3f] transition-transform"
          style={{ transform: `scaleX(${(step + (line + 1) / lines.length) / steps.length})` }}
        />
      </footer>
    </dialog>,
    document.body,
  );
}
