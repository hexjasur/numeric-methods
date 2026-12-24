'use client';

import { memo } from 'react';
import katex from 'katex';

// Rendering a formula takes about a millisecond, and the same ones appear in every step
// and on every re-render. The cache is bounded so a long session cannot grow without end.
const cache = new Map<string, string>();
const CACHE_LIMIT = 2000;

function html(tex: string, block: boolean): string {
  const key = `${block ? 'b' : 'i'}${tex}`;
  let result = cache.get(key);
  if (result === undefined) {
    if (cache.size >= CACHE_LIMIT) cache.clear();
    result = katex.renderToString(tex, { throwOnError: false, displayMode: block });
    cache.set(key, result);
  }
  return result;
}

/** One formula. `block` puts it on its own line in display style. */
export const Tex = memo(function Tex({
  tex,
  block = false,
  className,
}: {
  tex: string;
  block?: boolean;
  className?: string;
}) {
  const Tag = block ? 'div' : 'span';
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html(tex, block) }} />;
});
