import { FredholmMethod } from '@/components/methods/fredholm';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Fredgolm ikkinçi tur integral tenglamasini uç usulda qadamma-qadam yeçing: ajralgan yadro, ketma-ket yaqinlaşiş va kvadraturalar usuli.';

export const metadata = methodMetadata('fredholm', {
  title: 'Fredgolm integral tenglamasi | Уравнение Фредгольма',
  description,
  keywords: [
    'fredgolm integral tenglamasi',
    'fredholm tenglamasi',
    'ajralgan yadro usuli',
    'ketma-ket yaqinlashish usuli',
    'kvadraturalar usuli',
    'integral tenglamalar',
    'уравнение фредгольма',
    'метод вырожденных ядер',
    'метод последовательных приближений',
    'метод квадратур',
    'fredholm integral equation solver',
    'degenerate kernel method',
  ],
});

export default function FredholmPage() {
  return (
    <>
      <MethodJsonLd
        name="Fredgolm integral tenglamasi"
        alternateName="Интегральное уравнение Фредгольма / Fredholm integral equation"
        description={description}
        path="/methods/fredholm"
        formula="u(x) = f(x) + λ∫ₐᵇ K(x, s)u(s)ds"
      />
      <FredholmMethod />
    </>
  );
}
