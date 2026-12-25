const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// 2026-03-05 → Mar 5, 2026; anything else is shown as it is.
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  return m && month ? `${month} ${Number(m[3])}, ${m[1]}` : iso;
}

// Today on the user's own clock, as YYYY-MM-DD.
export function localToday(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// How precisely a date in a person's history is known (activity-ui #31).
export type DatePrecision = 'DAY' | 'MONTH' | 'YEAR';
export const DATE_NOT_RECORDED = 'date not recorded';

// A history date, as precisely as it is known: DAY (the default) "Jan 12, 2024", MONTH "Jan 2024", YEAR "2024", and
// none "date not recorded". A date given only to the month or year is never given a day. All the wording is here, so
// it changes in one place (Q286).
export function formatActivityDate(date: string | null, precision: DatePrecision = 'DAY'): string {
  if (!date) return DATE_NOT_RECORDED;
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(date);
  if (!m) return date;
  const [, year, mm, dd] = m;
  const month = mm ? MONTHS[Number(mm) - 1] : undefined;
  if (precision === 'YEAR' || !month) return year;
  if (precision === 'MONTH' || !dd) return `${month} ${year}`;
  return formatDate(date);
}
