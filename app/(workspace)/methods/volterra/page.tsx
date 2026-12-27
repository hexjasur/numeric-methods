import { VolterraMethod } from '@/components/methods/volterra';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Volterra ikkinçi tur integral tenglamasini ketma-ket yaqinlaşiş usulida yeçing: har bir yaqinlaşişning integrali töliq yoziladi.';

export const metadata = methodMetadata('volterra', {
  title: 'Volterra integral tenglamasi | Уравнение Вольтерры',
  description,
  keywords: [
    'volterra integral tenglamasi',
    'ketma-ket yaqinlashish usuli',
    'chiziqli volterra tenglamasi',
    'integral tenglamalar',
    'уравнение вольтерры',
    'метод последовательных приближений',
    'volterra integral equation solver',
    'successive approximations',
    'picard iteration',
  ],
});

export default function VolterraPage() {
  return (
    <>
      <MethodJsonLd
        name="Volterra integral tenglamasi"
        alternateName="Интегральное уравнение Вольтерры / Volterra integral equation"
        description={description}
        path="/methods/volterra"
        formula="u(x) = f(x) + λ∫ₐˣ K(x, s)u(s)ds"
      />
      <VolterraMethod />
    </>
  );
}
