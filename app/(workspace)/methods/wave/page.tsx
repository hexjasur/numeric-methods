import type { Metadata } from 'next';
import { WaveEquationMethod } from '@/components/wave-equation-method';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { siteConfig } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Wave Equation Solver | Волновое уравнение | To‘lqin tenglamasi',
  description:
    'Solve the 1D hyperbolic wave equation with an explicit finite difference scheme: initial displacement and velocity, CFL stability check, layer-by-layer computation.',
  keywords: [
    'wave equation solver',
    'hyperbolic PDE finite difference',
    'explicit scheme wave equation',
    'CFL condition wave equation',
    'волновое уравнение',
    'метод сеток гиперболическое уравнение',
    'to‘lqin tenglamasi',
    'giperbolik tipdagi tenglama',
    'to‘r usuli',
  ],
  alternates: { canonical: '/methods/wave' },
  openGraph: {
    title: 'Wave Equation Solver | Волновое уравнение | To‘lqin tenglamasi',
    description: 'Hyperbolic PDE solver with a computational grid, explicit scheme and CFL check.',
    url: `${siteConfig.url}/methods/wave`,
    images: [{ url: '/images/og/heat.png', width: 1200, height: 630, alt: 'Wave equation — explicit scheme' }],
  },
};

export default function WavePage() {
  return (
    <>
      <MethodJsonLd
        name="Wave Equation Finite Difference Solver"
        alternateName="Волновое уравнение (метод сеток) | To‘lqin tenglamasi (ochiq sxema)"
        description="Step-by-step explicit finite difference solution of the 1D hyperbolic wave equation with a CFL stability check."
        path="/methods/wave"
        formula="u_{tt} = c^2 u_{xx} + f(x,t)"
      />
      <WaveEquationMethod />
    </>
  );
}
