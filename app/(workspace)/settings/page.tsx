import type { Metadata } from 'next';
import { SettingsPage } from '@/components/settings-page';

export const metadata: Metadata = {
  title: 'Sozlamalar | Sonli Usullar',
  description: 'Mavzu, til, animatsiya va yangi yil bezaklarini sozlang.',
  alternates: {
    canonical: '/settings',
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function Page() {
  return <SettingsPage />;
}
