'use client';

import { useMemo, useState, type FormEvent } from 'react';
import katex from 'katex';
import { useScrollToResult } from '@/components/ui/use-scroll-to-result';
import { PsMap, PsNote, PsPanel, PsPanelHead, PsStrip } from '@/components/ui/print-stream';
import { DEFAULT_HEAT_INPUT, HEAT_PRESETS, solveHeat, type HeatInput, type HeatResult } from '@/lib/heat-equation';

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

function GridFigure({ result }: { result: HeatResult }) {
  const n = result.xs.length - 1;
  const m = result.ts.length - 1;
  if ((n + 1) * (m + 1) > 400) {
    return <p className="text-sm text-muted">To‘r juda katta, chizma ko‘rsatilmaydi. Hisob jadvallari to‘liq.</p>;
  }
  const width = 720;
  const height = 360;
  const padX = 56;
  const padY = 36;
  const sx = (i: number) => padX + (i / n) * (width - 2 * padX);
  const sy = (j: number) => height - padY - (j / m) * (height - 2 * padY);
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-line bg-bg-2 p-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[520px] w-full" role="img" aria-label="Hisob to‘ri">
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
        <span className="inline-flex items-center gap-2"><i className="inline-block size-2.5 rounded-full bg-cyan" />t₀ — boshlang‘ich shart</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block size-2.5 rounded-full bg-amber-500" />chegaraviy nuqtalar</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block size-2.5 rounded-full bg-ink" />ichki nuqtalar (hisoblanadi)</span>
        <span className="inline-flex items-center gap-2"><i className="inline-block h-3 w-4 rounded-sm border border-dashed border-brand" />birinchi qadam shabloni</span>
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
  const [input, setInput] = useState<HeatInput>(DEFAULT_HEAT_INPUT);
  const [result, setResult] = useState<HeatResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resultRef = useScrollToResult(result);

  const update = (key: keyof HeatInput, value: string) => {
    setInput((current) => ({ ...current, [key]: value }));
    setResult(null);
    setError(null);
  };

  const calculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setResult(solveHeat(input));
      setError(null);
    } catch (cause) {
      setResult(null);
      setError(cause instanceof Error ? cause.message : 'Noma’lum xatolik');
    }
  };

  const loadPreset = (id: string) => {
    const preset = HEAT_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setInput(preset.input);
    setResult(null);
    setError(null);
  };

  const numericFields: Array<{ key: keyof HeatInput; label: string; where: string; example: string }> = [
    { key: 'c2', label: 'c²', where: 'Tenglamadagi u_xx oldidagi koeffitsient', example: '1' },
    { key: 'a', label: 'a', where: 'x ning chap chegarasi', example: '0' },
    { key: 'b', label: 'b', where: 'x ning o‘ng chegarasi', example: '1' },
    { key: 'T', label: 'T', where: 'D sohadagi t ning yuqori chegarasi', example: '1' },
    { key: 'n', label: 'n', where: 'x bo‘yicha bo‘linishlar soni (h = (b−a)/n)', example: '5' },
    { key: 'm', label: 'm', where: 't bo‘yicha bo‘linishlar soni (τ = T/m)', example: '10' },
  ];
  const functionFields: Array<{ key: keyof HeatInput; label: string; where: string; example: string }> = [
    { key: 'f', label: 'f(x, t)', where: 'Tenglamadagi u_t = c²u_xx + f(x,t) dagi f, tenglik belgisidan keyingi qism', example: '4*t^3 - 12*x^2' },
    { key: 'u0', label: 'u(x, 0)', where: 'Boshlang‘ich shart: u(x,0) = … ', example: 'x^4' },
    { key: 'left', label: 'u(a, t)', where: 'Chap chegaraviy shart: u(0,t) = …', example: 't^4' },
    { key: 'right', label: 'u(b, t)', where: 'O‘ng chegaraviy shart: u(1,t) = …', example: '1 + t^4' },
    { key: 'exact', label: 'Aniq yechim', where: 'Ixtiyoriy: agar masalada aniq yechim berilsa, u(x,t) = …', example: 'x^4 + t^4' },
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
      <PsStrip eyebrow="PDE / PARABOLIC" id="PDE" name="Issiqlik tenglamasi" />
      <section className="flex flex-wrap items-end justify-between gap-4 sm:gap-6 my-2 sm:my-4">
        <div className="min-w-0 max-w-[620px]">
          <span className="block font-mono text-[11px] sm:text-xs font-semibold tracking-[.12em] uppercase text-muted">
            Parabolik tenglama · To‘r usuli
          </span>
          <h1 className="my-2 text-[clamp(26px,5vw,56px)] font-bold leading-[1.05] tracking-[-.04em] break-words">
            Issiqlik tenglamasi: <em className="not-italic text-cyan">ochiq va oshkormas sxema</em>
          </h1>
          <p className="m-0 text-muted text-[14px] sm:text-[16px] leading-relaxed">
            Vaqt bo‘yicha o‘zgaruvchan jarayonni chekli ayirmalar bilan yeching: har bir qadamni qo‘lda ko‘rinadigan shaklda kuzating.
          </p>
        </div>
        <div className="relative shrink-0 rounded-[10px] border border-line bg-panel px-3 py-2 shadow-[var(--shadow)]">
          <span className="block font-mono text-base sm:text-lg font-semibold text-ink">
            <InlineTex tex="u_t = c^2\, u_{xx} + f(x,t)" />
          </span>
          <small className="mt-1 block font-mono text-[11px] text-muted">ochiq (oshkor) va oshkormas sxemalar</small>
        </div>
      </section>
      <PsMap
        eyebrow="Usul xaritasi"
        title="3 ta asosiy qadam"
        steps={[
          { n: '01', t: 'To‘r va shartlar', s: 'h, τ, xᵢ, tⱼ va boshlang‘ich–chegaraviy shartlar' },
          { n: '02', t: 'Ochiq sxema', s: 'Keyingi qatlam bevosita oldingi qatlamdan topiladi; barqarorlik sharti r ≤ 1/2' },
          { n: '03', t: 'Oshkormas sxema', s: 'Har qatlamda uch diagonalli tenglamalar sistemasi, haydash usuli bilan yechiladi' },
        ]}
      />

      <div className="min-w-0 space-y-[18px]">
        <aside className="mx-auto w-full min-w-0 max-w-3xl space-y-[18px]">
          <PsPanel>
            <PsPanelHead eyebrow="Kirish" title="Parametrlarni kiriting" idx="01" />
            <div className="mb-4 space-y-2">
              <span className="block text-xs font-semibold text-ink">Namunaviy misollar:</span>
              <div className="flex flex-wrap gap-2">
                {HEAT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset.id)}
                    className="rounded-md border border-line bg-bg-2 px-3 py-1.5 text-left text-xs font-semibold text-ink hover:border-brand"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={calculate} className="space-y-5">
              <fieldset className="space-y-3">
                <legend className="mb-2 text-xs font-semibold uppercase tracking-[.1em] text-muted">1. Sohа va to‘r</legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {numericFields.map(({ key, label, where, example }) => (
                    <label key={key} className="block min-w-0">
                      <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-semibold text-ink">
                        <span className="font-mono text-sm">{label}</span>
                        <span className="font-mono text-[11px] font-normal text-muted">masalan: {example}</span>
                      </span>
                      <input
                        name={key}
                        type="text"
                        inputMode="decimal"
                        value={input[key]}
                        onChange={(event) => update(key, event.target.value)}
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
                <legend className="mb-2 text-xs font-semibold uppercase tracking-[.1em] text-muted">2. Tenglama va shartlar</legend>
                {functionFields.map(({ key, label, where, example }) => (
                  <label key={key} className="block min-w-0">
                    <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-semibold text-ink">
                      <span className="font-mono text-sm">{label}</span>
                      <span className="font-mono text-[11px] font-normal text-muted">masalan: {example}</span>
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
                  Hisoblash
                </button>
              </div>
              {error ? <p role="alert" className="text-sm text-orange-600 dark:text-orange-400">{error}</p> : null}
            </form>
          </PsPanel>
        </aside>

        <div ref={resultRef} className="min-w-0 scroll-mt-24 space-y-[18px]">
          {!result ? (
            <PsPanel>
              <PsPanelHead eyebrow="Natija" title="Hisob hali boshlanmagan" idx="—" />
              <p className="text-sm text-muted">Parametrlarni kiriting yoki “Daftar misoli”ni tanlab, “Hisoblash” tugmasini bosing.</p>
            </PsPanel>
          ) : (
            <>
              <PsPanel>
                <PsPanelHead eyebrow="Qadam 01" title="Masala va hisob to‘ri" idx="01" />
                <div className="space-y-4">
                  <MathBlock tex="u_t = c^2 u_{xx} + f(x,t), \quad x\in[a,b],\ t\in[0,T]" />
                  <MathBlock tex={`h=\\dfrac{b-a}{n}=\\dfrac{${texNum(Number(input.b))}-${texNum(Number(input.a))}}{${input.n}}=${texNum(result.h)},\\qquad \\tau=\\dfrac{T}{m}=\\dfrac{${texNum(Number(input.T))}}{${input.m}}=${texNum(result.tau)},\\qquad r=\\dfrac{c^2\\tau}{h^2}=\\dfrac{${texNum(Number(input.c2))}\\cdot ${texNum(result.tau)}}{${texNum(result.h)}^2}=${texNum(result.r)}`} />
                  <MathBlock tex={`x_i=a+ih,\\quad t_j=j\\tau,\\quad u_i^j\\approx u(x_i,t_j)`} />
                  <GridFigure result={result} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-line bg-bg-2 p-3 text-sm">
                      <span className="block text-xs font-semibold text-muted">Kattalik r</span>
                      <span className="font-mono text-lg text-ink">{fmt(result.r)}</span>
                    </div>
                    <div className="rounded-lg border border-line bg-bg-2 p-3 text-sm">
                      <span className="block text-xs font-semibold text-muted">Ochiq sxema uchun τ chegarasi</span>
                      <span className="font-mono text-lg text-ink">τ ≤ {fmt(result.tauLimit)}</span>
                    </div>
                  </div>
                  {hasCornerGap ? (
                    <PsNote variant="orange">
                      Burchak nuqtalarda shartlar bir-biriga zid: u(a,0) − u(a,t)|ₜ₌₀ = {fmt(result.cornerGaps.left)}, u(b,0) − u(b,t)|ₜ₌₀ = {fmt(result.cornerGaps.right)}. Shuning uchun bu shartlarga mos aniq yechim (masalan, 1 + x² + t²) mavjud emas; taqqoslash faqat aniq yechim kiritilganda bajariladi. Masala shartlarini daftar bilan tekshiring.
                    </PsNote>
                  ) : null}
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow="Qadam 02" title="Boshlang‘ich va chegaraviy shartlar" idx="02" />
                <div className="space-y-4">
                  <p className="text-sm text-muted">
                    Boshlang‘ich qatlam <span className="font-mono text-ink">j = 0</span> (t = 0) dan olinadi, har bir qatlamning chetki nuqtalari esa chegaraviy shartlardan:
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
                <PsPanelHead eyebrow="Qadam 03" title="Ochiq (oshkor) sxema" idx="03" />
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <SchemeBadge variant="explicit">Oshkor · ochiq</SchemeBadge>
                    <SchemeBadge variant={explicitBlowUp ? 'explicit' : 'implicit'}>
                      {explicitBlowUp ? 'Turg‘un emas' : result.explicitStable ? 'Turg‘un' : 'Shartli turg‘un'}
                    </SchemeBadge>
                  </div>
                  <p className="text-sm leading-relaxed text-muted">
                    Keyingi qatlamning har bir nuqtasi faqat oldingi qatlamdagi qo‘shni nuqtalar orqali topiladi. Hisob hech qanday tenglamalar sistemasini talab qilmaydi, lekin barqarorlik sharti bor.
                  </p>
                  <MathBlock tex="u_i^{j+1} = u_i^j + r\left(u_{i+1}^j - 2u_i^j + u_{i-1}^j\right) + \tau f(x_i,t_j)" />
                  <MathBlock tex="u_0^{j+1}=u(a,t_{j+1}),\qquad u_n^{j+1}=u(b,t_{j+1})" />
                  {result.explicitStable ? (
                    <PsNote variant="cyan">
                      r = {fmt(result.r)} ≤ 1/2 — ochiq sxema barqaror.
                    </PsNote>
                  ) : (
                    <PsNote variant="orange">
                      r = {fmt(result.r)} &gt; 1/2 — ochiq sxema barqaror emas. Berilgan τ = {fmt(result.tau)} shu sabab mos emas; τ ≤ {fmt(result.tauLimit)} bo‘lishi kerak (yoki m ni oshiring).
                      {explicitBlowUp ? ` Qatlam ${result.explicitDivergedAt} da qiymatlar cheksizlikka aylandi.` : ''}
                    </PsNote>
                  )}

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-ink">Birinchi qadam (j = 0 → 1), raqamlar bilan</span>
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
                    title="Ochiq sxema: barcha qatlamlar"
                    unstableFrom={result.explicitDivergedAt}
                  />
                  <LineChart
                    xs={result.ts}
                    series={[
                      { label: 'Ochiq sxema max|u|', values: result.explicitMax, color: 'var(--cyan, #06b6d4)' },
                      { label: 'Oshkormas sxema max|u|', values: result.implicitMax, color: 'var(--brand)' },
                    ]}
                    xLabel="t"
                    yLabel="log₁₀ max|uᵢʲ|"
                    log
                  />
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow="Qadam 04" title="Oshkormas sxema va haydash usuli" idx="04" />
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <SchemeBadge variant="implicit">Oshkormas · yopiq</SchemeBadge>
                    <SchemeBadge variant="implicit">Har doim turg‘un</SchemeBadge>
                  </div>
                  <p className="text-sm leading-relaxed text-muted">
                    Keyingi qatlamning qo‘shni nuqtalari ham noma’lum bo‘ladi. Har bir qatlam uchun uch diagonalli chiziqli tenglamalar sistemasi yechiladi.
                  </p>
                  <MathBlock tex="-r\,u_{i-1}^{j+1} + (1+2r)\,u_i^{j+1} - r\,u_{i+1}^{j+1} = u_i^j + \tau f(x_i,t_{j+1})" />
                  <MathBlock tex="u_0^{j+1}=u(a,t_{j+1}),\qquad u_n^{j+1}=u(b,t_{j+1})\quad\text{(chegaraviy shartlar tenglamaga o‘tkaziladi)}" />

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-ink">Birinchi qatlam uchun sistema (j = 0 → 1)</span>
                    <MathBlock tex={`-r=${texNum(result.implicitTrace[0]?.a ?? 0)},\\qquad 1+2r=${texNum(result.implicitTrace[0]?.b ?? 0)},\\qquad -r=${texNum(result.implicitTrace[0]?.c ?? 0)}`} />
                    <MathBlock tex={`\\mathbf{A}\\,\\mathbf{y}=\\mathbf{d},\\qquad \\mathbf{y}=(u_1^{j+1},\\dots,u_{n-1}^{j+1})^{T}`} />
                    {showSystemMatrix ? (
                      <MathBlock tex={systemTex(implicitSystemSize, result.implicitTrace[0].a, result.implicitTrace[0].b, result.implicitTrace[0].c, result.implicitTrace.map((row) => row.d))} />
                    ) : (
                      <p className="text-sm text-muted">Sistema matritsasi juda katta, jadvalda ko‘rsatilgan.</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-ink">Haydash (progonka) usuli: birinchi qatlam</span>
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
                    title="Oshkormas sxema: barcha qatlamlar"
                  />
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow="Qadam 05" title="Taqqoslash va yakuniy qatlam" idx="05" />
                <div className="space-y-4">
                  <div className="w-full overflow-x-auto rounded-lg border border-line">
                    <table className="w-full min-w-[480px] border-collapse font-mono text-[12px]">
                      <caption className="px-3 py-2 text-left text-xs font-semibold text-ink">t = {fmt(result.ts[lastIndex])} qatlami</caption>
                      <thead>
                        <tr className="bg-bg-2 text-muted">
                          <th className="border-b border-line px-2 py-1.5 text-left">xᵢ</th>
                          <th className="border-b border-line px-2 py-1.5 text-right">Oshkormas</th>
                          <th className="border-b border-line px-2 py-1.5 text-right">Ochiq</th>
                          {finalExact ? <th className="border-b border-line px-2 py-1.5 text-right">Aniq</th> : null}
                          {finalExact ? <th className="border-b border-line px-2 py-1.5 text-right">|xato| (oshk.)</th> : null}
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
                        { label: 'Aniq yechim', values: result.exact[lastIndex], color: 'currentColor', dashed: true },
                        { label: 'Oshkormas sxema', values: finalImplicitRow, color: 'var(--brand)' },
                        ...(explicitBlowUp ? [] : [{ label: 'Ochiq sxema', values: finalExplicitRow, color: 'var(--cyan, #06b6d4)' }]),
                      ]}
                      xLabel="x"
                      yLabel={`u(x, ${fmt(result.ts[lastIndex])})`}
                    />
                  ) : (
                    <LineChart
                      xs={result.xs}
                      series={[
                        { label: 'Oshkormas sxema', values: finalImplicitRow, color: 'var(--brand)' },
                        ...(explicitBlowUp ? [] : [{ label: 'Ochiq sxema', values: finalExplicitRow, color: 'var(--cyan, #06b6d4)' }]),
                      ]}
                      xLabel="x"
                      yLabel={`u(x, ${fmt(result.ts[lastIndex])})`}
                    />
                  )}

                  <PsNote variant="cyan">
                    Oshkormas sxema har doim barqaror, lekin har qatlamda tenglamalar sistemasini yechish kerak. Ochiq sxema hisob jihatidan oddiy, ammo τ ≤ h²/(2c²) shartiga bog‘liq.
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
