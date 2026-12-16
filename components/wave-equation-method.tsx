'use client';

import { useMemo, useState, type FormEvent } from 'react';
import katex from 'katex';
import { useI18n } from '@/components/i18n-provider';
import { useScrollToResult } from '@/components/ui/use-scroll-to-result';
import { PsMap, PsNote, PsPanel, PsPanelHead, PsStrip } from '@/components/ui/print-stream';
import { useToast } from '@/components/ui/toast';
import {
  EMPTY_WAVE_INPUT,
  WAVE_PRESETS,
  solveWave,
  type WaveInput,
  type WaveResult,
  type WaveStepRow,
} from '@/lib/wave-equation';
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

// Negative numbers go in parentheses inside substituted formulas
const texArg = (value: number): string => (value < 0 ? `\\left(${texNum(value)}\\right)` : texNum(value));

// Live LaTeX of the typed problem; empty fields fall back to generic symbols
function fieldTerm(source: string, fallback: string): TexTerm {
  if (!source.trim()) return { tex: fallback, atomic: true };
  try {
    return exprTex(source);
  } catch {
    return { tex: '\\text{?}', atomic: true };
  }
}

// The problem as one brace-enclosed system, redrawn on every keystroke.
function problemSystemTex(input: WaveInput): string {
  const c = fieldTerm(input.c, 'c');
  const cTerm = c.tex === '1' ? '' : c.atomic ? `${c.tex}^2\\,` : `\\left(${c.tex}\\right)^2\\,`;
  const f = fieldTerm(input.f, '0');
  const a = fieldTerm(input.a, 'a');
  const b = fieldTerm(input.b, 'b');
  const T = fieldTerm(input.T, 'T');
  const lines = [
    `u_{tt} = ${cTerm}u_{xx} + ${f.tex}`,
    `u(x,0) = ${fieldTerm(input.phi1, '\\varphi_1(x)').tex}`,
    `u_t(x,0) = ${fieldTerm(input.phi2, '\\varphi_2(x)').tex}`,
    `u(${a.tex},t) = ${fieldTerm(input.left, '\\psi_1(t)').tex}`,
    `u(${b.tex},t) = ${fieldTerm(input.right, '\\psi_2(t)').tex}`,
    `D:\\ x\\in[${a.tex},${b.tex}],\\ t\\in[0,${T.tex}]`,
  ];
  return `\\left\\{\\begin{array}{l}${lines.join(' \\\\[0.35em] ')}\\end{array}\\right.`;
}

function MathBlock({ tex, displayMode = true }: { tex: string; displayMode?: boolean }) {
  const markup = useMemo(
    () => katex.renderToString(tex, { throwOnError: false, displayMode }),
    [tex, displayMode],
  );
  return (
    <div
      className="w-full max-w-full overflow-x-auto text-ink [&_.katex-display]:!my-1 [&_.katex-display]:!w-max [&_.katex-display]:!min-w-full"
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

function StatBox({ label, tex, hint }: { label: string; tex: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-line bg-bg-2 px-3 py-3">
      <span className="block font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-muted">{label}</span>
      <div className="mt-1.5 text-ink">
        <MathBlock tex={tex} displayMode={false} />
      </div>
      {hint && <span className="mt-1 block text-[11px] leading-snug text-muted">{hint}</span>}
    </div>
  );
}

type Translate = ReturnType<typeof useI18n>['t'];

// u(x) profile of one time layer: numerical (solid) and exact (dashed) when available.
function WaveProfile({ result, t }: { result: WaveResult; t: Translate }) {
  const [layer, setLayer] = useState(result.m);
  const [scheme, setScheme] = useState<'explicit' | 'implicit'>('explicit');
  const j = Math.min(layer, result.m);
  const W = 640;
  const H = 300;
  const pad = { l: 56, r: 20, t: 18, b: 40 };
  const numeric = scheme === 'implicit' ? result.implicit[j] : result.layers[j];
  const exactRow = result.exact ? result.exact[j] : null;
  const values = [...numeric, ...(exactRow ?? [])].filter((v) => Number.isFinite(v));
  let yMin = Math.min(...values, 0);
  let yMax = Math.max(...values, 0);
  if (yMax - yMin < 1e-9) { yMax += 1; yMin -= 1; }
  const span = yMax - yMin;
  yMin -= span * 0.08;
  yMax += span * 0.08;
  const xMin = result.a;
  const xMax = result.b;
  const px = (x: number) => pad.l + ((x - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
  const py = (y: number) => pad.t + ((yMax - y) / (yMax - yMin)) * (H - pad.t - pad.b);
  const path = (row: number[]) =>
    row.map((y, i) => `${i === 0 ? 'M' : 'L'}${px(result.xs[i]).toFixed(2)},${py(y).toFixed(2)}`).join(' ');
  const zeroY = py(0);
  const ticksY = Array.from({ length: 5 }, (_, k) => yMin + ((yMax - yMin) * k) / 4);
  const ticksX = Array.from({ length: 5 }, (_, k) => xMin + ((xMax - xMin) * k) / 4);

  return (
    <div className="rounded-lg border border-line bg-bg-2 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-muted">
          {t('wave.chart_title')} · t = {fmt(result.ts[j])}
        </span>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted">
          <div className="inline-flex overflow-hidden rounded-md border border-line" role="group" aria-label={t('wave.scheme_label')}>
            {(['explicit', 'implicit'] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={scheme === key}
                onClick={() => setScheme(key)}
                className={`px-2.5 py-1 text-[11px] font-semibold ${scheme === key ? 'bg-brand-soft text-brand-ink' : 'bg-panel text-muted hover:text-ink'}`}
              >
                {key === 'explicit' ? t('wave.scheme_explicit') : t('wave.scheme_implicit')}
              </button>
            ))}
          </div>
          <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-5 bg-brand" />{t('wave.chart_numeric')}</span>
          {exactRow && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-5 border-t-2 border-dashed border-cyan" />{t('wave.chart_exact')}
            </span>
          )}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={t('wave.chart_title')}>
        {ticksY.map((y, k) => (
          <g key={`y${k}`}>
            <line x1={pad.l} x2={W - pad.r} y1={py(y)} y2={py(y)} className="stroke-line" strokeWidth={1} />
            <text x={pad.l - 8} y={py(y) + 4} textAnchor="end" className="fill-muted" fontSize={11}>{fmt(y)}</text>
          </g>
        ))}
        {ticksX.map((x, k) => (
          <text key={`x${k}`} x={px(x)} y={H - pad.b + 18} textAnchor="middle" className="fill-muted" fontSize={11}>{fmt(x)}</text>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={zeroY} y2={zeroY} className="stroke-muted" strokeWidth={1} opacity={0.5} />
        <line x1={pad.l} x2={pad.l} y1={pad.t} y2={H - pad.b} className="stroke-muted" strokeWidth={1} />
        <path d={path(numeric)} fill="none" className="stroke-brand" strokeWidth={4} opacity={0.55} />
        {numeric.map((y, i) => (
          <circle key={i} cx={px(result.xs[i])} cy={py(y)} r={3} className="fill-brand" />
        ))}
        {exactRow && (
          <path d={path(exactRow)} fill="none" className="stroke-cyan" strokeWidth={2} strokeDasharray="6 5" opacity={0.95} />
        )}
        <text x={W / 2} y={H - 4} textAnchor="middle" className="fill-muted" fontSize={12}>x</text>
      </svg>
      <label className="mt-3 flex items-center gap-3 text-xs text-muted">
        <span className="shrink-0 font-mono">{t('wave.chart_time')}</span>
        <input
          type="range"
          min={0}
          max={result.m}
          step={1}
          value={j}
          onChange={(event) => setLayer(Number(event.target.value))}
          className="w-full accent-[var(--brand)]"
          aria-label={t('wave.chart_time')}
        />
        <span className="w-20 shrink-0 text-right font-mono tabular-nums text-ink">j = {j}</span>
      </label>
    </div>
  );
}

function Badge({ ok, okText, badText }: { ok: boolean; okText: string; badText: string }) {
  const cls = ok
    ? 'border-cyan/40 bg-cyan-soft text-cyan'
    : 'border-brand/40 bg-brand-soft text-brand';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[.08em] ${cls}`}>
      {ok ? okText : badText}
    </span>
  );
}


function LayerTable({ xs, ts, layers, title }: {
  xs: number[];
  ts: number[];
  layers: number[][];
  title: string;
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
          {layers.map((layer, j) => (
            <tr key={j}>
              <td className="border-b border-line px-2 py-1 text-left text-muted">{j} · {fmt(ts[j])}</td>
              {layer.map((value, i) => (
                <td key={i} className="border-b border-line px-2 py-1 text-right tabular-nums">{fmt(value)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Substituted formula for one node: u_i² = 2u_i¹ − u_i⁰ + σ²(u_{i+1}¹ − 2u_i¹ + u_{i−1}¹) + τ²f_i¹
function nodeTex(row: WaveStepRow, sigma: number, tau: number): string {
  const s2 = sigma * sigma;
  const t2 = tau * tau;
  const bracket = `\\left(${texArg(row.rightNb)} - 2\\cdot ${texArg(row.cur)} + ${texArg(row.leftNb)}\\right)`;
  return [
    `u_{${row.i}}^{2} = 2\\cdot ${texArg(row.cur)} - ${texArg(row.prev)}`,
    `\\quad + ${texNum(s2)}\\cdot ${bracket}`,
    `\\quad + ${texNum(t2)}\\cdot ${texArg(row.f)}`,
    `\\quad = ${texNum(row.next)}`,
  ].join(' ');
}

export function WaveEquationMethod() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [input, setInput] = useState<WaveInput>(EMPTY_WAVE_INPUT);
  const [result, setResult] = useState<WaveResult | null>(null);
  const resultRef = useScrollToResult(result);

  const update = (key: keyof WaveInput, value: string) => {
    setInput((current) => ({ ...current, [key]: value }));
    setResult(null);
  };

  const calculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const solved = solveWave(input);
      setResult(solved);
      if (!solved.stable) {
        showToast('warning', t('wave.warn_unstable', { sigma: fmt(solved.sigma) }));
      }
      if (Math.abs(solved.cornerGaps.left) > 1e-12 || Math.abs(solved.cornerGaps.right) > 1e-12) {
        showToast('warning', t('wave.warn_corner_gap'));
      }
    } catch (cause) {
      setResult(null);
      showToast('error', cause instanceof Error ? cause.message : t('wave.err_unknown'));
    }
  };

  const loadPreset = (id: string) => {
    const preset = WAVE_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setInput(preset.input);
    setResult(null);
  };

  const clearInputs = () => {
    setInput(EMPTY_WAVE_INPUT);
    setResult(null);
  };

  const domainFields: Array<{ key: keyof WaveInput; label: string; where: string; example: string }> = [
    { key: 'c', label: 'c', where: t('wave.where_c'), example: '1' },
    { key: 'a', label: 'a', where: t('wave.where_a'), example: '0' },
    { key: 'b', label: 'b', where: t('wave.where_b'), example: '1' },
    { key: 'T', label: 'T', where: t('wave.where_T'), example: '1' },
    { key: 'n', label: 'n', where: t('wave.where_n'), example: '6' },
    { key: 'm', label: 'm', where: t('wave.where_m'), example: '10' },
  ];

  const equationFields: Array<{ key: keyof WaveInput; label: string; where: string; example: string }> = [
    { key: 'f', label: 'f(x,t)', where: t('wave.where_f'), example: '0' },
    { key: 'phi1', label: 'φ₁(x)', where: t('wave.where_phi1'), example: 'sin(pi*x)' },
    { key: 'phi2', label: 'φ₂(x)', where: t('wave.where_phi2'), example: '0' },
    { key: 'left', label: 'ψ₁(t)', where: t('wave.where_left'), example: '0' },
    { key: 'right', label: 'ψ₂(t)', where: t('wave.where_right'), example: '0' },
    { key: 'exact', label: t('wave.label_exact'), where: t('wave.where_exact'), example: 'sin(pi*x)*cos(pi*t)' },
  ];

  const systemTex = useMemo(() => problemSystemTex(input), [input]);

  return (
    <div className="relative mx-auto max-w-[1160px] px-0 pb-12 sm:px-2 md:px-4">
      <PsStrip eyebrow={t('wave.type_tag')} id="PDE" name={t('wave.strip')} />

      <section className="my-2 sm:my-4">
        <span className="block font-mono text-[11px] font-semibold uppercase tracking-[.12em] text-muted sm:text-xs">
          {t('wave.eyebrow')}
        </span>
        <h1 className="my-2.5 text-[clamp(26px,5vw,56px)] font-bold leading-[1.05] tracking-[-.04em] break-words">
          {t('wave.title')} <em className="not-italic text-cyan">{t('wave.titleHighlight')}</em>
        </h1>
        <p className="m-0 max-w-[620px] text-[14px] leading-relaxed text-muted sm:text-[16px]">{t('wave.lead')}</p>
      </section>

      <PsMap
        eyebrow={t('wave.map_eyebrow')}
        title={t('wave.map_title')}
        steps={[
          { n: '01', t: t('wave.map_1_t'), s: t('wave.map_1_s') },
          { n: '02', t: t('wave.map_2_t'), s: t('wave.map_2_s') },
          { n: '03', t: t('wave.map_3_t'), s: t('wave.map_3_s') },
        ]}
      />

      <div className="min-w-0 space-y-[18px]">

        <aside className="mx-auto w-full min-w-0 max-w-3xl space-y-[18px]">
          <PsPanel>
            <PsPanelHead eyebrow={t('wave.input_eyebrow')} title={t('wave.input_title')} idx="01" />
            <div className="mb-4 overflow-x-auto rounded-lg border border-line bg-bg-2 px-4 py-4 text-center">
              <MathBlock tex={systemTex} />
            </div>
            <div className="mb-4 space-y-2">
              <span className="block text-xs font-semibold text-ink">{t('wave.presets_label')}</span>
              <div className="flex flex-wrap gap-2">
                {WAVE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset.id)}
                    className="rounded-md border border-line bg-bg-2 px-3 py-1.5 text-left text-xs font-semibold text-ink hover:border-brand"
                  >
                    {preset.id === 'notebook' ? t('wave.preset_notebook') : t('wave.preset_standing')}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={calculate} className="space-y-5">
              <fieldset className="space-y-3">
                <legend className="mb-2 text-xs font-semibold uppercase tracking-[.1em] text-muted">{t('wave.legend_domain')}</legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {domainFields.map(({ key, label, where, example }) => (
                    <label key={key} className="block min-w-0">
                      <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-semibold text-ink">
                        <span className="font-mono text-sm">{label}</span>
                        <span className="font-mono text-[11px] font-normal text-muted">{t('wave.example_prefix', { example })}</span>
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
                <legend className="mb-2 text-xs font-semibold uppercase tracking-[.1em] text-muted">{t('wave.legend_equation')}</legend>
                {equationFields.map(({ key, label, where, example }) => (
                  <label key={key} className="block min-w-0">
                    <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-semibold text-ink">
                      <span className="font-mono text-sm">{label}</span>
                      <span className="font-mono text-[11px] font-normal text-muted">{t('wave.example_prefix', { example })}</span>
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

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  className="rounded-md bg-brand px-4 py-2 text-sm font-bold text-brand-ink hover:opacity-90"
                >
                  {t('wave.calculate')}
                </button>
                <button
                  type="button"
                  onClick={clearInputs}
                  className="rounded-md border border-line bg-bg-2 px-4 py-2 text-sm font-semibold text-ink hover:border-brand"
                >
                  {t('wave.clear')}
                </button>
              </div>
            </form>
          </PsPanel>
        </aside>
        <div ref={resultRef} className="min-w-0 scroll-mt-24 space-y-[18px]">
          {!result && (
            <PsPanel>
              <PsPanelHead eyebrow={t('wave.step1_eyebrow')} title={t('wave.empty_title')} idx="00" />
              <p className="m-0 text-sm leading-relaxed text-muted">{t('wave.empty_lead')}</p>
            </PsPanel>
          )}

          {result && (
            <>
              <PsPanel>
                <PsPanelHead eyebrow={t('wave.step1_eyebrow')} title={t('wave.step1_title')} idx="01" />
                <p className="mb-4 text-sm leading-relaxed text-muted">{t('wave.params_desc')}</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <StatBox label="h" tex={`h = \\dfrac{b-a}{n} = ${texNum(result.h)}`} />
                  <StatBox label="τ" tex={`\\tau = \\dfrac{T}{m} = ${texNum(result.tau)}`} />
                  <StatBox label="σ = cτ/h" tex={`\\sigma = \\dfrac{c\\tau}{h} = ${texNum(result.sigma)}`} hint={t('wave.sigma_hint')} />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Badge
                    ok={result.stable}
                    okText={t('wave.badge_stable')}
                    badText={t('wave.badge_unstable')}
                  />
                  <span className="text-xs leading-relaxed text-muted">
                    {result.stable ? t('wave.stable_note') : t('wave.unstable_note')}
                  </span>
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow={t('wave.step2_eyebrow')} title={t('wave.step2_title')} idx="02" />
                <p className="mb-3 text-sm leading-relaxed text-muted">{t('wave.step2_desc')}</p>
                <h4 className="mb-2 mt-1 text-sm font-semibold text-ink">{t('wave.explicit_title')}</h4>
                <div className="overflow-x-auto rounded-lg border border-line bg-bg-2 px-3 py-3">
                  <MathBlock tex={`u_i^{j+1} = 2u_i^{j} - u_i^{j-1} + \\sigma^2\\left(u_{i+1}^{j} - 2u_i^{j} + u_{i-1}^{j}\\right) + \\tau^2 f(x_i,t_j)`} />
                </div>
                <h4 className="mb-2 mt-5 text-sm font-semibold text-ink">{t('wave.implicit_title')}</h4>
                <p className="mb-2 text-sm leading-relaxed text-muted">{t('wave.implicit_desc')}</p>
                <div className="overflow-x-auto rounded-lg border border-line bg-bg-2 px-3 py-3">
                  <MathBlock tex={`-\\tfrac{\\sigma^2}{4}\\,u_{i-1}^{j+1} + \\left(1+\\tfrac{\\sigma^2}{2}\\right)u_i^{j+1} - \\tfrac{\\sigma^2}{4}\\,u_{i+1}^{j+1} = 2u_i^{j} - u_i^{j-1} + \\tfrac{\\sigma^2}{2}\\left(u_{i+1}^{j} - 2u_i^{j} + u_{i-1}^{j}\\right) + \\tfrac{\\sigma^2}{4}\\left(u_{i+1}^{j-1} - 2u_i^{j-1} + u_{i-1}^{j-1}\\right) + \\tau^2 f(x_i,t_j)`} />
                </div>
                <p className="mb-0 mt-2 text-xs leading-relaxed text-muted">{t('wave.implicit_note')}</p>
                <p className="mb-2 mt-5 text-sm leading-relaxed text-muted">{t('wave.init_desc')}</p>
                <div className="overflow-x-auto rounded-lg border border-line bg-bg-2 px-3 py-3">
                  <MathBlock tex={`u_i^{0} = \\varphi_1(x_i), \\qquad u_i^{1} = u_i^{0} + \\tau\\,\\varphi_2(x_i)`} />
                </div>
                <div className="mt-4">
                  <LayerTable
                    xs={result.xs}
                    ts={[0, result.tau]}
                    layers={[result.layers[0], result.layers[1]]}
                    title={t('wave.init_title')}
                  />
                </div>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow={t('wave.step3_eyebrow')} title={t('wave.step3_title')} idx="03" />
                <p className="mb-4 text-sm leading-relaxed text-muted">{t('wave.step3_desc')}</p>
                {result.firstStep.length === 0 ? (
                  <p className="m-0 text-sm text-muted">{t('wave.first_empty')}</p>
                ) : (
                  <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                    {result.firstStep.map((row) => (
                      <div key={row.i} className="rounded-lg border border-line bg-bg-2 px-3 py-3">
                        <span className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-muted">
                          {t('wave.node_label', { i: row.i, x: fmt(row.x) })}
                        </span>
                        <div className="overflow-x-auto">
                          <MathBlock tex={nodeTex(row, result.sigma, result.tau)} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <p className="mb-0 mt-4 text-xs leading-relaxed text-muted">{t('wave.first_desc')}</p>
              </PsPanel>

              <PsPanel>
                <PsPanelHead eyebrow={t('wave.step4_eyebrow')} title={t('wave.step4_title')} idx="04" />
                <p className="mb-4 text-sm leading-relaxed text-muted">{t('wave.step4_desc')}</p>
                <div className="mb-4">
                  <WaveProfile result={result} t={t} />
                </div>
                {result.exact ? (
                  <div className="space-y-4">
                    <LayerTable xs={result.xs} ts={result.ts} layers={result.layers} title={t('wave.explicit_table_title')} />
                    <LayerTable xs={result.xs} ts={result.ts} layers={result.implicit} title={t('wave.implicit_table_title')} />
                    <LayerTable xs={result.xs} ts={result.ts} layers={result.exact} title={t('wave.exact_title')} />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <LayerTable xs={result.xs} ts={result.ts} layers={result.layers} title={t('wave.explicit_table_title')} />
                    <LayerTable xs={result.xs} ts={result.ts} layers={result.implicit} title={t('wave.implicit_table_title')} />
                  </div>
                )}
              </PsPanel>

              {result.exact && result.errorFinal !== null && result.errorAll !== null && result.implicitErrorFinal !== null && result.implicitErrorAll !== null && (
                <PsPanel>
                  <PsPanelHead eyebrow={t('wave.step5_eyebrow')} title={t('wave.step5_title')} idx="05" />
                  <p className="mb-4 text-sm leading-relaxed text-muted">{t('wave.step5_desc')}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <StatBox label={`${t('wave.explicit_title')} · ${t('wave.err_final')}`} tex={`\\max_i\\left|u_i^{m}-u(x_i,T)\\right| = ${texNum(result.errorFinal)}`} />
                    <StatBox label={`${t('wave.explicit_title')} · ${t('wave.err_all')}`} tex={`\\max_{i,j}\\left|u_i^{j}-u(x_i,t_j)\\right| = ${texNum(result.errorAll)}`} />
                    <StatBox label={`${t('wave.implicit_title')} · ${t('wave.err_final')}`} tex={`\\max_i\\left|u_i^{m}-u(x_i,T)\\right| = ${texNum(result.implicitErrorFinal)}`} />
                    <StatBox label={`${t('wave.implicit_title')} · ${t('wave.err_all')}`} tex={`\\max_{i,j}\\left|u_i^{j}-u(x_i,t_j)\\right| = ${texNum(result.implicitErrorAll)}`} />
                  </div>
                </PsPanel>
              )}

              <PsNote>{t('wave.note_first_order')}</PsNote>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
