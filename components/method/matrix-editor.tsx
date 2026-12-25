'use client';

import { useI18n } from '@/components/i18n-provider';

const CELL =
  'h-10 w-full min-w-0 rounded-md border border-line-2 bg-bg-2 px-1 text-center font-mono text-[14px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft';

const sizeOptions = (min: number, max: number) =>
  Array.from({ length: max - min + 1 }, (_, i) => i + min);

/** Choice of the size of a system or matrix. */
function SizeSelect({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (size: number) => void;
}) {
  const { t } = useI18n();
  return (
    <label className="mb-4 flex items-center justify-between gap-3 text-[13.5px] font-semibold">
      {t('nb.f_size')}
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="rounded-md border border-line-2 bg-bg-2 px-3 py-2 font-mono text-[15px]"
      >
        {sizeOptions(min, max).map((size) => (
          <option key={size} value={size}>
            {size} × {size}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Square matrix, with the right-hand side of a system as one more column. */
export function MatrixEditor({
  matrix,
  rhs,
  min,
  max,
  onChange,
}: {
  matrix: string[][];
  rhs?: string[];
  min: number;
  max: number;
  onChange: (next: { matrix: string[][]; rhs: string[] }) => void;
}) {
  const { t } = useI18n();
  const size = matrix.length;
  const right = rhs ?? [];
  const put = (list: string[], index: number, value: string) =>
    list.map((item, i) => (i === index ? value : item));
  const resize = (next: number) => {
    const range = Array.from({ length: next }, (_, i) => i);
    onChange({
      matrix: range.map((i) => range.map((j) => matrix[i]?.[j] ?? '')),
      rhs: range.map((i) => right[i] ?? ''),
    });
  };
  const cell = (label: string, value: string, change: (value: string) => void) => (
    <input
      key={label}
      className={CELL}
      value={value}
      onChange={(event) => change(event.target.value)}
      aria-label={label}
      autoComplete="off"
      spellCheck={false}
    />
  );
  return (
    <>
      <SizeSelect value={size} min={min} max={max} onChange={resize} />
      <fieldset className="mb-4 min-w-0">
        <legend className="mb-1.5 text-[13.5px] font-semibold">{t('nb.f_matrix')}</legend>
        <div className="overflow-x-auto pb-1">
          <div
            className="grid items-center gap-1.5 text-center font-mono text-[13px]"
            style={{ gridTemplateColumns: `1.25rem repeat(${size + (rhs ? 1 : 0)}, minmax(2.6rem, 1fr))` }}
          >
            <span />
            {matrix.map((_, j) => (
              <b key={j}>{rhs ? `x${j + 1}` : j + 1}</b>
            ))}
            {rhs && <b className="text-brand">b</b>}
            {matrix.map((row, i) => (
              <div key={i} className="contents">
                <span className="text-muted">{i + 1}</span>
                {row.map((value, j) =>
                  cell(`a${i + 1}${j + 1}`, value, (next) =>
                    onChange({ matrix: matrix.map((item, k) => (k === i ? put(item, j, next) : item)), rhs: right }),
                  ),
                )}
                {rhs && cell(`b${i + 1}`, rhs[i], (next) => onChange({ matrix, rhs: put(rhs, i, next) }))}
              </div>
            ))}
          </div>
        </div>
      </fieldset>
    </>
  );
}
