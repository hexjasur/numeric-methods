import { DanilevskyMethod } from '@/components/methods/eigen';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Matritsaning xos son va xos vektorlarini Danilevskiy usulida toping: M matritsalar, Frobenius shakli va xarakteristik tenglama.';

export const metadata = methodMetadata('danilevsky', {
  title: 'Danilevskiy usuli | Метод Данилевского | Danilevsky Method',
  description,
  keywords: [
    'danilevskiy usuli',
    'xos son',
    'xos vektor',
    'frobenius matritsasi',
    'метод данилевского',
    'собственные числа матрицы',
    'danilevsky method',
    'eigenvalues',
  ],
});

export default function DanilevskyPage() {
  return (
    <>
      <MethodJsonLd
        name="Danilevskiy usuli"
        alternateName="Метод Данилевского / Danilevsky Method"
        description={description}
        path="/methods/danilevsky"
        formula="P = S⁻¹AS"
      />
      <DanilevskyMethod />
    </>
  );
}
