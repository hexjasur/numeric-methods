'use client';

import { useSyncExternalStore } from 'react';
import { PREVIEW_KEY, seasonOf, today } from '@/lib/season';
import { subscribeSettings, writeSettings } from '@/lib/settings';

/** Days that show the most of every season. */
const DAYS = [
  { day: '2026-12-25', label: '❄️ Qiş' },
  { day: '2027-03-21', label: '🌸 Bahor' },
  { day: '2027-07-10', label: '☀️ Yoz' },
  { day: '2027-09-02', label: '🍂 Kuz' },
];

const stored = () => window.sessionStorage.getItem(PREVIEW_KEY) ?? '';

/**
 * Switch between the seasons for the people who work on the site. It exists only in
 * `next dev` and on preview deployments, see SEASON_PREVIEW.
 */
export function SeasonPreview() {
  const chosen = useSyncExternalStore(subscribeSettings, stored, () => null);
  if (chosen === null) return null;
  const choose = (day: string) => {
    if (day) window.sessionStorage.setItem(PREVIEW_KEY, day);
    else window.sessionStorage.removeItem(PREVIEW_KEY);
    writeSettings({}); // applies the new date everywhere
  };
  const button = (day: string, label: string) => (
    <button
      key={day}
      type="button"
      aria-pressed={chosen === day}
      onClick={() => choose(day)}
      className={`rounded-md px-2 py-1 ${chosen === day ? 'bg-white text-black' : 'hover:bg-white/15'}`}
    >
      {label}
    </button>
  );
  return (
    <div
      id="season-preview"
      className="no-print fixed bottom-3 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-1 rounded-lg bg-black/85 p-1 text-[12px] font-semibold text-white shadow-xl max-md:bottom-[84px]"
    >
      <span className="px-1.5 opacity-70">{seasonOf(today())}</span>
      {button('', 'Avto')}
      {DAYS.map(({ day, label }) => button(day, label))}
    </div>
  );
}
