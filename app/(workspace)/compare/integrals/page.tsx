import type { Metadata } from 'next';
import { CompareIntegrals } from '@/components/compare/compare-page';
import { siteConfig } from '@/lib/config';

const title = 'Integrallash usullarini solishtirish | Сравнение методов интегрирования | Compare Integration Rules';
const description =
  'Bitta integralni to‘rtburchaklar, trapetsiya va Simpson usullarida hisoblab, xatoligini solishtiring.';

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    'simpson va trapetsiya usuli farqi',
    'integral hisoblash usullari',
    'сравнение методов трапеций и симпсона',
    'trapezoid vs simpson',
  ],
  alternates: { canonical: '/compare/integrals' },
  openGraph: {
    title,
    description,
    url: `${siteConfig.url}/compare/integrals`,
    images: [{ url: '/images/og-thumbail-1280x640.png', width: 1280, height: 640 }],
  },
};

export default function CompareIntegralsPage() {
  return <CompareIntegrals />;
}
