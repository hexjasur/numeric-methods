import type { Metadata } from 'next';
import { HeatEquationMethod } from '@/components/heat-equation-method';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { siteConfig } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Heat Equation Solver | Уравнение теплопроводности | Issiqlik tenglamasi',
  description:
    'Solve the 1D parabolic heat equation with explicit (FTCS) and implicit (BTCS) finite difference schemes and Thomas algorithm. Уравнение теплопроводности: явная и неявная разностная схема, метод сеток и прогонки.',
  keywords: [
    // English
    'heat equation solver',
    '1d heat equation finite difference',
    'explicit scheme FTCS',
    'implicit scheme BTCS',
    'parabolic PDE solver',
    'CFL stability condition',
    'Thomas algorithm tridiagonal',
    // Russian
    'уравнение теплопроводности',
    'явная и неявная разностная схема',
    'метод сеток уравнение теплопроводности',
    'метод конечных разностей',
    'метод прогонки',
    'условие устойчивости куранта',
    // Uzbek
    'issiqlik tenglamasi',
    'ochiq va oshkormas sxema',
    "to'r usuli",
    'chekli ayirmalar usuli',
    'haydash usuli',
  ],
  alternates: { canonical: '/methods/heat' },
  openGraph: {
    title: 'Heat Equation Solver | Уравнение теплопроводности | Issiqlik tenglamasi',
    description:
      'Parabolic PDE solver with computational grid, explicit/implicit finite difference schemes, CFL stability check, and tridiagonal sweep.',
    url: `${siteConfig.url}/methods/heat`,
    images: [{ url: '/images/og/heat.png', width: 1200, height: 630, alt: 'Heat Equation — Explicit & Implicit Schemes' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Heat Equation Solver | Уравнение теплопроводности',
    description: 'Explicit (FTCS) & implicit (BTCS) finite difference schemes with stability check and Thomas algorithm.',
    images: ['/images/og/heat.png'],
  },
};

export default function HeatPage() {
  return (
    <>
      <MethodJsonLd
        name="Heat Equation Finite Difference Solver"
        alternateName="Уравнение теплопроводности (метод сеток) | Issiqlik tenglamasi (ochiq va oshkormas sxema)"
        description="Step-by-step finite difference solution of the 1D parabolic heat equation with explicit (FTCS) and implicit (BTCS) schemes, stability analysis, and Thomas algorithm."
        path="/methods/heat"
        formula="u_t = c^2 u_{xx} + f(x,t)"
      />
      <HeatEquationMethod />
    </>
  );
}
