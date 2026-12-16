import type { Metadata } from 'next';
import { Surface3DView } from '@/components/surface-3d-view';

export const metadata: Metadata = {
  title: '3D heat surface | 3D sirt | 3D поверхность',
  description:
    'Interactive 3D surface of the heat equation solution u(x, t), rotatable with a time slice. Trехмерная поверхность решения уравнения теплопроводности.',
  alternates: { canonical: '/3d' },
};

export default function SurfacePage() {
  return <Surface3DView />;
}
