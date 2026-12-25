import { SeidelMethod } from '@/components/methods/linear-iteration';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Chiziqli tenglamalar sistemasini Zeydel usulida yeching: yangi qiymatlar darrov ishlatiladi, har bir qadam formulasi bilan ko‘rsatiladi.';

export const metadata = methodMetadata('seidel', {
  title: 'Zeydel usuli | Метод Зейделя | Gauss-Seidel Method',
  description,
  keywords: [
    'zeydel usuli',
    'gauss zeydel usuli',
    'метод зейделя',
    'метод гаусса зейделя онлайн',
    'seidel method',
    'gauss seidel method',
  ],
});

export default function SeidelPage() {
  return (
    <>
      <MethodJsonLd
        name="Zeydel usuli"
        alternateName="Метод Зейделя / Gauss-Seidel Method"
        description={description}
        path="/methods/seidel"
        formula="xᵢ⁽ᵏ⁺¹⁾ = (bᵢ − Σ aᵢⱼxⱼ) / aᵢᵢ"
      />
      <SeidelMethod />
    </>
  );
}
