// Single list of the calculators. The sidebar, the catalogue, the page title and the
// header of every method page read from here, so a new method is added in one place.

export const METHOD_CATEGORIES = [
  'equations',
  'linear',
  'interpolation',
  'quadrature',
  'eigen',
  'odes',
  'pdes',
  'integral',
] as const;
export type MethodCategory = (typeof METHOD_CATEGORIES)[number];

export type MethodId =
  | 'bisection'
  | 'chord'
  | 'newton'
  | 'iteration'
  | 'nonlinear-iteration'
  | 'sweep'
  | 'jacobi'
  | 'seidel'
  | 'lagrange'
  | 'newton-interpolation'
  | 'quadratic-spline'
  | 'cubic-spline'
  | 'rectangles'
  | 'trapezoid'
  | 'simpson'
  | 'danilevsky'
  | 'krylov'
  | 'euler'
  | 'runge-kutta'
  | 'adams-predictor'
  | 'bvp'
  | 'collocation'
  | 'galerkin'
  | 'heat'
  | 'wave'
  | 'elliptic'
  | 'fredholm'
  | 'volterra';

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
  /** Not covered in class yet: shown with a “test” label. */
  testing: boolean;
  /** Position in the course: 01, 02, … */
  number: string;
  href: string;
}

type Row = [MethodId, ns: string, key: string, MethodCategory, formula: string, order: string];

const ROWS: Row[] = [
  ['bisection', 'bisection', 'bisection', 'equations', String.raw`c=\frac{a+b}{2},\quad f(a)\cdot f(c)<0`, String.raw`O(\log_2(1/\varepsilon))`],
  ['chord', 'chord', 'chord', 'equations', String.raw`x_n=b-\frac{b-a}{f(b)-f(a)}\,f(b)`, String.raw`O(\log(1/\varepsilon))`],
  ['newton', 'newton', 'newton', 'equations', String.raw`x_{n+1}=x_n-\frac{f(x_n)}{f'(x_n)}`, String.raw`O(\log\log(1/\varepsilon))`],
  ['iteration', 'iteration', 'iteration', 'equations', String.raw`x_{k+1}=x_k-\frac{f(x_k)}{M}`, String.raw`O(\log(1/\varepsilon))`],
  ['nonlinear-iteration', 'nonlinearIteration', 'nonlinearIteration', 'equations', String.raw`x_{k+1}=x_k-\frac{F(x_k,y_k)}{M_1},\quad y_{k+1}=y_k-\frac{G(x_k,y_k)}{M_2}`, String.raw`O(\log(1/\varepsilon))`],
  ['sweep', 'sweep', 'sweep', 'linear', String.raw`a_i x_{i-1}+b_i x_i+c_i x_{i+1}=d_i`, 'O(n)'],
  ['jacobi', 'jacobi', 'jacobi', 'linear', String.raw`x_i^{(k+1)}=\frac{1}{a_{ii}}\Bigl(b_i-\sum_{j\ne i}a_{ij}x_j^{(k)}\Bigr)`, 'O(n^2k)'],
  ['seidel', 'seidel', 'seidel', 'linear', String.raw`x_i^{(k+1)}=\frac{1}{a_{ii}}\Bigl(b_i-\sum_{j<i}a_{ij}x_j^{(k+1)}-\sum_{j>i}a_{ij}x_j^{(k)}\Bigr)`, 'O(n^2k)'],
  ['lagrange', 'lagrange', 'lagrange', 'interpolation', String.raw`P_n(x)=\sum_{i=0}^n y_i\prod_{j\neq i}\frac{x-x_j}{x_i-x_j}`, 'O(n^2)'],
  ['newton-interpolation', 'newtonInterpolation', 'newtonInterpolation', 'interpolation', String.raw`P_n(x)=a_0+a_1(x-x_0)+\cdots`, 'O(n^2)'],
  ['quadratic-spline', 'quadraticSpline', 'quadraticSpline', 'interpolation', String.raw`S_i(x)=a_0+a_1x+a_2x^2,\quad S_i'(x_i)=S_{i-1}'(x_i)`, 'O(n)'],
  ['cubic-spline', 'cubicSpline', 'cubicSpline', 'interpolation', String.raw`h_{i-1}M_{i-1}+2(h_{i-1}+h_i)M_i+h_iM_{i+1}=d_i`, 'O(n)'],
  ['rectangles', 'rectangle', 'rectangles', 'quadrature', String.raw`I_L=h\sum_{i=0}^{n-1}f(x_i),\quad I_R=h\sum_{i=1}^{n}f(x_i)`, 'O(h)'],
  ['trapezoid', 'trapezoid', 'trapezoid', 'quadrature', String.raw`I\approx h\left[\frac{y_0+y_n}{2}+\sum_{i=1}^{n-1}y_i\right]`, 'O(h^2)'],
  ['simpson', 'simpson', 'simpson', 'quadrature', String.raw`I\approx\frac{h}{3}\left[y_0+4\sum y_{2k-1}+2\sum y_{2k}+y_n\right]`, 'O(h^4)'],
  ['danilevsky', 'danilevsky', 'danilevsky', 'eigen', String.raw`P=S^{-1}AS,\quad \lambda^n-p_1\lambda^{n-1}-\dots-p_n=0`, 'O(n^3)'],
  ['krylov', 'krylov', 'krylov', 'eigen', String.raw`c^{(k)}=A\,c^{(k-1)},\quad \sum p_jc^{(n-j)}=c^{(n)}`, 'O(n^3)'],
  ['euler', 'euler', 'euler', 'odes', String.raw`y_{i+1}=y_i+h\,f(x_i,y_i)`, 'O(h)'],
  ['runge-kutta', 'rk4', 'rungeKutta', 'odes', String.raw`y_{i+1}=y_i+\frac{k_0+2k_1+2k_2+k_3}{6}`, 'O(h^4)'],
  ['adams-predictor', 'adams', 'adamsPredictor', 'odes', String.raw`y_{i+1}=y_i+q_i+\tfrac12\Delta q_{i-1}+\tfrac5{12}\Delta^2q_{i-2}+\tfrac38\Delta^3q_{i-3}`, 'O(h^4)'],
  ['bvp', 'bvp', 'bvp', 'odes', String.raw`y''+P(x)y'+Q(x)y=f(x)`, 'O(h^2)'],
  ['collocation', 'collocation', 'collocation', 'odes', String.raw`A_2(x)u''+A_1(x)u'+A_0(x)u=f(x)`, 'n'],
  ['galerkin', 'galerkin', 'galerkin', 'odes', String.raw`\int_a^b\varphi_k L(u_n)\,dx=\int_a^b\varphi_k f\,dx`, 'n'],
  ['heat', 'heat', 'heat', 'pdes', 'u_t=c^2u_{xx}+f(x,t)', String.raw`O(\tau+h^2)`],
  ['wave', 'wave', 'wave', 'pdes', 'u_{tt}=c^2u_{xx}+f(x,t)', String.raw`O(\tau^2+h^2)`],
  ['elliptic', 'elliptic', 'elliptic', 'pdes', 'u_{xx}+u_{yy}=f(x,y)', 'O(h^2+l^2)'],
  ['fredholm', 'fredholm', 'fredholm', 'integral', String.raw`u(x)=f(x)+\lambda\int_a^bK(x,s)\,u(s)\,ds`, 'O(q^k)'],
  ['volterra', 'volterra', 'volterra', 'integral', String.raw`u(x)=f(x)+\lambda\int_a^xK(x,s)\,u(s)\,ds`, String.raw`O\left(\frac{M^k}{k!}\right)`],
];

/** Remove a method from this list when it has been covered in class. */
const TESTING: MethodId[] = ['elliptic', 'fredholm', 'volterra'];

export const METHODS: Method[] = ROWS.map(([id, ns, key, category, formula, order], index) => ({
  id,
  ns,
  key,
  category,
  formula,
  order,
  secondSemester: ['odes', 'pdes', 'integral'].includes(category),
  testing: TESTING.includes(id),
  number: String(index + 1).padStart(2, '0'),
  href: `/methods/${id}`,
}));

export function methodById(id: MethodId): Method {
  const method = METHODS.find((item) => item.id === id);
  if (!method) throw new Error(`Unknown method: ${id}`);
  return method;
}
