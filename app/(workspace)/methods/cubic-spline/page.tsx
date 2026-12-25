import { CubicSplineMethod } from '@/components/methods/splines';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Tabiiy kubik splaynni momentlar va haydash usuli bilan quring: sistema, har bir bo‘lak formulasi va x* nuqtadagi qiymat.';

export const metadata = methodMetadata('cubic-spline', {
  title: 'Kubik splayn interpolyatsiya | Кубический сплайн | Cubic Spline',
  description,
  keywords: [
    'kubik splayn',
    'splayn interpolyatsiya',
    'tabiiy splayn',
    'кубический сплайн',
    'кубический сплайн онлайн',
    'cubic spline',
    'natural cubic spline',
  ],
});

export default function CubicSplinePage() {
  return (
    <>
      <MethodJsonLd
        name="Kubik splayn interpolyatsiya"
        alternateName="Кубический сплайн / Cubic Spline"
        description={description}
        path="/methods/cubic-spline"
        formula="hᵢ₋₁Mᵢ₋₁ + 2(hᵢ₋₁+hᵢ)Mᵢ + hᵢMᵢ₊₁ = dᵢ"
      />
      <CubicSplineMethod />
    </>
  );
}
