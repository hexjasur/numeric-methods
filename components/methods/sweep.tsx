'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react';
import { Link2 } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { Examples } from '@/components/method/fields';
import { MethodPage } from '@/components/method/method-page';
import { Solution } from '@/components/method/results';
import { useCalculator } from '@/components/method/use-calculator';
import { Chart, type Series } from '@/components/ui/chart';
import { TOOL_BUTTON } from '@/components/ui/copy-button';
import { ShareExampleModal, SharedNoteBanner, useSharedNote } from '@/components/ui/share-example';
import { useToast } from '@/components/ui/toast';
import { formatTrimmed } from '@/lib/format';
import { sweepNotebook } from '@/lib/notebook/linear';
import {
  calculateSweep,
  MAX_SIZE,
  MIN_SIZE,
  type SweepInputRow,
  type SweepResult,
} from '@/lib/sweep';

interface Input {
  rows: SweepInputRow[];
}

const KEYS = ['a', 'b', 'c', 'd'] as const;
const EMPTY_ROW: SweepInputRow = { a: '', b: '', c: '', d: '' };

const EXAMPLES: Input[] = [
  {
    rows: [
      { a: '0', b: '4', c: '-1', d: '2' },
      { a: '-1', b: '4', c: '-1', d: '4' },
      { a: '-1', b: '4', c: '-1', d: '6' },
      { a: '-1', b: '4', c: '0', d: '13' },
    ],
  },
  {
    rows: [
      { a: '0', b: '1.5', c: '0.5', d: '3.2' },
      { a: '-1', b: '2', c: '1', d: '-1' },
      { a: '2.5', b: '5', c: '-2', d: '4' },
      { a: '1', b: '3', c: '0', d: '1' },
    ],
  },
];

/** The matrix travels in the address, so a solved example can be shared as a link. */
function writeUrl({ rows }: Input) {
  const params = new URLSearchParams({ n: String(rows.length) });
  for (const key of KEYS) params.set(key, rows.map((row) => row[key]).join(','));
  // The note of a shared link stays when the example is solved again
  const note = new URLSearchParams(window.location.search).get('note');
  if (note) params.set('note', note);
  window.history.replaceState(null, '', `${window.location.pathname}?${params}`);
}

/** Matrix from the address, `null` without one, `'invalid'` when the link is damaged. */
function readUrl(): Input | 'invalid' | null {
  const params = new URLSearchParams(window.location.search);
  if (!KEYS.some((key) => params.has(key))) return null;
  const size = Number(params.get('n') ?? 4);
  const columns = KEYS.map((key) => (params.get(key) ?? '').split(',').map((value) => value.trim()));
  const valid =
    Number.isInteger(size) &&
    size >= MIN_SIZE &&
    size <= MAX_SIZE &&
    columns.every((column) => column.length === size);
  if (!valid) return 'invalid';
  const [a, b, c, d] = columns;
  return { rows: a.map((_, i) => ({ a: a[i], b: b[i], c: c[i], d: d[i] })) };
}

const solve = ({ rows }: Input) => calculateSweep(rows);

export function SweepMethod() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const calc = useCalculator(solve, { rows: Array.from({ length: 4 }, () => EMPTY_ROW) });
  const sharedNote = useSharedNote();
  const [shareOpen, setShareOpen] = useState(false);
  const closeShare = useCallback(() => setShareOpen(false), []);
  const { rows } = calc.input;

  const openSharedLink = useEffectEvent(() => {
    const shared = readUrl();
    if (shared === 'invalid') showToast('error', t('sweep.err_link'));
    else if (shared) calc.run(shared);
  });
  useEffect(() => {
    // After hydration, so the first client render matches the static page
    const timer = window.setTimeout(() => openSharedLink(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const resize = (size: number) =>
    calc.change({ rows: Array.from({ length: size }, (_, i) => rows[i] ?? EMPTY_ROW) });
  const update = (index: number, key: keyof SweepInputRow, value: string) =>
    calc.change({ rows: rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)) });

  return (
    <>
      <SharedNoteBanner note={sharedNote.note} onDismiss={sharedNote.dismiss} />
      <ShareExampleModal open={shareOpen} onClose={closeShare} />
      <MethodPage
        id="sweep"
        calc={calc}
        map={[
          String.raw`u_i=-\frac{c_i}{m_i},\;v_i=\frac{d_i-a_iv_{i-1}}{m_i}`,
          'x_i=u_ix_{i+1}+v_i',
          'a_ix_{i-1}+b_ix_i+c_ix_{i+1}=d_i',
        ]}
        form={
          <>
            <Examples
              items={EXAMPLES}
              label={(_, index) => t('nb.example_n', { n: index + 1 })}
              onPick={calc.run}
            />
            <label className="mb-4 flex items-center justify-between gap-3 text-[13.5px] font-semibold">
              {t('sweep.label_size')}
              <select
                value={rows.length}
                onChange={(event) => resize(Number(event.target.value))}
                className="rounded-md border border-line-2 bg-bg-2 px-3 py-2 font-mono text-[15px]"
              >
                {Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => i + MIN_SIZE).map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </label>
            <div className="mb-4 grid grid-cols-[1.25rem_repeat(4,minmax(0,1fr))] items-center gap-1.5 text-center font-mono text-[13px]">
              <span />
              {KEYS.map((key) => (
                <b key={key}>{key}</b>
              ))}
              {rows.map((row, index) => (
                <div key={index} className="contents">
                  <span className="text-muted">{index + 1}</span>
                  {KEYS.map((key) => {
                    // a₁ and cₙ do not exist in a tridiagonal system
                    const absent =
                      (key === 'a' && index === 0) || (key === 'c' && index === rows.length - 1);
                    return (
                      <input
                        key={key}
                        value={absent ? '0' : row[key]}
                        disabled={absent}
                        onChange={(event) => update(index, key, event.target.value)}
                        aria-label={`${key}${index + 1}`}
                        inputMode="text"
                        autoComplete="off"
                        className="h-10 w-full min-w-0 rounded-md border border-line-2 bg-bg-2 px-1 text-center text-[14px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft disabled:opacity-40"
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <button
              type="button"
              className={`mb-3 ${TOOL_BUTTON}`}
              onClick={() => {
                writeUrl(calc.input);
                setShareOpen(true);
              }}
            >
              <Link2 size={14} /> {t('share.title')}
            </button>
          </>
        }
      >
        {(_, result) => <Result result={result} />}
      </MethodPage>
    </>
  );
}

function Result({ result }: { result: SweepResult }) {
  const { t } = useI18n();
  const steps = useMemo(() => sweepNotebook(result, t), [result, t]);
  const series = useMemo(
    (): Series[] => [
      { label: 'xᵢ', color: 1, dots: true, points: result.rows.map((row, k) => [k + 1, row.x]) },
    ],
    [result],
  );
  const vector = result.rows.map((row) => formatTrimmed(row.x)).join('; ');
  return (
    <Solution
      answer={{ label: t('nb.solution'), value: `x = (${vector})` }}
      stats={[
        { label: t('nb.residual'), value: result.maxResidual.toExponential(2) },
        { label: t('sweep.label_size'), value: result.rows.length },
      ]}
      summary={`${t('nav.sweep')}: x = (${vector})`}
      fileName="sweep"
      notes={result.diagonallyDominant ? [] : [t('nb.sweep_not_dominant')]}
      steps={steps}
      chartTitle={t('nb.chart_vector')}
      chart={<Chart series={series} label={t('nb.chart_vector')} />}
      table={{
        title: t('nb.table_sweep'),
        columns: [
          { head: 'i', cell: (row) => result.rows.indexOf(row) + 1 },
          { head: 'aᵢ', tex: 'a_i', cell: (row) => row.a },
          { head: 'bᵢ', tex: 'b_i', cell: (row) => row.b },
          { head: 'cᵢ', tex: 'c_i', cell: (row) => row.c },
          { head: 'dᵢ', tex: 'd_i', cell: (row) => row.d },
          { head: 'mᵢ', tex: 'm_i', cell: (row) => row.pivot },
          { head: 'uᵢ', tex: 'u_i', cell: (row) => row.u },
          { head: 'vᵢ', tex: 'v_i', cell: (row) => row.v },
          { head: 'xᵢ', tex: 'x_i', cell: (row) => row.x, strong: true },
        ],
        rows: result.rows,
      }}
    />
  );
}
