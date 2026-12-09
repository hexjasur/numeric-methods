import { compileMath } from '@/lib/math';

// Parabolic problem: u_t = c² u_xx + f(x, t), x in [a, b], t in [0, T]
export interface HeatInput {
  c2: string;
  a: string;
  b: string;
  T: string;
  n: string;
  m: string;
  f: string;
  u0: string;
  left: string;
  right: string;
  exact: string;
}

export interface ExplicitTraceRow {
  i: number;
  x: number;
  uLeft: number;
  uCenter: number;
  uRight: number;
  f: number;
  next: number;
}

export interface ImplicitTraceRow {
  i: number;
  x: number;
  a: number;
  b: number;
  c: number;
  d: number;
  pivot: number;
  u: number;
  v: number;
  y: number;
}

export interface HeatResult {
  c2: number;
  a: number;
  b: number;
  T: number;
  n: number;
  m: number;
  h: number;
  tau: number;
  r: number;
  xs: number[];
  ts: number[];
  explicit: number[][];
  implicit: number[][];
  exact: number[][] | null;
  explicitStable: boolean;
  tauLimit: number;
  explicitDivergedAt: number | null;
  explicitTrace: ExplicitTraceRow[];
  implicitTrace: ImplicitTraceRow[];
  explicitMax: number[];
  implicitMax: number[];
  explicitError: number[] | null;
  implicitError: number[] | null;
  cornerGaps: { left: number; right: number };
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
  if (!compiled) throw new Error(`${label}: noto'g'ri ifoda — ${expression}`);
  return (x, t) => {
    const value = Number(compiled.evaluate({ x, t }));
    if (!Number.isFinite(value)) throw new Error(`${label}: (x=${x}, t=${t}) nuqtada aniqlanmagan`);
    return value;
  };
}

// Thomas sweep for constant-coefficient tridiagonal system:
// lower·x_{k-1} + diag·x_k + upper·x_{k+1} = rhs_k
function sweep(lower: number, diag: number, upper: number, rhs: number[]) {
  const size = rhs.length;
  const u = new Array<number>(size);
  const v = new Array<number>(size);
  const pivots = new Array<number>(size);
  for (let k = 0; k < size; k += 1) {
    const prevU = k > 0 ? u[k - 1] : 0;
    const prevV = k > 0 ? v[k - 1] : 0;
    const pivot = lower * prevU + diag;
    pivots[k] = pivot;
    u[k] = -upper / pivot;
    v[k] = (rhs[k] - lower * prevV) / pivot;
  }
  const y = new Array<number>(size);
  y[size - 1] = v[size - 1];
  for (let k = size - 2; k >= 0; k -= 1) y[k] = u[k] * y[k + 1] + v[k];
  return { u, v, pivots, y };
}

export function solveHeat(input: HeatInput): HeatResult {
  const c2 = parseNumber(input.c2, 'c²');
  const a = parseNumber(input.a, 'a');
  const b = parseNumber(input.b, 'b');
  const T = parseNumber(input.T, 'T');
  const n = parseNumber(input.n, 'n');
  const m = parseNumber(input.m, 'm');
  if (c2 <= 0) throw new Error('c² musbat bo‘lishi kerak');
  if (b <= a) throw new Error('b a dan katta bo‘lishi kerak');
  if (T <= 0) throw new Error('T musbat bo‘lishi kerak');
  if (!Number.isInteger(n) || n < 2 || n > 60) throw new Error('n butun son bo‘lsin (2–60)');
  if (!Number.isInteger(m) || m < 1 || m > 400) throw new Error('m butun son bo‘lsin (1–400)');

  const f = compileFn(input.f, 'f(x, t)');
  const u0Fn = compileFn(input.u0, 'u(x, 0)');
  const leftFn = compileFn(input.left, 'u(a, t)');
  const rightFn = compileFn(input.right, 'u(b, t)');
  const exactFn = input.exact.trim() ? compileFn(input.exact, 'aniq yechim') : null;

  const h = (b - a) / n;
  const tau = T / m;
  const r = (c2 * tau) / (h * h);
  const tauLimit = (h * h) / (2 * c2);
  const xs = Array.from({ length: n + 1 }, (_, i) => a + i * h);
  const ts = Array.from({ length: m + 1 }, (_, j) => j * tau);

  const explicit: number[][] = [];
  const implicit: number[][] = [];
  const explicitTrace: ExplicitTraceRow[] = [];
  const implicitTrace: ImplicitTraceRow[] = [];

  const first = xs.map((x) => u0Fn(x, 0));
  explicit.push([...first]);
  implicit.push([...first]);

  let explicitDivergedAt: number | null = null;
  let explicitLayer = [...first];
  let implicitLayer = [...first];

  for (let j = 0; j < m; j += 1) {
    const tCur = ts[j];
    const tNext = ts[j + 1];

    // 1) Explicit (open) scheme
    if (explicitDivergedAt === null) {
      const next = new Array<number>(n + 1);
      next[0] = leftFn(a, tNext);
      next[n] = rightFn(b, tNext);
      for (let i = 1; i < n; i += 1) {
        const value = explicitLayer[i]
          + r * (explicitLayer[i + 1] - 2 * explicitLayer[i] + explicitLayer[i - 1])
          + tau * f(xs[i], tCur);
        next[i] = value;
        if (j === 0) {
          explicitTrace.push({
            i,
            x: xs[i],
            uLeft: explicitLayer[i - 1],
            uCenter: explicitLayer[i],
            uRight: explicitLayer[i + 1],
            f: f(xs[i], tCur),
            next: value,
          });
        }
      }
      if (next.some((value) => !Number.isFinite(value))) {
        explicitDivergedAt = j + 1;
        explicit.push(new Array<number>(n + 1).fill(Number.NaN));
      } else {
        explicitLayer = next;
        explicit.push(next);
      }
    } else {
      explicit.push(new Array<number>(n + 1).fill(Number.NaN));
    }

    // 2) Implicit (closed) scheme: (1+2r)u_i - r(u_{i-1}+u_{i+1}) = u_i^j + τ f(x_i, t_{j+1})
    const left0 = leftFn(a, tNext);
    const rightN = rightFn(b, tNext);
    const size = n - 1;
    const rhs = Array.from({ length: size }, (_, k) => {
      const i = k + 1;
      let value = implicitLayer[i] + tau * f(xs[i], tNext);
      if (k === 0) value += r * left0;
      if (k === size - 1) value += r * rightN;
      return value;
    });
    const lower = -r;
    const diag = 1 + 2 * r;
    const upper = -r;
    const solved = sweep(lower, diag, upper, rhs);
    if (j === 0) {
      rhs.forEach((d, k) => {
        implicitTrace.push({
          i: k + 1,
          x: xs[k + 1],
          a: lower,
          b: diag,
          c: upper,
          d,
          pivot: solved.pivots[k],
          u: solved.u[k],
          v: solved.v[k],
          y: solved.y[k],
        });
      });
    }
    const nextImplicit = [left0, ...solved.y, rightN];
    implicitLayer = nextImplicit;
    implicit.push(nextImplicit);
  }

  const maxAbs = (layer: number[]) => (layer.some((value) => !Number.isFinite(value))
    ? Number.NaN
    : Math.max(...layer.map((value) => Math.abs(value))));

  const exact = exactFn ? ts.map((t) => xs.map((x) => exactFn(x, t))) : null;
  const layerError = (layers: number[][]) => (exact
    ? layers.map((layer, j) => {
        const errors = layer.map((value, i) => Math.abs(value - exact[j][i]));
        return errors.some((value) => !Number.isFinite(value)) ? Number.NaN : Math.max(...errors);
      })
    : null);

  return {
    c2,
    a,
    b,
    T,
    n,
    m,
    h,
    tau,
    r,
    xs,
    ts,
    explicit,
    implicit,
    exact,
    explicitStable: r <= 0.5,
    tauLimit,
    explicitDivergedAt,
    explicitTrace,
    implicitTrace,
    explicitMax: explicit.map(maxAbs),
    implicitMax: implicit.map(maxAbs),
    explicitError: layerError(explicit),
    implicitError: layerError(implicit),
    cornerGaps: {
      left: u0Fn(a, 0) - leftFn(a, 0),
      right: u0Fn(b, 0) - rightFn(b, 0),
    },
  };
}

export const EMPTY_HEAT_INPUT: HeatInput = {
  c2: '',
  a: '',
  b: '',
  T: '',
  n: '',
  m: '',
  f: '',
  u0: '',
  left: '',
  right: '',
  exact: '',
};

export const DEFAULT_HEAT_INPUT: HeatInput = {
  c2: '1',
  a: '0',
  b: '1',
  T: '1',
  n: '5',
  m: '10',
  f: '2*t - 2',
  u0: '1 + x^2',
  left: 't^2',
  right: '1 + t^2',
  exact: '',
};

export const HEAT_PRESETS: Array<{ id: string; label: string; input: HeatInput }> = [
  {
    id: 'notebook',
    label: 'Djabborov masalasi',
    input: DEFAULT_HEAT_INPUT,
  },
  {
    id: 'task1',
    label: '1-masala',
    input: {
      c2: '1',
      a: '0',
      b: '1',
      T: '1',
      n: '5',
      m: '10',
      f: '2*cos(2*t) + 6*x*exp(t)',
      u0: 'x^3',
      left: 'sin(2*t)',
      right: 'sin(2*t) + exp(t)',
      exact: '',
    },
  },
  {
    id: 'task4',
    label: 'Masala 4',
    input: {
      c2: '1',
      a: '0',
      b: '1',
      T: '1',
      n: '5',
      m: '60',
      f: '4*t^3 - 12*x^2',
      u0: 'x^4',
      left: 't^4',
      right: '1 + t^4',
      exact: 'x^4 + t^4',
    },
  },
];
