import { QuadraticSplineMethod } from '@/components/methods/splines';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Nuqtalardan kvadratik splayn o‘tkazing: har bir bo‘lak koeffitsiyentlari, silliqlik sharti va x* nuqtadagi qiymat.';

export const metadata = methodMetadata('quadratic-spline', {
  title: 'Kvadratik splayn interpolyatsiya | Квадратичный сплайн | Quadratic Spline',
  description,
  keywords: [
    'kvadratik splayn',
    'splayn interpolyatsiya',
    'квадратичный сплайн',
    'quadratic spline',
    'spline interpolation',
  ],
});

export default function QuadraticSplinePage() {
  return (
    <>
      <MethodJsonLd
        name="Kvadratik splayn interpolyatsiya"
        alternateName="Квадратичный сплайн / Quadratic Spline"
        description={description}
        path="/methods/quadratic-spline"
        formula="Sᵢ(x) = a₀ + a₁x + a₂x²"
      />
      <QuadraticSplineMethod />
    </>
  );
}
