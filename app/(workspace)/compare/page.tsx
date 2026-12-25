import type { Metadata } from 'next';
import { CompareRoots } from '@/components/compare/compare-page';
import { siteConfig } from '@/lib/config';

const title = 'Tenglama yechish usullarini solishtirish | Сравнение методов решения уравнений | Compare Root Finding Methods';
const description =
  'Bitta tenglamani teng ikkiga bo‘lish, vatar, Nyuton va iteratsiya usullarida yeching: iteratsiyalar soni va xatoligi yonma-yon.';

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    'usullarni solishtirish',
    'nyuton va vatar usuli',
    'сравнение численных методов',
    'compare root finding methods',
  ],
  alternates: { canonical: '/compare' },
  openGraph: {
    title,
    description,
    url: `${siteConfig.url}/compare`,
    images: [{ url: '/images/og-thumbail-1280x640.png', width: 1280, height: 640 }],
  },
};

export default function ComparePage() {
  return <CompareRoots />;
}
