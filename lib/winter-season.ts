/**
 * Months (1 = January … 12 = December) when the winter mode is on.
 * Dec–Mar covers the four-month winter season. Edit this list to change it.
 */
export const WINTER_MONTHS: readonly number[] = [12, 1, 2, 3];

export function isWinterSeason(now: Date = new Date()): boolean {
  return WINTER_MONTHS.includes(now.getMonth() + 1);
}
