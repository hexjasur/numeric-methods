'use client';

import { useId } from 'react';
import { useDecor, useSeason } from '@/components/season/use-season';

export type EpsiMood = 'idle' | 'point' | 'think' | 'happy' | 'sad';

const MOUTH: Record<EpsiMood, string> = {
  idle: 'M54 71 Q60 76 66 71',
  point: 'M54 70 Q60 77 66 70',
  think: 'M56 73 Q60 71 64 73',
  happy: 'M52 69 Q60 82 68 69 Z',
  sad: 'M54 75 Q60 69 66 75',
};

/**
 * Epsi, the mascot: a small yellow animal that works through problems with a pencil.
 * The tail is the letter ε, the accuracy every method on the site is stopped by.
 */
export function Epsi({ mood = 'idle', className = '' }: { mood?: EpsiMood; className?: string }) {
  const id = useId();
  const fur = `url(#${id}-fur)`;
  const season = useSeason();
  const dressed = useDecor('hat');
  return (
    <svg viewBox="0 -14 132 132" className={`epsi epsi-${mood} ${className}`} aria-hidden>
      <defs>
        <linearGradient id={`${id}-fur`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdc55" />
          <stop offset="1" stopColor="#ffb21a" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="110" rx="36" ry="4" fill="#000" opacity=".12" />
      {/* ε tail */}
      <g className="epsi-tail" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M80 98 C96 104 104 96 101 87 M121 56 C113 49 101 53 102 61 C103 67 109 68 114 68 C107 68 99 72 101 80 C103 89 115 90 122 83"
          stroke="#e8920a"
          strokeWidth="11"
        />
        <path
          d="M80 98 C96 104 104 96 101 87 M121 56 C113 49 101 53 102 61 C103 67 109 68 114 68 C107 68 99 72 101 80 C103 89 115 90 122 83"
          stroke="#ffc42e"
          strokeWidth="7"
        />
      </g>
      <g className="epsi-body">
        {/* ears */}
        <path d="M31 42 C24 22 32 12 44 26 Z" fill="#ffc42e" stroke="#e8920a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M89 42 C96 22 88 12 76 26 Z" fill="#ffc42e" stroke="#e8920a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M34 36 C31 26 35 21 41 29 Z M86 36 C89 26 85 21 79 29 Z" fill="#ff9d7a" />
        {/* feet and body */}
        <ellipse cx="46" cy="107" rx="10" ry="5" fill="#f29c0f" />
        <ellipse cx="74" cy="107" rx="10" ry="5" fill="#f29c0f" />
        <path
          d="M60 22 C84 22 97 42 97 69 C97 95 83 107 60 107 C37 107 23 95 23 69 C23 42 36 22 60 22 Z"
          fill={fur}
          stroke="#e8920a"
          strokeWidth="2"
        />
        {/* belly: a small plot of a sine curve */}
        <ellipse cx="60" cy="91" rx="21" ry="13" fill="#fff3c4" />
        <path d="M43 91 H77 M60 81 V101" stroke="#e8b94a" strokeWidth="1" />
        <path d="M44 91 C49 80 55 80 60 91 S71 102 76 91" fill="none" stroke="#e8480c" strokeWidth="2.4" strokeLinecap="round" />
        {/* face */}
        <g className="epsi-eyes" fill="#2a1c08">
          <ellipse cx="45" cy="57" rx="5.4" ry="7" />
          <ellipse cx="75" cy="57" rx="5.4" ry="7" />
          <circle cx="47" cy="54" r="2.1" fill="#fff" />
          <circle cx="77" cy="54" r="2.1" fill="#fff" />
        </g>
        <ellipse cx="34" cy="68" rx="5.5" ry="3.6" fill="#ff8a5c" opacity=".65" />
        <ellipse cx="86" cy="68" rx="5.5" ry="3.6" fill="#ff8a5c" opacity=".65" />
        <path d="M57 63.5 h6 l-3 3.4 Z" fill="#7a3d0c" strokeLinejoin="round" />
        <path d={MOUTH[mood]} fill={mood === 'happy' ? '#b5311a' : 'none'} stroke="#2a1c08" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        {/* left arm with the pencil */}
        <g className="epsi-arm">
          <path d="M27 80 C17 78 13 72 13 66" fill="none" stroke="#e8920a" strokeWidth="10" strokeLinecap="round" />
          <path d="M27 80 C17 78 13 72 13 66" fill="none" stroke="#ffc42e" strokeWidth="6.5" strokeLinecap="round" />
          <g transform="rotate(-24 12 62)">
            <path d="M8.5 40 h7 v24 h-7 Z" fill="#e8480c" />
            <path d="M8.5 40 L12 31 L15.5 40 Z" fill="#ffe3b3" />
            <path d="M10.7 34.5 L12 31 L13.3 34.5 Z" fill="#2a1c08" />
            <path d="M8.5 64 h7 v4 h-7 Z" fill="#ff9d9d" />
          </g>
        </g>
        {dressed && season === 'summer' && (
          <g>
            <path d="M34 53H54V60C54 67 36 68 34 58ZM66 53H86V58C84 68 66 67 66 60Z" fill="#1c2530" stroke="#0d131a" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M54 55Q60 51.500 66 55M34 54.500 26 52M86 54.500 94 52" fill="none" stroke="#0d131a" strokeWidth="2.600" strokeLinecap="round" />
            <path d="M38 56.500 43 62M43 56.500 46 60M70 56.500 75 62" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity=".55" />
          </g>
        )}
        {dressed && season && (
          <image
            href={`/season/hat-${season}.svg`}
            width="66"
            height="50"
            transform="translate(24 -13) rotate(-6 33 40) scale(1.08)"
          />
        )}
        <path d="M93 80 C101 83 103 88 101 92" fill="none" stroke="#ffb21a" strokeWidth="7" strokeLinecap="round" />
      </g>
    </svg>
  );
}
