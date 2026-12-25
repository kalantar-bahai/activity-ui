import { describe, expect, test } from 'vitest';
import { formatActivityDate, formatDate, localToday } from './dates';

describe('dates', () => {
  test('a date is shown as Mon D, YYYY; anything else as it is', () => {
    expect(formatDate('2026-03-05')).toBe('Mar 5, 2026');
    expect(formatDate('soon')).toBe('soon');
  });
  test("today is the user's own day", () => {
    expect(localToday(new Date(2026, 0, 9, 23, 30))).toBe('2026-01-09');
  });
});

// #31: a person's history, said as precisely as the date is known, never inventing a day.
describe('formatActivityDate', () => {
  test('DAY, the default: as formatDate', () => {
    expect(formatActivityDate('2024-01-12')).toBe('Jan 12, 2024');
    expect(formatActivityDate('2024-01-12', 'DAY')).toBe('Jan 12, 2024');
  });
  test('MONTH and YEAR', () => {
    expect(formatActivityDate('2024-01-12', 'MONTH')).toBe('Jan 2024');
    expect(formatActivityDate('2024-01-12', 'YEAR')).toBe('2024');
  });
  test('a date given only to the month or year is never given a day', () => {
    expect(formatActivityDate('2024-01')).toBe('Jan 2024');
    expect(formatActivityDate('2024')).toBe('2024');
    expect(formatActivityDate('2024-01', 'DAY')).toBe('Jan 2024');
  });
  test('no date: date not recorded; anything else as it is', () => {
    expect(formatActivityDate(null)).toBe('date not recorded');
    expect(formatActivityDate(null, 'MONTH')).toBe('date not recorded');
    expect(formatActivityDate('soon')).toBe('soon');
  });
});
