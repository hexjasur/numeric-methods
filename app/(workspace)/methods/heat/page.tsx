import type { Metadata } from 'next';
import { HeatEquationMethod } from '@/components/heat-equation-method';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { siteConfig } from '@/lib/config';

const TITLE = 'Issiqlik tenglamasi (parabolik) — to‘r usuli | Sonli usullar';

export const metadata: Metadata = {
  title: TITLE,
  description:
    'Issiqlik tenglamasini to‘r usulida yeching: ochiq (FTCS) va oshkormas (BTCS) chekli ayirmalar sxemalari, barqarorlik sharti va haydash usuli. Уравнение теплопроводности методом сеток: явная и неявная схемы, метод прогонки.',
  keywords: [
    // Uzbek
    'issiqlik tenglamasi',
    'parabolik tenglama',
    'to‘r usuli',
    'ochiq va oshkormas sxema',
    'chekli ayirmalar usuli',
    'haydash usuli',
    'sonli usullar',
    // Russian
    'уравнение теплопроводности',
    'явная и неявная разностная схема',
    'метод сеток уравнение теплопроводности',
    'метод прогонки',
    'условие устойчивости куранта',
    // English
    'heat equation solver',
    '1d heat equation finite difference',
    'explicit scheme FTCS',
    'implicit scheme BTCS',
    'Thomas algorithm tridiagonal',
  ],
  alternates: { canonical: '/methods/heat' },
  openGraph: {
    title: TITLE,
    description:
      'Parabolik xususiy hosilali tenglama: to‘r usulida ochiq va oshkormas sxemalar, CFL tekshiruvi va haydash usuli. Уравнение теплопроводности методом сеток.',
    url: `${siteConfig.url}/methods/heat`,
    locale: 'uz_UZ',
    alternateLocale: ['ru_RU', 'en_US'],
    images: [{ url: '/images/og/heat.png', width: 1200, height: 630, alt: 'Issiqlik tenglamasi — ochiq va oshkormas sxema' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: 'Issiqlik tenglamasi: to‘r usulida ochiq va oshkormas sxemalar, barqarorlik tekshiruvi.',
    images: ['/images/og/heat.png'],
  },
};

export default function HeatPage() {
  return (
    <>
      <MethodJsonLd
        name="Heat Equation Finite Difference Solver"
        alternateName="Issiqlik tenglamasi (to‘r usuli) | Уравнение теплопроводности (метод сеток) | Heat equation (grid method)"
        description="Step-by-step finite difference solution of the 1D parabolic heat equation with explicit (FTCS) and implicit (BTCS) schemes, stability analysis, and Thomas algorithm."
        path="/methods/heat"
        formula="u_t = c^2 u_{xx} + f(x,t)"
      />
      <HeatEquationMethod />
    </>
  );
}
