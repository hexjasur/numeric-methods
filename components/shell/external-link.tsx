'use client';

import type { AnchorHTMLAttributes } from 'react';
import { useIsTauri } from '@/lib/use-is-tauri';

/** Link that opens in a new tab, or in the system browser from the desktop and mobile apps. */
export function ExternalLink({
  href,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const isTauri = useIsTauri();
  return (
    <a
      {...props}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={async (event) => {
        if (!isTauri) return;
        event.preventDefault();
        const { openUrl } = await import('@tauri-apps/plugin-opener');
        await openUrl(href);
      }}
    />
  );
}
