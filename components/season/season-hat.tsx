/**
 * Hat of the season to put on a letter or a logo: a Santa hat, a do‘ppi, a straw hat or a
 * graduation cap. CSS picks the picture, so it is there on the splash screen, before React.
 */
export function SeasonHat({ className = '' }: { className?: string }) {
  return <i aria-hidden className={`season-hat pointer-events-none absolute ${className}`} />;
}
