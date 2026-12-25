export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

/** Season of every month, January first. */
export const SEASON_BY_MONTH: readonly Season[] = [
  'winter', 'winter',
  'spring', 'spring', 'spring',
  'summer', 'summer', 'summer',
  'autumn', 'autumn', 'autumn',
  'winter',
];

export function seasonOf(date: Date): Season {
  return SEASON_BY_MONTH[date.getMonth()];
}

/**
 * Only for looking at a season before it comes. next.config.ts turns it on for `next dev`
 * and for preview deployments; production builds neither contain the switch nor read the stored date.
 */
export const SEASON_PREVIEW = process.env.NEXT_PUBLIC_SEASON_PREVIEW === '1';
/** Holds the pretended date, e.g. 2027-03-21. */
export const PREVIEW_KEY = 'season-preview-date';

/** The current time. While a season is previewed, the same time on the chosen day. */
export function today(): Date {
  const now = new Date();
  if (!SEASON_PREVIEW || typeof window === 'undefined') return now;
  try {
    const day = window.sessionStorage.getItem(PREVIEW_KEY)?.match(/^(\d{4})-(\d\d)-(\d\d)$/);
    if (day) now.setFullYear(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  } catch {
    // Storage can be blocked: the real date is used
  }
  return now;
}
