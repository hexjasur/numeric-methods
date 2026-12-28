import {
  Activity,
  ArrowRightLeft,
  ArrowUpRight,
  BookOpenText,
  Box,
  Crosshair,
  Download,
  Grid2x2,
  Grid3x3,
  Infinity as InfinityIcon,
  Info,
  Layers,
  LayoutDashboard,
  Orbit,
  Radical,
  Repeat,
  Scale,
  Settings,
  Sigma,
  Slash,
  Spline,
  Split,
  Thermometer,
  Triangle,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { METHODS, type MethodCategory, type MethodId } from '@/lib/methods';

export interface NavItem {
  href: string;
  /** Dictionary key of the label, also used as the page title. */
  label: string;
  icon: LucideIcon;
  badge?: 'S2' | 'test';
  /** Hidden in the mobile sheet because the bottom deck already links to it. */
  mobileHidden?: boolean;
  code: string;
  /** Set for methods; the sidebar puts them in an accordion per category. */
  category?: MethodCategory;
}

export const METHOD_ICONS: Record<MethodId, LucideIcon> = {
  bisection: Split,
  chord: Slash,
  newton: ArrowUpRight,
  iteration: Repeat,
  'nonlinear-iteration': Crosshair,
  sweep: ArrowRightLeft,
  jacobi: Grid3x3,
  seidel: Grid3x3,
  lagrange: Spline,
  'newton-interpolation': Spline,
  'quadratic-spline': Spline,
  'cubic-spline': Spline,
  rectangles: Sigma,
  trapezoid: Sigma,
  simpson: Sigma,
  danilevsky: Radical,
  krylov: Radical,
  euler: Activity,
  'runge-kutta': Activity,
  'adams-predictor': Activity,
  bvp: Activity,
  collocation: Orbit,
  galerkin: Layers,
  heat: Thermometer,
  wave: Waves,
  elliptic: Grid2x2,
  fredholm: InfinityIcon,
  volterra: Triangle,
};

const PAGES: Omit<NavItem, 'code'>[] = [
  { href: '/', label: 'nav.workspace', icon: LayoutDashboard, mobileHidden: true },
  { href: '/about', label: 'nav.about', icon: Info, mobileHidden: true },
  { href: '/download', label: 'nav.download', icon: Download },
  { href: '/settings', label: 'nav.settings', icon: Settings, mobileHidden: true },
  { href: '/docs/syntax', label: 'nav.syntax', icon: BookOpenText },
  { href: '/learn', label: 'nav.learn', icon: BookOpenText },
  { href: '/compare', label: 'nav.compare', icon: Scale },
  { href: '/3d', label: 'nav.surface3d', icon: Box, badge: 'test' },
];

/** Pages first, then the methods in course order. */
export const NAVIGATION: NavItem[] = [
  ...PAGES,
  ...METHODS.map(({ id, key, href, category, secondSemester, testing }) => ({
    href,
    label: `nav.${key}`,
    category,
    icon: METHOD_ICONS[id],
    badge: testing ? ('test' as const) : secondSemester ? ('S2' as const) : undefined,
  })),
].map((item, index) => ({ ...item, code: String(index + 1).padStart(2, '0') }));

export function isActivePath(href: string, pathname: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function pageTitleKey(pathname: string): string {
  return NAVIGATION.find((item) => isActivePath(item.href, pathname))?.label ?? 'nav.workspace';
}
