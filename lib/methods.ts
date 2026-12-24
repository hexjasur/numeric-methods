// Single list of the calculators. The sidebar, the catalogue, the page title and the
// header of every method page read from here, so a new method is added in one place.

export const METHOD_CATEGORIES = [
  'equations',
  'linear',
  'interpolation',
  'quadrature',
  'odes',
  'pdes',
] as const;
export type MethodCategory = (typeof METHOD_CATEGORIES)[number];

export type MethodId =
  | 'bisection'
  | 'newton'
  | 'sweep'
  | 'lagrange'
  | 'newton-interpolation'
  | 'rectangles'
  | 'trapezoid'
  | 'simpson'
  | 'euler'
  | 'runge-kutta'
  | 'adams-predictor'
  | 'bvp'
  | 'collocation'
  | 'galerkin'
  | 'heat'
  | 'wave';

export interface Method {
  id: MethodId;
  /** Dictionary namespace with the texts of the page. */
  ns: string;
  /** Key inside `nav` (title) and `dashboard.desc_…` (description). */
  key: string;
  category: MethodCategory;
  formula: string;
  order: string;
  /** Second-semester topic, marked in the sidebar. */
  secondSemester: boolean;
  /** Position in the course, 01…16 */
  number: string;
  href: string;
}

type Row = [MethodId, ns: string, key: string, MethodCategory, formula: string, order: string];

const ROWS: Row[] = [
  ['bisection', 'bisection', 'bisection', 'equations', String.raw`c=\frac{a+b}{2},\quad f(a)\cdot f(c)<0`, String.raw`O(\log_2(1/\varepsilon))`],
  ['newton', 'newton', 'newton', 'equations', String.raw`x_{n+1}=x_n-\frac{f(x_n)}{f'(x_n)}`, String.raw`O(\log\log(1/\varepsilon))`],
  ['sweep', 'sweep', 'sweep', 'linear', String.raw`a_i x_{i-1}+b_i x_i+c_i x_{i+1}=d_i`, 'O(n)'],
  ['lagrange', 'lagrange', 'lagrange', 'interpolation', String.raw`P_n(x)=\sum_{i=0}^n y_i\prod_{j\neq i}\frac{x-x_j}{x_i-x_j}`, 'O(n^2)'],
  ['newton-interpolation', 'newtonInterpolation', 'newtonInterpolation', 'interpolation', String.raw`P_n(x)=a_0+a_1(x-x_0)+\cdots`, 'O(n^2)'],
  ['rectangles', 'rectangle', 'rectangles', 'quadrature', String.raw`I_L=h\sum_{i=0}^{n-1}f(x_i),\quad I_R=h\sum_{i=1}^{n}f(x_i)`, 'O(h)'],
  ['trapezoid', 'trapezoid', 'trapezoid', 'quadrature', String.raw`I\approx h\left[\frac{y_0+y_n}{2}+\sum_{i=1}^{n-1}y_i\right]`, 'O(h^2)'],
  ['simpson', 'simpson', 'simpson', 'quadrature', String.raw`I\approx\frac{h}{3}\left[y_0+4\sum y_{2k-1}+2\sum y_{2k}+y_n\right]`, 'O(h^4)'],
  ['euler', 'euler', 'euler', 'odes', String.raw`y_{i+1}=y_i+h\,f(x_i,y_i)`, 'O(h)'],
  ['runge-kutta', 'rk4', 'rungeKutta', 'odes', String.raw`y_{i+1}=y_i+\frac{k_0+2k_1+2k_2+k_3}{6}`, 'O(h^4)'],
  ['adams-predictor', 'adams', 'adamsPredictor', 'odes', String.raw`y_{i+1}=y_i+q_i+\tfrac12\Delta q_{i-1}+\tfrac5{12}\Delta^2q_{i-2}+\tfrac38\Delta^3q_{i-3}`, 'O(h^4)'],
  ['bvp', 'bvp', 'bvp', 'odes', String.raw`y''+P(x)y'+Q(x)y=f(x)`, 'O(h^2)'],
  ['collocation', 'collocation', 'collocation', 'odes', String.raw`A_2(x)u''+A_1(x)u'+A_0(x)u=f(x)`, 'n'],
  ['galerkin', 'galerkin', 'galerkin', 'odes', String.raw`\int_a^b\varphi_k L(u_n)\,dx=\int_a^b\varphi_k f\,dx`, 'n'],
  ['heat', 'heat', 'heat', 'pdes', 'u_t=c^2u_{xx}+f(x,t)', String.raw`O(\tau+h^2)`],
  ['wave', 'wave', 'wave', 'pdes', 'u_{tt}=c^2u_{xx}+f(x,t)', String.raw`O(\tau^2+h^2)`],
];

export const METHODS: Method[] = ROWS.map(([id, ns, key, category, formula, order], index) => ({
  id,
  ns,
  key,
  category,
  formula,
  order,
  secondSemester: category === 'odes' || category === 'pdes',
  number: String(index + 1).padStart(2, '0'),
  href: `/methods/${id}`,
}));

export function methodById(id: MethodId): Method {
  const method = METHODS.find((item) => item.id === id);
  if (!method) throw new Error(`Unknown method: ${id}`);
  return method;
}
