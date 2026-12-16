import type { Metadata } from 'next';
import { WaveEquationMethod } from '@/components/wave-equation-method';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { siteConfig } from '@/lib/config';

const TITLE = 'To‘lqin tenglamasi (giperbolik) — to‘r usuli | Sonli usullar';

export const metadata: Metadata = {
  title: TITLE,
  description:
    'To‘lqin tenglamasini to‘r usulida yeching: ochiq va oshkormas chekli ayirmalar sxemalari, boshlang‘ich tezlik, CFL barqarorlik tekshiruvi va qatlam-qatlam hisob. Волновое уравнение методом сеток: явная и неявная схемы, условие Куранта. Wave equation by the grid method: explicit and implicit schemes, CFL check.',
  keywords: [
    // Uzbek
    'to‘lqin tenglamasi',
    'giperbolik tenglama',
    'giperbolik tipdagi tenglama',
    'to‘r usuli',
    'ochiq sxema',
    'oshkormas sxema',
    'chekli ayirmalar usuli',
    'CFL sharti',
    'sonli usullar',
    // Russian
    'волновое уравнение',
    'метод сеток гиперболическое уравнение',
    'явная и неявная разностная схема',
    'условие куранта',
    // English
    'wave equation solver',
    'hyperbolic PDE finite difference',
    'explicit and implicit scheme wave equation',
    'CFL condition wave equation',
  ],
  alternates: { canonical: '/methods/wave' },
  openGraph: {
    title: TITLE,
    description:
      'Giperbolik xususiy hosilali tenglama: to‘r usulida ochiq va oshkormas sxemalar, CFL tekshiruvi. Гиперболическое уравнение методом сеток.',
    url: `${siteConfig.url}/methods/wave`,
    locale: 'uz_UZ',
    alternateLocale: ['ru_RU', 'en_US'],
    images: [{ url: '/images/og/wave.png', width: 1200, height: 630, alt: 'To‘lqin tenglamasi — ochiq va oshkormas sxema' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: 'To‘lqin tenglamasi: to‘r usulida ochiq va oshkormas sxemalar, CFL tekshiruvi.',
    images: ['/images/og/wave.png'],
  },
};

export default function WavePage() {
  return (
    <>
      <MethodJsonLd
        name="Wave Equation Finite Difference Solver"
        alternateName="To‘lqin tenglamasi (to‘r usuli) | Волновое уравнение (метод сеток) | Wave equation (grid method)"
        description="Step-by-step explicit and implicit finite difference solution of the 1D hyperbolic wave equation with a CFL stability check (Uzbek, Russian, English)."
        path="/methods/wave"
        formula="u_{tt} = c^2 u_{xx} + f(x,t)"
      />
      <WaveEquationMethod />
    </>
  );
}
