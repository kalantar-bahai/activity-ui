import { describe, expect, it, test } from 'vitest';
import { activityTopLine } from './topLine';

describe('activityTopLine (#77)', () => {
  it('an open activity: when it started', () => {
    expect(activityTopLine({ startDate: '2026-09-12', endDate: null, completed: false })).toBe('Started Sep 12, 2026');
  });
  it('a finished one: its start, then when it completed', () => {
    expect(activityTopLine({ startDate: '2026-09-12', endDate: '2026-11-12', completed: true })).toBe('Sep 12, 2026 – ✓ Completed Nov 12, 2026');
  });
  it('suspended: the word the history uses', () => {
    expect(activityTopLine({ startDate: '2026-09-12', endDate: '2026-11-12', completed: true, suspended: true })).toBe('Sep 12, 2026 – Suspended Nov 12, 2026');
  });
  it('open, even with an end date set, reads as open', () => {
    expect(activityTopLine({ startDate: '2026-09-12', endDate: '2026-11-12', completed: false })).toBe('Started Sep 12, 2026');
  });
  it('no start date recorded', () => {
    expect(activityTopLine({ startDate: null, endDate: null, completed: false })).toBe('Start date not recorded');
    expect(activityTopLine({ startDate: null, endDate: '2026-11-12', completed: true })).toBe('Start date not recorded – ✓ Completed Nov 12, 2026');
  });
  it('finished with no end date', () => {
    expect(activityTopLine({ startDate: '2026-09-12', endDate: null, completed: true })).toBe('Sep 12, 2026 – ✓ Completed');
  });
});

describe('activityTopLine: date precision (#81)', () => {
  test('a date held only to the month or year is never given a day', () => {
    expect(activityTopLine({ startDate: '2026-09-01', endDate: null, completed: false, startPrecision: 'MONTH' })).toBe('Started Sep 2026');
    expect(activityTopLine({ startDate: '2026-09-12', endDate: '2026-11-01', completed: true, endPrecision: 'MONTH' })).toBe('Sep 12, 2026 – ✓ Completed Nov 2026');
    expect(activityTopLine({ startDate: '2025-01-01', endDate: '2026-01-01', completed: true, startPrecision: 'YEAR', endPrecision: 'YEAR' })).toBe('2025 – ✓ Completed 2026');
  });
  test('no precision: to the day, as before', () => {
    expect(activityTopLine({ startDate: '2026-09-12', endDate: '2026-11-12', completed: true })).toBe('Sep 12, 2026 – ✓ Completed Nov 12, 2026');
  });
});
