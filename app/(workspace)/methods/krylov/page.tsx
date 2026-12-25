import { KrylovMethod } from '@/components/methods/eigen';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Matritsaning xos son va xos vektorlarini Krilov usulida toping: vektorlar ketma-ketligi, xarakteristik tenglama va ildizlar.';

export const metadata = methodMetadata('krylov', {
  title: 'Krilov usuli | Метод Крылова | Krylov Method',
  description,
  keywords: [
    'krilov usuli',
    'xos son',
    'xos vektor',
    'метод крылова',
    'характеристический многочлен',
    'krylov method',
    'eigenvectors',
  ],
});

export default function KrylovPage() {
  return (
    <>
      <MethodJsonLd
        name="Krilov usuli"
        alternateName="Метод Крылова / Krylov Method"
        description={description}
        path="/methods/krylov"
        formula="c⁽ᵏ⁾ = A·c⁽ᵏ⁻¹⁾"
      />
      <KrylovMethod />
    </>
  );
}
