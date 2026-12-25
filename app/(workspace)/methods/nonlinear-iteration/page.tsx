import { NonlinearIterationMethod } from '@/components/methods/nonlinear-iteration';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Ikki noma’lumli nochiziqli tenglamalar sistemasini iteratsiya usulida yeching: xususiy hosilalar, M₁ va M₂ tanlash, har bir qadam.';

export const metadata = methodMetadata('nonlinear-iteration', {
  title: 'Nochiziqli tenglamalar sistemasi: iteratsiya usuli | Система нелинейных уравнений методом итераций | Nonlinear System by Iteration',
  description,
  keywords: [
    'nochiziqli tenglamalar sistemasi',
    'iteratsiya usuli sistema',
    'система нелинейных уравнений',
    'метод итераций для систем',
    'nonlinear system iteration',
  ],
});

export default function NonlinearIterationPage() {
  return (
    <>
      <MethodJsonLd
        name="Nochiziqli tenglamalar sistemasi: iteratsiya usuli"
        alternateName="Система нелинейных уравнений методом итераций / Nonlinear System by Iteration"
        description={description}
        path="/methods/nonlinear-iteration"
        formula="xₖ₊₁ = xₖ − F/M₁, yₖ₊₁ = yₖ − G/M₂"
      />
      <NonlinearIterationMethod />
    </>
  );
}
