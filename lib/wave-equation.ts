import { compileMath } from '@/lib/math';

// Hyperbolic (wave) problem:
//   u_tt = c² u_xx + f(x, t),  x ∈ [a, b],  t ∈ [0, T]
//   u(x, 0) = φ₁(x),  u_t(x, 0) = φ₂(x),  u(a, t) = ψ₁(t),  u(b, t) = ψ₂(t)
export interface WaveInput {
  c: string;
  a: string;
  b: string;
  T: string;
  n: string;
  m: string;
  f: string;
  phi1: string;
  phi2: string;
  left: string;
  right: string;
  exact: string;
}

// One interior node of the first computed layer (j = 1 → layer 2).
export interface WaveStepRow {
  i: number;
  x: number;
  prev: number; // u_i^0
  cur: number; // u_i^1
  leftNb: number; // u_{i-1}^1
  rightNb: number; // u_{i+1}^1
  f: number; // f(x_i, t_1)
  next: number; // u_i^2
}

export interface WaveResult {
  c: number;
  a: number;
  b: number;
  T: number;
  n: number;
  m: number;
  h: number;
  tau: number;
  sigma: number; // Courant number c·τ/h
  xs: number[];
  ts: number[];
  layers: number[][]; // rows = time layers j = 0..m, cols = x_i
  exact: number[][] | null;
  stable: boolean;
  cornerGaps: { left: number; right: number };
  firstStep: WaveStepRow[];
  errorFinal: number | null;
  errorAll: number | null;
}

type Fn2 = (x: number, t: number) => number;

function parseNumber(value: string, label: string): number {
  const parsed = Number(value);
  if (!value.trim() || !Number.isFinite(parsed)) throw new Error(`${label}: son kiriting`);
  return parsed;
}

function compileFn(expression: string, label: string): Fn2 {
  if (!expression.trim()) throw new Error(`${label}: ifodani kiriting`);
  const compiled = compileMath(expression);
  if (!compiled) throw new Error(`${label}: noto‘g‘ri ifoda — ${expression}`);
  return (x, t) => {
    const value = Number(compiled.evaluate({ x, t }));
    if (!Number.isFinite(value)) throw new Error(`${label}: (x=${x}, t=${t}) nuqtada aniqlanmagan`);
    return value;
  };
}

export function solveWave(input: WaveInput): WaveResult {
  const c = parseNumber(input.c, 'c');
  const a = parseNumber(input.a, 'a');
  const b = parseNumber(input.b, 'b');
  const T = parseNumber(input.T, 'T');
  const n = parseNumber(input.n, 'n');
  const m = parseNumber(input.m, 'm');
  if (c <= 0) throw new Error('c musbat bo‘lishi kerak');
  if (b <= a) throw new Error('b a dan katta bo‘lishi kerak');
  if (T <= 0) throw new Error('T musbat bo‘lishi kerak');
  if (!Number.isInteger(n) || n < 2 || n > 60) throw new Error('n butun son bo‘lsin (2–60)');
  if (!Number.isInteger(m) || m < 2 || m > 400) throw new Error('m butun son bo‘lsin (2–400)');

  const f = compileFn(input.f, 'f(x, t)');
  const phi1 = compileFn(input.phi1, 'u(x, 0)');
  const phi2 = compileFn(input.phi2, 'u_t(x, 0)');
  const psi1 = compileFn(input.left, 'u(a, t)');
  const psi2 = compileFn(input.right, 'u(b, t)');
  const exactFn = input.exact.trim() ? compileFn(input.exact, 'aniq yechim') : null;

  const h = (b - a) / n;
  const tau = T / m;
  const sigma = (c * tau) / h;
  const xs = Array.from({ length: n + 1 }, (_, i) => a + i * h);
  const ts = Array.from({ length: m + 1 }, (_, j) => j * tau);
  const sigma2 = sigma * sigma;
  const tau2 = tau * tau;

  // Layer 0: u_i^0 = φ₁(x_i)
  const layer0 = xs.map((x) => phi1(x, 0));
  // Layer 1 from u_t(x,0)=φ₂(x), first-order: u_i^1 = u_i^0 + τ·φ₂(x_i); boundaries from ψ at t₁
  const layer1 = xs.map((x, i) => (i === 0 || i === n ? 0 : layer0[i] + tau * phi2(x, 0)));
  layer1[0] = psi1(a, tau);
  layer1[n] = psi2(b, tau);

  const layers: number[][] = [layer0, layer1];
  const firstStep: WaveStepRow[] = [];

  // Explicit (open) scheme for j = 1 … m-1:
  // u_i^{j+1} = 2u_i^j − u_i^{j−1} + σ²(u_{i+1}^j − 2u_i^j + u_{i−1}^j) + τ²·f(x_i, t_j)
  for (let j = 1; j < m; j += 1) {
    const prev = layers[j - 1];
    const cur = layers[j];
    const next = new Array<number>(n + 1);
    next[0] = psi1(a, ts[j + 1]);
    next[n] = psi2(b, ts[j + 1]);
    for (let i = 1; i < n; i += 1) {
      const fij = f(xs[i], ts[j]);
      next[i] = 2 * cur[i] - prev[i] + sigma2 * (cur[i + 1] - 2 * cur[i] + cur[i - 1]) + tau2 * fij;
      if (j === 1) {
        firstStep.push({
          i,
          x: xs[i],
          prev: prev[i],
          cur: cur[i],
          leftNb: cur[i - 1],
          rightNb: cur[i + 1],
          f: fij,
          next: next[i],
        });
      }
    }
    layers.push(next);
  }

  const exact = exactFn
    ? layers.map((_, j) => xs.map((x) => exactFn(x, ts[j])))
    : null;

  let errorFinal: number | null = null;
  let errorAll: number | null = null;
  if (exact) {
    let maxFinal = 0;
    let maxAll = 0;
    layers.forEach((layer, j) => {
      layer.forEach((value, i) => {
        const diff = Math.abs(value - exact[j][i]);
        if (diff > maxAll) maxAll = diff;
        if (j === m && diff > maxFinal) maxFinal = diff;
      });
    });
    errorFinal = maxFinal;
    errorAll = maxAll;
  }

  return {
    c,
    a,
    b,
    T,
    n,
    m,
    h,
    tau,
    sigma,
    xs,
    ts,
    layers,
    exact,
    stable: sigma <= 1 + 1e-12,
    cornerGaps: {
      left: phi1(a, 0) - psi1(a, 0),
      right: phi1(b, 0) - psi2(b, 0),
    },
    firstStep,
    errorFinal,
    errorAll,
  };
}

export const EMPTY_WAVE_INPUT: WaveInput = {
  c: '',
  a: '',
  b: '',
  T: '',
  n: '',
  m: '',
  f: '',
  phi1: '',
  phi2: '',
  left: '',
  right: '',
  exact: '',
};

// Notebook example (n = 6, m = 10). Handwritten notes are not fully consistent; see component notes.
const NOTEBOOK_WAVE: WaveInput = {
  c: '1',
  a: '0',
  b: '1',
  T: '1',
  n: '6',
  m: '10',
  f: 'cos(t) + 3*sin(x) - exp(x*t)*(t^2 - x^2)',
  phi1: '3*sin(x)',
  phi2: 'x',
  left: '1 - cos(t)',
  right: 'exp(t) + 3*sin(1) - cos(t)',
  exact: '',
};

// Standing wave with a known exact solution: u = sin(πx)·cos(πt)
const STANDING_WAVE: WaveInput = {
  c: '1',
  a: '0',
  b: '1',
  T: '2',
  n: '10',
  m: '40',
  f: '0',
  phi1: 'sin(pi*x)',
  phi2: '0',
  left: '0',
  right: '0',
  exact: 'sin(pi*x)*cos(pi*t)',
};

export const WAVE_PRESETS: Array<{ id: string; label: string; input: WaveInput }> = [
  { id: 'notebook', label: 'Daftardagi masala', input: NOTEBOOK_WAVE },
  { id: 'standing', label: 'Turg‘un to‘lqin (aniq yechim bilan)', input: STANDING_WAVE },
];
