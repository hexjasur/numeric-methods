'use client';

import { useSyncExternalStore } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { Epsi } from '@/components/mascot/epsi';
import { useWinter } from '@/components/winter/use-winter';

const LAMPS = 31;
const LAMP_COLORS = ['#ffcf3f', '#ff5a4d', '#4fd1ff', '#8fe36b', '#ff8ad1'];
const SYMBOLS = [
  { symbol: '∫', x: 86, y: 118 },
  { symbol: 'π', x: 126, y: 140 },
  { symbol: 'Σ', x: 82, y: 170 },
  { symbol: '√', x: 134, y: 178 },
];

const STARS = [[40, 30], [150, 52], [250, 22], [330, 60], [400, 28], [470, 70], [560, 18], [610, 58], [90, 80], [300, 100]];

/** 31 lamps along three garlands of the tree, one for every day of December. */
const LAMP_POINTS = Array.from({ length: LAMPS }, (_, k) => {
  const row = k < 7 ? 0 : k < 17 ? 1 : 2;
  const [start, count] = [[0, 7], [7, 10], [17, 14]][row];
  const half = [27, 45, 64][row];
  const share = (k - start) / (count - 1);
  return {
    x: 106 - half + 2 * half * share,
    y: [92, 136, 188][row] + Math.sin(share * Math.PI) * 11 - share * 7,
  };
});

const everySecond = (callback: () => void) => {
  const timer = window.setInterval(callback, 1000);
  return () => window.clearInterval(timer);
};

/** Countdown to the New Year beside a tree that lights one more lamp every December day. */
export function NewYearCard() {
  const { t } = useI18n();
  const winter = useWinter();
  const seconds = useSyncExternalStore(everySecond, () => Math.floor(Date.now() / 1000), () => 0);
  if (!winter || seconds === 0) return null;

  const now = new Date(seconds * 1000);
  const celebrating = now.getMonth() === 0 && now.getDate() <= 14;
  const year = celebrating ? now.getFullYear() : now.getFullYear() + 1;
  const lit = now.getMonth() === 11 ? now.getDate() : LAMPS;
  const left = Math.max(0, Math.floor(new Date(year, 0, 1).getTime() / 1000) - seconds);
  const parts = [
    { value: Math.floor(left / 86400), label: t('winter.days') },
    { value: Math.floor(left / 3600) % 24, label: t('winter.hours') },
    { value: Math.floor(left / 60) % 60, label: t('winter.minutes') },
    { value: left % 60, label: t('winter.seconds') },
  ];

  return (
    <section className="relative mb-[18px] overflow-hidden rounded-xl border border-[#274b6e] bg-[linear-gradient(#0d2440,#1d4a73_70%,#3f79a6)] text-white">
      <svg viewBox="0 0 640 240" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full" aria-hidden>
        <g fill="#fff">
          {STARS.map(([x, y], i) => (
            <circle key={x} cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.1} opacity={i % 2 ? 0.9 : 0.55} />
          ))}
        </g>
      </svg>
      <svg viewBox="0 0 640 50" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-11 w-full" aria-hidden>
        <path d="M0 14C90-6 170 8 260 12S450-4 640 8V50H0Z" fill="#c9deee" opacity=".55" />
        <path d="M0 30C120 12 220 32 340 28S540 14 640 26V50H0Z" fill="#fff" />
      </svg>
      <svg viewBox="20 0 172 220" className="absolute bottom-2 left-3 h-44 sm:left-auto sm:right-36 sm:h-[calc(100%-1.25rem)]" aria-hidden>
          <path d="M99 190h14v26H99Z" fill="#7a4a2b" />
          <path d="M106 34 144 100H126L164 156H142L184 204H28L70 156H48L86 100H68Z" fill="#1f7a55" stroke="#1f7a55" strokeWidth="6" strokeLinejoin="round" />
          <path d="M106 34 144 100H126L164 156H142L184 204H106Z" fill="#145c40" opacity=".55" />
          {LAMP_POINTS.map(({ x, y }, k) => (
            <circle
              key={k}
              cx={x}
              cy={y}
              r={k === lit - 1 ? 5 : 3.6}
              fill={k < lit ? LAMP_COLORS[k % LAMP_COLORS.length] : '#0f4732'}
              className={k < lit ? `winter-lamp winter-lamp-${k % 3}` : undefined}
            />
          ))}
          {SYMBOLS.map(({ symbol, x, y }) => (
            <g key={symbol}>
              <circle cx={x} cy={y - 2} r="10.5" fill="#fff4cf" stroke="#e8920a" strokeWidth="1.4" />
              <text x={x} y={y + 3} textAnchor="middle" fontSize="14" fontWeight="700" fill="#a33208">
                {symbol}
              </text>
            </g>
          ))}
          <path d="M106 8l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z" fill="#ffcf3f" stroke="#e8920a" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <Epsi mood="happy" className="absolute bottom-1 right-4 w-24 sm:w-28" />
      <div className="relative max-w-[430px] p-5 [text-shadow:0_1px_6px_#0d2440] max-sm:pb-52 sm:p-7 sm:pb-16">
        <h2 className="text-[22px] font-bold leading-tight tracking-[-.02em] sm:text-[27px]">
          {t(celebrating ? 'winter.happy' : 'winter.until', { year })}
        </h2>
        {!celebrating && (
          <dl className="mt-4 flex gap-2" role="timer">
            {parts.map(({ value, label }) => (
              <div key={label} className="flex min-w-[58px] flex-col-reverse rounded-lg bg-white/15 px-2 py-2 text-center">
                <dt className="text-[12px] text-white/85">{label}</dt>
                <dd className="m-0 font-mono text-[24px] font-bold leading-tight tabular-nums">
                  {String(value).padStart(2, '0')}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-3 max-w-[300px] text-[14px] leading-relaxed text-white/90">
          {t(celebrating ? 'winter.wish' : 'winter.lamps', { lit, total: LAMPS })}
        </p>
      </div>
    </section>
  );
}
