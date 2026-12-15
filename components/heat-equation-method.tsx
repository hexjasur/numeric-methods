'use client';
import Image from 'next/image';

import { useMemo, useState, type FormEvent } from 'react';
import katex from 'katex';
import { useI18n } from '@/components/i18n-provider';
import { useScrollToResult } from '@/components/ui/use-scroll-to-result';
import { PsMap, PsNote, PsPanel, PsPanelHead, PsStrip } from '@/components/ui/print-stream';
import { useToast } from '@/components/ui/toast';
import { EMPTY_HEAT_INPUT, HEAT_PRESETS, solveHeat, type HeatInput, type HeatResult } from '@/lib/heat-equation';
import { exprTex, type TexTerm } from '@/lib/galerkin';

const fmt = (value: number): string => {
  if (!Number.isFinite(value)) return '—';
  if (value !== 0 && (Math.abs(value) >= 1e5 || Math.abs(value) < 1e-4)) return value.toExponential(3);
  return Number(value.toFixed(6)).toString();
};

const texNum = (value: number): string => {
  if (!Number.isFinite(value)) return '\\text{—}';
  if (value !== 0 && (Math.abs(value) >= 1e5 || Math.abs(value) < 1e-4)) {
    const [mantissa, exponent] = value.toExponential(3).split('e');
    return `${mantissa}\\cdot 10^{${Number(exponent)}}`;
  }
  return Number(value.toFixed(6)).toString();
};

// Live LaTeX of the typed problem; empty fields fall back to generic symbols
function fieldTerm(source: string, fallback: string): TexTerm {
  if (!source.trim()) return { tex: fallback, atomic: true };
  try {
    return exprTex(source);
  } catch {
    return { tex: '\\text{?}', atomic: true };
  }
}

// u_t = c²u_xx + f(x,t), u(x,0)=…, u(a,t)=…, u(b,t)=…, D: x∈[a,b], t∈[0,T] —
// redrawn on every keystroke so it's clear where each typed value lands.
function problemLines(input: HeatInput): string[] {
  const c2 = fieldTerm(input.c2, 'c^2');
  const f = fieldTerm(input.f, '0');
  const u0 = fieldTerm(input.u0, '0');
  const left = fieldTerm(input.left, '0');
  const right = fieldTerm(input.right, '0');
  const a = fieldTerm(input.a, 'a');
  const b = fieldTerm(input.b, 'b');
  const T = fieldTerm(input.T, 'T');
  const c2Tex = c2.tex === '1' ? '' : c2.atomic ? `${c2.tex}\\,` : `\\left(${c2.tex}\\right)\\,`;
  return [
    `u_t = ${c2Tex}u_{xx} + ${f.tex}`,
    `u(x,0) = ${u0.tex}`,
    `u(${a.tex},t) = ${left.tex}`,
    `u(${b.tex},t) = ${right.tex}`,
    `D:\\ x\\in[${a.tex},${b.tex}],\\ t\\in[0,${T.tex}]`,
  ];
}

function MathBlock({ tex }: { tex: string }) {
  const markup = useMemo(
    () => katex.renderToString(tex, { throwOnError: false, displayMode: true }),
    [tex],
  );
  return (
    <div
      className="w-full max-w-full overflow-x-auto text-ink [&_.katex-display]:!my-1 [&_.katex-display]:!w-max [&_.katex-display]:!min-w-full"
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

function InlineTex({ tex }: { tex: string }) {
  const markup = useMemo(
    () => katex.renderToString(tex, { throwOnError: false, displayMode: false }),
    [tex],
  );
  return <span dangerouslySetInnerHTML={{ __html: markup }} />;
}

function SchemeBadge({ variant, children }: { variant: 'explicit' | 'implicit'; children: React.ReactNode }) {
  const className = variant === 'explicit'
    ? 'border-cyan/25 bg-cyan-soft text-cyan'
    : 'border-brand/25 bg-brand-soft text-brand';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[.1em] ${className}`}>
      {children}
    </span>
  );
}

type Series = { label: string; values: number[]; color: string; dashed?: boolean };

function LineChart({
  xs,
  series,
  xLabel,
  yLabel,
  log = false,
}: {
  xs: number[];
  series: Series[];
  xLabel: string;
  yLabel: string;
  log?: boolean;
}) {
  const width = 720;
  const height = 300;
  const pad = 44;
  const transform = (value: number) => (log ? Math.log10(Math.abs(value)) : value);
  const valid = (value: number) => Number.isFinite(value) && (!log || value !== 0);
  const plotted = series.map((line) => ({
    ...line,
    points: line.values.map((value, index) => ({ x: xs[index], y: valid(value) ? transform(value) : null })),
  }));
  const ys = plotted.flatMap((line) => line.points.map((point) => point.y).filter((y): y is number => y !== null));
  if (!ys.length) return null;
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanY = maxY - minY || 1;
  const minX = xs[0];
  const spanX = xs[xs.length - 1] - minX || 1;
  const sx = (x: number) => pad + ((x - minX) / spanX) * (width - 2 * pad);
  const sy = (y: number) => height - pad - ((y - minY) / spanY) * (height - 2 * pad);
  const ticks = Array.from({ length: 5 }, (_, k) => minY + (k / 4) * spanY);

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-line bg-bg-2 p-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[520px] w-full" role="img" aria-label={yLabel}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={pad} x2={width - pad} y1={sy(tick)} y2={sy(tick)} stroke="currentColor" opacity=".1" />
            <text x={pad - 6} y={sy(tick) + 4} textAnchor="end" fontSize="11" fill="currentColor" opacity=".7">
              {log ? `10^${Math.round(tick)}` : fmt(tick)}
            </text>
          </g>
        ))}
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="currentColor" opacity=".3" />
        <line x1={pad} y1={pad} x2={pad} y2={height - pad} stroke="currentColor" opacity=".3" />
        {plotted.map((line) => {
          const segments: string[][] = [[]];
          line.points.forEach((point) => {
            if (point.y === null) {
              if (segments[segments.length - 1].length) segments.push([]);
              return;
            }
            segments[segments.length - 1].push(`${sx(point.x)},${sy(point.y)}`);
          });
          return segments.map((segment, index) => (
            <polyline
              key={`${line.label}-${index}`}
              points={segment.join(' ')}
              fill="none"
              stroke={line.color}
              strokeWidth="2.5"
              strokeDasharray={line.dashed ? '6 5' : undefined}
              strokeLinejoin="round"
            />
          ));
        })}
        {plotted.map((line) => line.points.map((point) => (point.y === null ? null : (
          <circle key={`${line.label}-${point.x}`} cx={sx(point.x)} cy={sy(point.y)} r="2.8" fill={line.color} />
        ))))}
        <text x={width - pad} y={height - 12} textAnchor="end" fontSize="11" fill="currentColor">{xLabel}</text>
        <text x={pad + 6} y={pad - 12} fontSize="11" fill="currentColor">{yLabel}</text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 px-1 text-xs text-muted">
        {series.map((line) => (
          <span key={line.label} className="inline-flex items-center gap-2">
            <svg width="22" height="8" aria-hidden>
              <line x1="0" x2="22" y1="4" y2="4" stroke={line.color} strokeWidth="2.5" strokeDasharray={line.dashed ? '5 4' : undefined} />
            </svg>
            {line.label}
          </span>
        ))}
      </div>
    </div>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

function GridFigure({ result, t }: { result: HeatResult; t: Translate }) {
  const n = result.xs.length - 1;
  const m = result.ts.length - 1;
  if ((n + 1) * (m + 1) > 400) {
    return <p className="text-sm text-muted">{t('heat.grid_too_large')}</p>;
  }
  const width = 640;
  const height = 360;
  const padX = 52;
  const padY = 36;
  const sx = (i: number) => padX + (i / n) * (width - 2 * padX);
  const sy = (j: number) => height - padY - (j / m) * (height - 2 * padY);
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-line bg-bg-2 p-2.5">
      <svg viewBox={`0 0 ${width} ${height}`} className="block min-w-[400px] w-full" role="img" aria-label={t('heat.grid_aria')}>
        {result.ts.map((t, j) => (
          <line key={`h${j}`} x1={padX} x2={width - padX} y1={sy(j)} y2={sy(j)} stroke="currentColor" opacity=".12" />
        ))}
        {result.xs.map((x, i) => (
          <line key={`v${i}`} x1={sx(i)} x2={sx(i)} y1={padY} y2={height - padY} stroke="currentColor" opacity=".12" />
        ))}
        <rect
          x={sx(1) - 10}
          y={sy(1) - 10}
          width={sx(2) - sx(0) + 20}
          height={sy(0) - sy(1) + 20}
          rx="8"
          fill="var(--brand)"
          opacity=".08"
          stroke="var(--brand)"
          strokeDasharray="4 4"
        />
        {result.ts.map((t, j) => result.xs.map((x, i) => {
          const boundary = i === 0 || i === n;
          const initial = j === 0;
          const fill = initial ? 'var(--cyan)' : boundary ? 'var(--orange, #f59e0b)' : 'currentColor';
          const radius = j === 0 || boundary ? 4.5 : 3.5;
          return (
            <circle key={`${i}-${j}`} cx={sx(i)} cy={sy(j)} r={radius} fill={fill} opacity={initial || boundary ? 1 : 0.7}>
              <title>{`x=${fmt(x)}, t=${fmt(t)}`}</title>
            </circle>
          );
        }))}
        {result.xs.map((x, i) => (
          <text key={`xl${i}`} x={sx(i)} y={height - 12} textAnchor="middle" fontSize="11" fill="currentColor">{fmt(x)}</text>
        ))}
        {result.ts.map((t, j) => (
          <text key={`tl${j}`} x={padX - 8} y={sy(j) + 4} textAnchor="end" fontSize="10" fill="currentColor" opacity=".7">{fmt(t)}</text>
        ))}
        <text x={width - padX} y={padY - 14} textAnchor="end" fontSize="12" fill="currentColor">x</text>
        <text x={padX - 8} y={padY - 14} textAnchor="end" fontSize="12" fill="currentColor">t</text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 px-1 text-xs text-muted">
        <span className="inline-flex items-center gap-2"><i className="inline-block size-2.5 rounded-full bg-cyan" />{t('heat.legend_initial')}</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block size-2.5 rounded-full bg-amber-500" />{t('heat.legend_boundary')}</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block size-2.5 rounded-full bg-ink" />{t('heat.legend_interior')}</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block h-3 w-4 rounded-sm border border-dashed border-brand" />{t('heat.legend_stencil')}</span>
      </div>
    </div>
  );
}

function LayerTable({ xs, ts, layers, title, unstableFrom }: {
  xs: number[];
  ts: number[];
  layers: number[][];
  title: string;
  unstableFrom?: number | null;
}) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-[560px] border-collapse font-mono text-[12px]">
        <caption className="px-3 py-2 text-left text-xs font-semibold text-ink">{title}</caption>
        <thead>
          <tr className="bg-bg-2 text-muted">
            <th className="border-b border-line px-2 py-1.5 text-left font-semibold">j / t</th>
            {xs.map((x, i) => (
              <th key={i} className="border-b border-line px-2 py-1.5 text-right font-semibold">x{i}={fmt(x)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {layers.map((layer, j) => {
            const broken = unstableFrom !== undefined && unstableFrom !== null && j >= unstableFrom;
            return (
              <tr key={j} className={broken ? 'text-orange-600 dark:text-orange-400' : ''}>
                <td className="border-b border-line px-2 py-1 text-left text-muted">{j} · {fmt(ts[j])}</td>
                {layer.map((value, i) => (
                  <td key={i} className="border-b border-line px-2 py-1 text-right tabular-nums">{fmt(value)}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function systemTex(size: number, lower: number, diag: number, upper: number, rhs: number[]) {
  const rows = Array.from({ length: size }, (_, k) => {
    const cells = Array.from({ length: size }, (_, j) => {
      if (j === k - 1) return texNum(lower);
      if (j === k) return texNum(diag);
      if (j === k + 1) return texNum(upper);
      return '0';
    });
    return [...cells, texNum(rhs[k])].join(' & ');
  });
  return `\\left[\\begin{array}{${'c'.repeat(size)}|c}\n${rows.join(' \\\\\n')}\n\\end{array}\\right]`;
}

export function HeatEquationMethod() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [input, setInput] = useState<HeatInput>(EMPTY_HEAT_INPUT);
  const [result, setResult] = useState<HeatResult | null>(null);
  const resultRef = useScrollToResult(result);

  const update = (key: keyof HeatInput, value: string) => {
    setInput((current) => ({ ...current, [key]: value }));
    setResult(null);
  };

  const calculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const solved = solveHeat(input);
      setResult(solved);
      if (!solved.explicitStable) {
        showToast('warning', t('heat.warn_unstable', { r: fmt(solved.r), limit: fmt(solved.tauLimit) }));
      }
      if (Math.abs(solved.cornerGaps.left) > 1e-12 || Math.abs(solved.cornerGaps.right) > 1e-12) {
        showToast('warning', t('heat.warn_corner_gap'));
      }
      if ((solved.n + 1) * (solved.m + 1) > 400) {
        showToast('warning', t('heat.warn_large_grid'));
      }
    } catch (cause) {
      setResult(null);
      showToast('error', cause instanceof Error ? cause.message : t('heat.err_unknown'));
    }
  };

  const loadPreset = (id: string) => {
    const preset = HEAT_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setInput(preset.input);
    setResult(null);
  };

  const clearInputs = () => {
    setInput(EMPTY_HEAT_INPUT);
    setResult(null);
  };

  const numericFields: Array<{ key: keyof HeatInput; label: string; where: string; example: string }> = [
    { key: 'c2', label: 'c²', where: t('heat.where_c2'), example: '1' },
    { key: 'a', label: 'a', where: t('heat.where_a'), example: '0' },
    { key: 'b', label: 'b', where: t('heat.where_b'), example: '1' },
    { key: 'T', label: 'T', where: t('heat.where_T'), example: '1' },
    { key: 'n', label: 'n', where: t('heat.where_n'), example: '5' },
    { key: 'm', label: 'm', where: t('heat.where_m'), example: '10' },
  ];
  const functionFields: Array<{ key: keyof HeatInput; label: string; where: string; example: string }> = [
    { key: 'f', label: 'f(x, t)', where: t('heat.where_f'), example: '4*t^3 - 12*x^2' },
    { key: 'u0', label: 'u(x, 0)', where: t('heat.where_u0'), example: 'x^4' },
    { key: 'left', label: 'u(a, t)', where: t('heat.where_left'), example: 't^4' },
    { key: 'right', label: 'u(b, t)', where: t('heat.where_right'), example: '1 + t^4' },
    { key: 'exact', label: t('heat.label_exact'), where: t('heat.where_exact'), example: 'x^4 + t^4' },
  ];

  const n = result ? result.xs.length - 1 : 0;
  const lastIndex = result ? result.ts.length - 1 : 0;
  const implicitSystemSize = n - 1;
  const showSystemMatrix = result !== null && implicitSystemSize >= 1 && implicitSystemSize <= 8;
  const explicitBlowUp = result !== null && result.explicitDivergedAt !== null;
  const hasCornerGap = result !== null && (Math.abs(result.cornerGaps.left) > 1e-12 || Math.abs(result.cornerGaps.right) > 1e-12);
  const finalExplicitRow = result?.explicit[lastIndex] ?? [];
  const finalImplicitRow = result?.implicit[lastIndex] ?? [];
  const finalExact = result?.exact ? result.exact[lastIndex] : null;

  return (
    <div className="relative mx-auto max-w-[1160px] px-0 pb-12 sm:px-2 md:px-4">
      <PsStrip eyebrow="PDE / PARABOLIC" id="PDE" name={t('heat.strip')} />
      <section className="flex flex-wrap items-end justify-between gap-4 sm:gap-6 my-2 sm:my-4">
        <div className="min-w-0 max-w-[620px]">
          <span className="block font-mono text-[11px] sm:text-xs font-semibold tracking-[.12em] uppercase text-muted">
            {t('heat.eyebrow')}
          </span>
          <h1 className="my-2 text-[clamp(26px,5vw,56px)] font-bold leading-[1.05] tracking-[-.04em] break-words">
            {t('heat.title')} <em className="not-italic text-cyan">{t('heat.titleHighlight')}</em>
          </h1>
          <p className="m-0 text-muted text-[14px] sm:text-[16px] leading-relaxed">
            {t('heat.lead')}
          </p>
        </div>
        <Image
          src="/illustrations/methods/heat.svg"
          alt=""
          aria-hidden
          width={240}
          height={160}
          className="hidden h-auto w-[200px] shrink-0 self-center lg:block"
        />
        <div className="relative shrink-0 rounded-[10px] border border-line bg-panel px-3 py-2 shadow-[var(--shadow)]">
          <span className="block font-mono text-base sm:text-lg font-semibold text-ink">
            <InlineTex tex="u_t = c^2\, u_{xx} + f(x,t)" />
          </span>
          <small className="mt-1 block font-mono text-[11px] text-muted">{t('heat.conditionSub')}</small>
        </div>
      </section>
      <PsMap
        eyebrow={t('heat.map_eyebrow')}
        title={t('heat.map_title')}
        steps={[
          { n: '01', t: t('heat.map_1_t'), s: t('heat.map_1_s') },
          { n: '02', t: t('heat.map_2_t'), s: t('heat.map_2_s') },
          { n: '03', t: t('heat.map_3_t'), s: t('heat.map_3_s') },
        ]}
      />

      <div className="min-w-0 space-y-[18px]">
        <aside className="mx-auto w-full min-w-0 max-w-3xl space-y-[18px]">
          <PsPanel>
            <PsPanelHead eyebrow={t('heat.input_eyebrow')} title={t('heat.input_title')} idx="01" />
            <div className="mb-4 space-y-2">
              <span className="block text-xs font-semibold text-ink">{t('heat.presets_label')}</span>
              <div className="flex flex-wrap gap-2">
                {HEAT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset.id)}
                    className="rounded-md border border-line bg-bg-2 px-3 py-1.5 text-left text-xs font-semibold text-ink hover:border-brand"
                  >
                    {t(`heat.preset_${preset.id}`)}
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4 space-y-1 overflow-x-auto rounded-lg border border-line bg-bg-2 px-3 py-2">
              {problemLines(input).map((line, index) => (
                <MathBlock key={index} tex={line} />
              ))}
            </div>
            <form onSubmit={calculate} className="space-y-5">
              <fieldset className="space-y-3">
                <legend className="mb-2 text-xs font-semibold uppercase tracking-[.1em] text-muted">{t('heat.legend_domain')}</legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {numericFields.map(({ key, label, where, example }) => (
                    <label key={key} className="block min-w-0">
                      <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-semibold text-ink">
                        <span className="font-mono text-sm">{label}</span>
                        <span className="font-mono text-[11px] font-normal text-muted">{t('heat.example_prefix', { example })}</span>
                      </span>
                      <input
                        name={key}
                        type="text"
                        inputMode="decimal"
                        value={input[key]}
                        onChange={(event) => update(key, event.target.value)}
                        placeholder={example}
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full rounded-md border border-line bg-bg-2 px-2.5 py-2 font-mono text-sm text-ink outline-none focus:border-brand"
                      />
                      <span className="mt-1 block text-[11px] leading-snug text-muted">{where}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-3">
                <legend className="mb-2 text-xs font-semibold uppercase tracking-[.1em] text-muted">{t('heat.legend_equation')}</legend>
                {functionFields.map(({ key, label, where, example }) => (
                  <label key={key} className="block min-w-0">
                    <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-semibold text-ink">
                      <span className="font-mono text-sm">{label}</span>
                      <span className="font-mono text-[11px] font-normal text-muted">{t('heat.example_prefix', { example })}</span>
                    </span>
                    <input
                      name={key}
                      type="text"
                      value={input[key]}
                      onChange={(event) => update(key, event.target.value)}
                      placeholder={example}
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full rounded-md border border-line bg-bg-2 px-2.5 py-2 font-mono text-sm text-ink outline-none focus:border-brand"
                    />
                    <span className="mt-1 block text-[11px] leading-snug text-muted">{where}</span>
                  </label>
                ))}
              </fieldset>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="inline-flex items-center rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white">
                  {t('heat.calculate')}
                </button>
                <button
                  type="button"
                  onClick={clearInputs}
                  className="inline-flex items-center rounded-md border border-line bg-bg-2 px-4 py-2 text-sm font-semibold text-ink hover:border-brand"
                >
                  {t('heat.clear')}
                </button>
              </div>
            </form>
          </PsPanel>
        </aside>

        <div ref={resultRef} className="min-w-0 scroll-mt-24 space-y-[18px]">
          {!result ? (
            <PsPanel>
              <PsPanelHead eyebrow={t('heat.empty_eyebrow')} title={t('heat.empty_title')} idx="—" />
              <p className="text-sm text-muted">{t('heat.empty_lead')}</p>
            </PsPanel>
          ) : (
            <>
              <PsPanel>
                <PsPanelHead eyebrow={t('heat.step1_eyebrow')} title={t('heat.step1_title')} idx="01" />
                <div className="space-y-4">
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start lg:gap-5">
                    <div className="min-w-0 space-y-3">
                      <div className="space-y-2 rounded-lg border border-line bg-bg-2 px-3 py-2.5">
                        <MathBlock tex="u_t = c^2 u_{xx} + f(x,t), \quad x\in[a,b],\ t\in[0,T]" />
                        <MathBlock tex={`\\begin{aligned} h &= \\dfrac{b-a}{n} = \\dfrac{${texNum(Number(input.b))}-${texNum(Number(input.a))}}{${input.n}} = ${texNum(result.h)} \\\\[4pt] \\tau &= \\dfrac{T}{m} = \\dfrac{${texNum(Number(input.T))}}{${input.m}} = ${texNum(result.tau)} \\\\[4pt] r &= \\dfrac{c^2\\tau}{h^2} = \\dfrac{${texNum(Number(input.c2))}\\cdot ${texNum(result.tau)}}{${texNum(result.h)}^2} = ${texNum(result.r)} \\end{aligned}`} />
                        <MathBlock tex="x_i=a+ih,\quad t_j=j\tau,\quad u_i^j\approx u(x_i,t_j)" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-lg border border-line bg-bg-2 p-3 text-sm">
                          <span className="block text-xs font-semibold text-muted">{t('heat.param_r')}</span>
                          <span className="font-mono text-lg text-ink">{fmt(result.r)}</span>
                        </div>
                        <div className="rounded-lg border border-line bg-bg-2 p-3 text-sm">
                          <span className="block text-xs font-semibold text-muted">{t('heat.tau_limit')}</span>
                          <span className="font-mono text-lg text-ink">τ ≤ {fmt(result.tauLimit)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <GridFigure result={result} t={t} />
                    </div>
                  </div>
                  {hasCornerGap ? (
                    <PsNote variant="orange">
                      {t('heat.corner_gap_note', { left: fmt(result.cornerGaps.left), right: fmt(result.cornerGaps.right) })}
                    </PsNote>
                  ) : null}
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow={t('heat.step2_eyebrow')} title={t('heat.step2_title')} idx="02" />
                <div className="space-y-4">
                  <p className="text-sm text-muted">
                    {t('heat.step2_desc_prefix')} <span className="font-mono text-ink">j = 0</span> {t('heat.step2_desc_suffix')}
                  </p>
                  <MathBlock tex={`u_i^0 = u(x_i,0)\\ \\ (i=0,\\dots,n),\\qquad u_0^j=u(a,t_j),\\quad u_n^j=u(b,t_j)`} />
                  <div className="w-full overflow-x-auto rounded-lg border border-line">
                    <table className="w-full min-w-[420px] border-collapse font-mono text-[12px]">
                      <thead>
                        <tr className="bg-bg-2 text-muted">
                          <th className="border-b border-line px-2 py-1.5 text-left">i</th>
                          {result.xs.map((x, i) => (
                            <th key={i} className="border-b border-line px-2 py-1.5 text-right">{i}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="border-b border-line px-2 py-1.5 text-muted">xᵢ</td>
                          {result.xs.map((x, i) => <td key={i} className="border-b border-line px-2 py-1.5 text-right">{fmt(x)}</td>)}
                        </tr>
                        <tr>
                          <td className="px-2 py-1.5 text-muted">u(xᵢ,0)</td>
                          {result.explicit[0].map((value, i) => <td key={i} className="px-2 py-1.5 text-right">{fmt(value)}</td>)}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow={t('heat.step3_eyebrow')} title={t('heat.step3_title')} idx="03" />
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <SchemeBadge variant="explicit">{t('heat.badge_explicit')}</SchemeBadge>
                    <SchemeBadge variant={explicitBlowUp ? 'explicit' : 'implicit'}>
                      {explicitBlowUp ? t('heat.badge_unstable') : result.explicitStable ? t('heat.badge_stable') : t('heat.badge_cond_stable')}
                    </SchemeBadge>
                  </div>
                  <p className="text-sm leading-relaxed text-muted">
                    {t('heat.step3_desc')}
                  </p>
                  <MathBlock tex="u_i^{j+1} = u_i^j + r\left(u_{i+1}^j - 2u_i^j + u_{i-1}^j\right) + \tau f(x_i,t_j)" />
                  <MathBlock tex="u_0^{j+1}=u(a,t_{j+1}),\qquad u_n^{j+1}=u(b,t_{j+1})" />
                  {result.explicitStable ? (
                    <PsNote variant="cyan">
                      {t('heat.explicit_stable_note', { r: fmt(result.r) })}
                    </PsNote>
                  ) : (
                    <PsNote variant="orange">
                      {t('heat.explicit_unstable_note', { r: fmt(result.r), tau: fmt(result.tau), limit: fmt(result.tauLimit) })}
                      {explicitBlowUp ? t('heat.explicit_diverged_suffix', { layer: result.explicitDivergedAt ?? 0 }) : ''}
                    </PsNote>
                  )}

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-ink">{t('heat.first_step_title')}</span>
                    <div className="w-full overflow-x-auto rounded-lg border border-line">
                      <table className="w-full min-w-[520px] border-collapse font-mono text-[12px]">
                        <thead>
                          <tr className="bg-bg-2 text-muted">
                            {['i', 'xᵢ', 'uᵢ₋₁⁰', 'uᵢ⁰', 'uᵢ₊₁⁰', 'f(xᵢ,t₀)', 'uᵢ¹'].map((head) => (
                              <th key={head} className="border-b border-line px-2 py-1.5 text-right first:text-left">{head}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {result.explicitTrace.map((row) => (
                            <tr key={row.i}>
                              <td className="border-b border-line px-2 py-1 text-left">{row.i}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.x)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.uLeft)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.uCenter)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.uRight)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.f)}</td>
                              <td className="border-b border-line px-2 py-1 text-right font-semibold text-cyan">{fmt(row.next)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="space-y-1 pt-1">
                      {result.explicitTrace.map((row) => (
                        <MathBlock
                          key={row.i}
                          tex={`u_{${row.i}}^1 = ${texNum(row.uCenter)} + ${texNum(result.r)}\\left(${texNum(row.uRight)} - 2\\cdot ${texNum(row.uCenter)} + ${texNum(row.uLeft)}\\right) + ${texNum(result.tau)}\\cdot (${texNum(row.f)}) = ${texNum(row.next)}`}
                        />
                      ))}
                    </div>
                  </div>

                  <LayerTable
                    xs={result.xs}
                    ts={result.ts}
                    layers={result.explicit}
                    title={t('heat.explicit_all_layers')}
                    unstableFrom={result.explicitDivergedAt}
                  />
                  <LineChart
                    xs={result.ts}
                    series={[
                      { label: t('heat.chart_explicit_max'), values: result.explicitMax, color: 'var(--cyan, #06b6d4)' },
                      { label: t('heat.chart_implicit_max'), values: result.implicitMax, color: 'var(--brand)' },
                    ]}
                    xLabel="t"
                    yLabel="log₁₀ max|uᵢʲ|"
                    log
                  />
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow={t('heat.step4_eyebrow')} title={t('heat.step4_title')} idx="04" />
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <SchemeBadge variant="implicit">{t('heat.badge_implicit')}</SchemeBadge>
                    <SchemeBadge variant="implicit">{t('heat.badge_always_stable')}</SchemeBadge>
                  </div>
                  <p className="text-sm leading-relaxed text-muted">
                    {t('heat.step4_desc')}
                  </p>
                  <MathBlock tex="-r\,u_{i-1}^{j+1} + (1+2r)\,u_i^{j+1} - r\,u_{i+1}^{j+1} = u_i^j + \tau f(x_i,t_{j+1})" />
                  <MathBlock tex="u_0^{j+1}=u(a,t_{j+1}),\qquad u_n^{j+1}=u(b,t_{j+1})" />

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-ink">{t('heat.implicit_system_title')}</span>
                    <MathBlock tex={`-r=${texNum(result.implicitTrace[0]?.a ?? 0)},\\qquad 1+2r=${texNum(result.implicitTrace[0]?.b ?? 0)},\\qquad -r=${texNum(result.implicitTrace[0]?.c ?? 0)}`} />
                    <MathBlock tex={`\\mathbf{A}\\,\\mathbf{y}=\\mathbf{d},\\qquad \\mathbf{y}=(u_1^{j+1},\\dots,u_{n-1}^{j+1})^{T}`} />
                    {showSystemMatrix ? (
                      <MathBlock tex={systemTex(implicitSystemSize, result.implicitTrace[0].a, result.implicitTrace[0].b, result.implicitTrace[0].c, result.implicitTrace.map((row) => row.d))} />
                    ) : (
                      <p className="text-sm text-muted">{t('heat.matrix_too_large')}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-ink">{t('heat.sweep_title')}</span>
                    <MathBlock tex="\text{pivot}_k = a\,u_{k-1} + b,\quad u_k=\dfrac{-c}{\text{pivot}_k},\quad v_k=\dfrac{d_k-a\,v_{k-1}}{\text{pivot}_k}" />
                    <MathBlock tex="y_{n-1}=v_{n-1},\qquad y_k=u_k\,y_{k+1}+v_k" />
                    <div className="w-full overflow-x-auto rounded-lg border border-line">
                      <table className="w-full min-w-[640px] border-collapse font-mono text-[12px]">
                        <thead>
                          <tr className="bg-bg-2 text-muted">
                            {['k', 'xₖ', 'a', 'b', 'c', 'dₖ', 'pivotₖ', 'uₖ', 'vₖ', 'yₖ'].map((head) => (
                              <th key={head} className="border-b border-line px-2 py-1.5 text-right first:text-left">{head}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {result.implicitTrace.map((row) => (
                            <tr key={row.i}>
                              <td className="border-b border-line px-2 py-1 text-left">{row.i}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.x)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.a)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.b)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.c)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.d)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.pivot)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.u)}</td>
                              <td className="border-b border-line px-2 py-1 text-right">{fmt(row.v)}</td>
                              <td className="border-b border-line px-2 py-1 text-right font-semibold text-brand">{fmt(row.y)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <LayerTable
                    xs={result.xs}
                    ts={result.ts}
                    layers={result.implicit}
                    title={t('heat.implicit_all_layers')}
                  />
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow={t('heat.step5_eyebrow')} title={t('heat.step5_title')} idx="05" />
                <div className="space-y-4">
                  <div className="w-full overflow-x-auto rounded-lg border border-line">
                    <table className="w-full min-w-[480px] border-collapse font-mono text-[12px]">
                      <caption className="px-3 py-2 text-left text-xs font-semibold text-ink">{t('heat.final_layer_caption', { t: fmt(result.ts[lastIndex]) })}</caption>
                      <thead>
                        <tr className="bg-bg-2 text-muted">
                          <th className="border-b border-line px-2 py-1.5 text-left">xᵢ</th>
                          <th className="border-b border-line px-2 py-1.5 text-right">{t('heat.col_implicit')}</th>
                          <th className="border-b border-line px-2 py-1.5 text-right">{t('heat.col_explicit')}</th>
                          {finalExact ? <th className="border-b border-line px-2 py-1.5 text-right">{t('heat.col_exact')}</th> : null}
                          {finalExact ? <th className="border-b border-line px-2 py-1.5 text-right">{t('heat.col_err')}</th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {result.xs.map((x, i) => (
                          <tr key={i}>
                            <td className="border-b border-line px-2 py-1 text-left">{fmt(x)}</td>
                            <td className="border-b border-line px-2 py-1 text-right font-semibold text-brand">{fmt(finalImplicitRow[i])}</td>
                            <td className={`border-b border-line px-2 py-1 text-right ${explicitBlowUp ? 'text-orange-600 dark:text-orange-400' : 'text-cyan'}`}>{fmt(finalExplicitRow[i])}</td>
                            {finalExact ? <td className="border-b border-line px-2 py-1 text-right">{fmt(finalExact[i])}</td> : null}
                            {finalExact ? <td className="border-b border-line px-2 py-1 text-right">{fmt(Math.abs(finalImplicitRow[i] - finalExact[i]))}</td> : null}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {result.exact ? (
                    <LineChart
                      xs={result.xs}
                      series={[
                        { label: t('heat.series_exact'), values: result.exact[lastIndex], color: 'currentColor', dashed: true },
                        { label: t('heat.series_implicit'), values: finalImplicitRow, color: 'var(--brand)' },
                        ...(explicitBlowUp ? [] : [{ label: t('heat.series_explicit'), values: finalExplicitRow, color: 'var(--cyan, #06b6d4)' }]),
                      ]}
                      xLabel="x"
                      yLabel={`u(x, ${fmt(result.ts[lastIndex])})`}
                    />
                  ) : (
                    <LineChart
                      xs={result.xs}
                      series={[
                        { label: t('heat.series_implicit'), values: finalImplicitRow, color: 'var(--brand)' },
                        ...(explicitBlowUp ? [] : [{ label: t('heat.series_explicit'), values: finalExplicitRow, color: 'var(--cyan, #06b6d4)' }]),
                      ]}
                      xLabel="x"
                      yLabel={`u(x, ${fmt(result.ts[lastIndex])})`}
                    />
                  )}

                  <PsNote variant="cyan">
                    {t('heat.summary_note')}
                  </PsNote>
                </div>
              </PsPanel>
            </>
          )}
        </div>
      </div>
      </div>
  );
}
