import { describe, expect, test } from 'vitest';
import { activityDatesText, type ActivityRecord } from './activityRecord';
import { withOwnDates } from './ownDates';

// #48 (tutor desk Q51; na #620, tt #93): a person's own joined and left dates narrow a history row, the same in both apps.
const row = (over: Partial<ActivityRecord> = {}): ActivityRecord => ({ activityId: 'A1', activityType: 'sc', heldAt: 'Clover Farm', role: 'PARTICIPANT',
  studyItem: 'Book 1', studyItemTitle: null, startDate: '2026-09-01', endDate: null, completed: false, current: true, personCompleted: null, ...over });

describe('withOwnDates', () => {
  test('joined after the row started: their own day; about only when read from SRP', () => {
    expect(withOwnDates(row(), { joinedOn: '2026-09-05', joinedHow: 'APP' })).toMatchObject({ startDate: '2026-09-05', startPrecision: 'DAY', startApprox: false });
    expect(withOwnDates(row(), { joinedOn: '2026-09-05', joinedHow: 'SRP_READ' })).toMatchObject({ startDate: '2026-09-05', startApprox: true });
  });
  test('joined before the row started (a later book): the row\'s start, no about', () => {
    expect(withOwnDates(row(), { joinedOn: '2026-08-01', joinedHow: 'SRP_READ' })).toMatchObject({ startDate: '2026-09-01', startApprox: false });
  });
  test('a row with no start takes their joined day', () => {
    expect(withOwnDates(row({ startDate: null }), { joinedOn: '2026-09-05', joinedHow: 'APP' })).toMatchObject({ startDate: '2026-09-05' });
  });
  test('a running row with leftOn ends there and is left', () => {
    expect(withOwnDates(row(), { leftOn: '2026-11-03', leftHow: 'SRP_READ' })).toMatchObject({ endDate: '2026-11-03', endApprox: true, endPrecision: 'DAY', current: false, left: true });
  });
  test('left before an ended row ended, not completed: that day, left', () => {
    expect(withOwnDates(row({ endDate: '2026-12-01', current: false }), { leftOn: '2026-11-03', leftHow: 'APP' })).toMatchObject({ endDate: '2026-11-03', endApprox: false, left: true });
  });
  test('left after the row ended: the row\'s end, as it was', () => {
    const r = row({ endDate: '2026-10-01', current: false, completed: true });
    expect(withOwnDates(r, { leftOn: '2026-11-03', leftHow: 'SRP_READ' })).toEqual({ ...r, startApprox: false, endApprox: false });
  });
  test('no own dates: the row unchanged, apart from no about', () => {
    const r = row({ startPrecision: 'MONTH', left: true });
    expect(withOwnDates(r, {})).toEqual({ ...r, startApprox: false, endApprox: false });
    expect(withOwnDates(r, { joinedOn: null, joinedHow: null, leftOn: null, leftHow: null })).toEqual({ ...r, startApprox: false, endApprox: false });
  });
  test('the line it makes', () => {
    expect(activityDatesText(withOwnDates(row(), { joinedOn: '2026-09-05', joinedHow: 'SRP_READ', leftOn: '2026-11-03', leftHow: 'APP' }))).toBe('about Sep 5, 2026 → Nov 3, 2026 · left');
  });
});
