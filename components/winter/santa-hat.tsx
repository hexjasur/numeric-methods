import { useId } from 'react';

/** Shapes of the hat in a 66×50 box, for use inside another drawing. */
export function SantaHatShape() {
  const id = useId();
  const [red, fur] = [`${id}-red`, `${id}-fur`];
  return (
    <>
      <defs>
        <linearGradient id={red} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4434a" />
          <stop offset=".55" stopColor="#d81f2f" />
          <stop offset="1" stopColor="#a3121f" />
        </linearGradient>
        <linearGradient id={fur} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#d9e4ee" />
        </linearGradient>
      </defs>
      <path d="M7 37C9 20 22 5 39 5c11 0 18 7 19 19-4-4-9-5-12-2 1 6 5 10 7 15Z" fill={`url(#${red})`} />
      <path d="M39 5c11 0 18 7 19 19-4-4-9-5-12-2-1-6-4-11-9-14Z" fill="#8f0f1b" opacity=".35" />
      <path d="M16 31c3-9 9-16 18-19" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="2.4" strokeLinecap="round" />
      <g fill={`url(#${fur})`} stroke="#a9bccd" strokeWidth=".9">
        <circle cx="58" cy="26" r="6" />
        <path d="M6 45c-5-1-5-8-1-9 1-4 6-5 9-3 3-3 7-3 10 0 3-3 8-3 10 0 3-3 8-3 10 0 3-2 8-1 9 3 5 1 5 8 0 9-2 3-6 3-9 1-3 3-7 3-10 0-3 3-7 3-10 0-3 3-7 2-9 0-3 2-7 2-9-1Z" />
      </g>
    </>
  );
}

/**
 * Santa hat to put on a letter or a logo. Always in the page and shown by CSS while the
 * season is on, so it is already there on the splash screen, before React starts.
 */
export function SantaHat({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 66 50" aria-hidden className={`winter-hat pointer-events-none absolute h-auto ${className}`}>
      <SantaHatShape />
    </svg>
  );
}
