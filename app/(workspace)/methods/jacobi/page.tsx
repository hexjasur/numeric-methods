import { JacobiMethod } from '@/components/methods/linear-iteration';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Chiziqli tenglamalar sistemasini Yakobi (oddiy iteratsiya) usulida yeching: yaqinlashish sharti, har bir iteratsiya va xatolik.';

export const metadata = methodMetadata('jacobi', {
  title: 'Yakobi iteratsiya usuli | Метод Якоби | Jacobi Method',
  description,
  keywords: [
    'yakobi usuli',
    'chiziqli iteratsiya usuli',
    'метод якоби',
    'метод простых итераций для слау',
    'jacobi method',
    'jacobi iteration',
  ],
});

export default function JacobiPage() {
  return (
    <>
      <MethodJsonLd
        name="Yakobi iteratsiya usuli"
        alternateName="Метод Якоби / Jacobi Method"
        description={description}
        path="/methods/jacobi"
        formula="xᵢ = (bᵢ − Σ aᵢⱼxⱼ) / aᵢᵢ"
      />
      <JacobiMethod />
    </>
  );
}
