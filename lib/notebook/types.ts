import type { Translate } from '@/lib/errors';

export type Line =
  | { tex: string; /** Result of the step, drawn in a frame. */ answer?: boolean }
  | { text: string };

export interface Step {
  title: string;
  /** Built only when the step is shown: a long table can have hundreds of steps. */
  lines: () => Line[];
}

export type { Translate };

export const tex = (value: string): Line => ({ tex: value });
export const answer = (value: string): Line => ({ tex: value, answer: true });
export const text = (value: string): Line => ({ text: value });

/** LaTeX source of the whole solution, ready to paste into a report. */
export function notebookToLatex(steps: Step[]): string {
  return steps
    .map((step, index) =>
      [
        `${index + 1}. ${step.title}`,
        ...step.lines().map((line) => ('tex' in line ? `$$${line.tex}$$` : line.text)),
      ].join('\n'),
    )
    .join('\n\n');
}
