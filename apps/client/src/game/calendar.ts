const MONTHS = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
] as const;

/** Day of the glorious era on which week 0 begins (14 March, year 1). */
const START_DAY = 72;
const DAYS_PER_YEAR = 364;
const DAYS_PER_MONTH = DAYS_PER_YEAR / 12;

/** "14 MARCH · YEAR 3 OF THE GLORIOUS ERA" for a game week. */
export function dateLabel(week: number): string {
  const day = START_DAY + week * 7;
  const year = Math.floor(day / DAYS_PER_YEAR) + 1;
  const dayOfYear = day % DAYS_PER_YEAR;
  const month = Math.min(11, Math.floor(dayOfYear / DAYS_PER_MONTH));
  const dayOfMonth = Math.floor(dayOfYear - month * DAYS_PER_MONTH) + 1;
  return `${dayOfMonth} ${MONTHS[month]} · YEAR ${year} OF THE GLORIOUS ERA`;
}

/** "24 APRIL · YEAR 4": the date without the era, for the narrow top bar. */
export function shortDateLabel(week: number): string {
  return dateLabel(week).replace(' OF THE GLORIOUS ERA', '');
}

/** Weeks in a game of the given length. */
export function weeksInEra(years: number): number {
  return years * 52;
}

/** Month of the year (0 = January) for a game week. */
export function monthOf(week: number): number {
  const dayOfYear = (START_DAY + week * 7) % DAYS_PER_YEAR;
  return Math.min(11, Math.floor(dayOfYear / DAYS_PER_MONTH));
}

/** Game weeks in one month (a full day and night passes in the window each month). */
export const WEEKS_PER_MONTH = 52 / 12;
