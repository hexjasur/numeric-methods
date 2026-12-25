import { IterationMethod } from '@/components/methods/iteration';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Tenglamani x = φ(x) ko‘rinishiga keltirib, ildizni oddiy iteratsiya usuli bilan toping: M soni, yaqinlashish sharti va har bir qadam.';

export const metadata = methodMetadata('iteration', {
  title: 'Oddiy iteratsiya usuli | Метод простой итерации | Fixed-Point Iteration',
  description,
  keywords: [
    'oddiy iteratsiya usuli',
    'iteratsiya usuli',
    'ketma-ket yaqinlashish',
    'метод простой итерации',
    'метод итераций онлайн',
    'fixed point iteration',
    'iteration method',
  ],
});

export default function IterationPage() {
  return (
    <>
      <MethodJsonLd
        name="Oddiy iteratsiya usuli"
        alternateName="Метод простой итерации / Fixed-Point Iteration"
        description={description}
        path="/methods/iteration"
        formula="xₖ₊₁ = xₖ − f(xₖ)/M"
      />
      <IterationMethod />
    </>
  );
}
