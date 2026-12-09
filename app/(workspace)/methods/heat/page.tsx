import type { Metadata } from 'next';
import { HeatEquationMethod } from '@/components/heat-equation-method';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { siteConfig } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Heat Equation Solver | Explicit & Implicit Finite Difference Schemes',
  description: 'Solve the parabolic heat equation step by step with explicit and implicit finite difference schemes, the tridiagonal sweep method, and stability analysis.',
  keywords: ['heat equation solver', 'parabolic PDE', 'finite difference heat equation', 'implicit scheme', 'explicit scheme', 'Thomas algorithm'],
  alternates: { canonical: '/methods/heat' },
  openGraph: {
    title: 'Heat Equation Solver | Explicit & Implicit Schemes',
    description: 'Parabolic PDE solver with grid visualization, explicit and implicit schemes, stability check, and tridiagonal sweep trace.',
    url: `${siteConfig.url}/methods/heat`,
    images: [{ url: '/images/og/bvp.png', width: 1200, height: 630, alt: 'Issiqlik tenglamasi — chekli ayirmalar usuli' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Heat Equation Solver | Explicit & Implicit Schemes',
    description: 'Parabolic PDE solver with explicit and implicit finite difference schemes.',
    images: ['/images/og/bvp.png'],
  },
};

export default function HeatPage() {
  return (
    <>
      <MethodJsonLd
        name="Heat Equation Finite Difference Solver"
        alternateName="Explicit and implicit schemes for the heat equation"
        description="Step-by-step finite difference solution of the one-dimensional parabolic heat equation with explicit and implicit schemes."
        path="/methods/heat"
        formula="u_t = c^2 u_{xx} + f(x,t)"
      />
      <HeatEquationMethod />
    </>
  );
}
