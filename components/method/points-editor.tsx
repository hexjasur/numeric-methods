'use client';

import { Minus, Plus } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { MAX_POINTS, MIN_POINTS, type InputPoint } from '@/lib/lagrange';

const CELL =
  'h-10 w-full min-w-0 rounded-md border border-line-2 bg-bg-2 px-2.5 font-mono text-[15px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft';
const ROUND =
  'grid size-9 place-items-center rounded-md border border-line-2 bg-bg-2 text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-40';

/** Table of nodes (xᵢ, yᵢ) for the interpolation methods. */
export function PointsEditor({
  points,
  onChange,
}: {
  points: InputPoint[];
  onChange: (points: InputPoint[]) => void;
}) {
  const { t } = useI18n();
  const update = (index: number, key: keyof InputPoint, value: string) =>
    onChange(points.map((point, i) => (i === index ? { ...point, [key]: value } : point)));
  return (
    <fieldset className="mb-4">
      <legend className="sr-only">{t('nb.points')}</legend>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[13.5px] font-semibold" aria-hidden>
          {t('nb.points')}
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            className={ROUND}
            aria-label={t('nb.point_remove')}
            disabled={points.length <= MIN_POINTS}
            onClick={() => onChange(points.slice(0, -1))}
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            className={ROUND}
            aria-label={t('nb.point_add')}
            disabled={points.length >= MAX_POINTS}
            onClick={() => onChange([...points, { x: '', y: '' }])}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      {/* Phones list the points; wider screens show the x and y rows of a textbook table */}
      <div className="grid grid-cols-[2rem_1fr_1fr] items-center gap-2 overflow-x-auto p-0.5 pb-1 font-mono text-[13px] sm:auto-cols-[minmax(4.5rem,1fr)] sm:grid-flow-col sm:grid-cols-[1.5rem] sm:grid-rows-[auto_auto_auto] sm:text-center">
        <span />
        <b>x</b>
        <b>y</b>
        {points.map((point, index) => (
          <div key={index} className="contents">
            <span className="text-muted">{index}</span>
            <input
              className={CELL}
              value={point.x}
              onChange={(event) => update(index, 'x', event.target.value)}
              aria-label={`x${index}`}
              autoComplete="off"
            />
            <input
              className={CELL}
              value={point.y}
              onChange={(event) => update(index, 'y', event.target.value)}
              aria-label={`y${index}`}
              autoComplete="off"
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}
