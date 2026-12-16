import { ArrowDown } from 'lucide-react';

// Vertical flowchart built from an ordered list of steps. Purely decorative: the
// numbered list next to it carries the content, so this is hidden from assistive tech.
export function ProcessFlow({
  steps,
  startLabel = 'Boshlash',
  endLabel = 'Natija',
}: {
  steps: string[];
  startLabel?: string;
  endLabel?: string;
}) {
  return (
    <div aria-hidden className="mx-auto flex w-full max-w-sm flex-col items-stretch gap-1.5">
      <FlowNode tone="start">{startLabel}</FlowNode>
      {steps.map((step, index) => (
        <FlowStep key={index}>
          <span className="font-mono text-[10px] font-bold text-brand">{index + 1}</span>
          <span className="min-w-0 text-[13px] leading-snug text-ink-2">{step}</span>
        </FlowStep>
      ))}
      <FlowNode tone="end">{endLabel}</FlowNode>
    </div>
  );
}

function FlowStep({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Connector />
      <div className="flex items-start gap-2.5 rounded-lg border border-line bg-bg-2 px-3 py-2">{children}</div>
    </>
  );
}

function FlowNode({ tone, children }: { tone: 'start' | 'end'; children: React.ReactNode }) {
  const style =
    tone === 'start'
      ? 'bg-brand-soft border-brand/30 text-brand'
      : 'bg-ink text-brand-ink border-ink';
  return (
    <>
      {tone === 'end' && <Connector />}
      <div className={`rounded-full border px-4 py-1.5 text-center font-mono text-[11px] font-bold uppercase tracking-[.1em] ${style}`}>
        {children}
      </div>
    </>
  );
}

function Connector() {
  return (
    <div className="flex justify-center text-muted">
      <ArrowDown size={14} />
    </div>
  );
}
