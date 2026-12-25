import type { Metadata } from 'next';
import { CompareOdes } from '@/components/compare/compare-page';
import { siteConfig } from '@/lib/config';

const title = 'Differensial tenglama usullarini solishtirish | Сравнение методов решения ОДУ | Compare ODE Methods';
const description =
  'Koshi masalasini Eyler, takomillashgan Eyler, Runge–Kutta va Adams usullarida yechib, aniq yechimga qanchalik yaqinligini ko‘ring.';

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    'eyler va runge kutta usuli',
    'koshi masalasi usullari',
    'сравнение методов эйлера и рунге кутты',
    'euler vs runge kutta',
  ],
  alternates: { canonical: '/compare/odes' },
  openGraph: {
    title,
    description,
    url: `${siteConfig.url}/compare/odes`,
    images: [{ url: '/images/og-thumbail-1280x640.png', width: 1280, height: 640 }],
  },
};

export default function CompareOdesPage() {
  return <CompareOdes />;
}
