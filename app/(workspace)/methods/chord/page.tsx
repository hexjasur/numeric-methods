import { ChordMethod } from '@/components/methods/chord';
import { MethodJsonLd } from '@/components/seo/json-ld';
import { methodMetadata } from '@/lib/method-metadata';

const description =
  'Tenglama ildizini vatarlar usuli bilan online hisoblang: har bir iteratsiya, yangi oraliq va grafik qadamma-qadam ko‘rsatiladi.';

export const metadata = methodMetadata('chord', {
  title: 'Vatar usuli (Regula falsi) | Метод хорд | Chord Method (Regula Falsi)',
  description,
  keywords: [
    'vatar usuli',
    'vatarlar usuli',
    'regula falsi',
    'метод хорд',
    'метод хорд онлайн',
    'chord method',
    'false position method',
  ],
});

export default function ChordPage() {
  return (
    <>
      <MethodJsonLd
        name="Vatar usuli (Regula falsi)"
        alternateName="Метод хорд / Chord Method (Regula Falsi)"
        description={description}
        path="/methods/chord"
        formula="xₙ = b − (b − a)·f(b) / (f(b) − f(a))"
      />
      <ChordMethod />
    </>
  );
}
