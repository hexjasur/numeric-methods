import { EllipticEquationMethod } from '@/components/methods/elliptic';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Laplas va Puasson tenglamasi uçun Dirixle masalasini tör usulida yeçing: beş nuqtali sxema, Libman va Zeydel iteratsiyasi, har bir qadam formulasi bilan.';

export const metadata = methodMetadata('elliptic', {
  title: 'Elliptik tenglama uçun tör usuli | Метод сеток для эллиптического уравнения',
  description,
  keywords: [
    'elliptik tenglama',
    'elliptik turdagi tenglama uchun to‘rlar usuli',
    'puasson tenglamasi',
    'laplas tenglamasi',
    'dirixle masalasi',
    'libman usuli',
    'уравнение пуассона метод сеток',
    'задача дирихле',
    'эллиптическое уравнение',
    'poisson equation solver',
    'laplace equation finite difference',
    'five point stencil',
  ],
});

export default function EllipticPage() {
  return (
    <>
      <MethodJsonLd
        name="Elliptik tenglama (tör usuli)"
        alternateName="Эллиптическое уравнение (метод сеток) / Elliptic equation (grid method)"
        description={description}
        path="/methods/elliptic"
        formula="u_xx + u_yy = f(x, y)"
      />
      <EllipticEquationMethod />
    </>
  );
}
