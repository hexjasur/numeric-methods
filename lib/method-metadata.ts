import type { Metadata } from 'next';
import { siteConfig } from '@/lib/config';
import type { MethodId } from '@/lib/methods';

/** Search and social data of a method page. The picture is made by scripts/generate-og-images.ts. */
export function methodMetadata(
  id: MethodId,
  { title, description, keywords }: { title: string; description: string; keywords: string[] },
): Metadata {
  const path = `/methods/${id}`;
  const image = `/images/og/${id}.png`;
  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: `${siteConfig.url}${path}`,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
