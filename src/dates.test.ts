import { describe, expect, test } from 'vitest';
import { formatDate, localToday } from './dates';

describe('dates', () => {
  test('a date is shown as Mon D, YYYY; anything else as it is', () => {
    expect(formatDate('2026-03-05')).toBe('Mar 5, 2026');
    expect(formatDate('soon')).toBe('soon');
  });
  test("today is the user's own day", () => {
    expect(localToday(new Date(2026, 0, 9, 23, 30))).toBe('2026-01-09');
  });
});
