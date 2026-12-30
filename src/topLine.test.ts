import { describe, expect, it } from 'vitest';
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
