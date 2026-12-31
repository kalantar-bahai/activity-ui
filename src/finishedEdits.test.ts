import { describe, expect, test } from 'vitest';
import { ACTIVITY_EDIT_REFUSALS, editActions, endedRemovable, validateActivityDates } from './finishedEdits';

describe('editActions', () => {
  const act = (over: object = {}) => ({ activityType: 'cc', completed: true, changeKinds: [], ...over }) as never;
  const all = ['ENDED_ADD', 'ENDED_REMOVE', 'ENDED_CURRENT', 'ACTIVITY_DATES', 'ITEM_DATES', 'ITEM_FACILITATOR'];

  // aui #68 (owner): a control shows only when its kind is in changeKinds.
  test('a finished activity offers each kind cluster-notebook lists', () => {
    expect(editActions(act({ changeKinds: all }))).toEqual({
      endedAdd: true, endedRemove: true, endedCurrent: true, dates: true, endDate: true, itemDates: true, itemFacilitator: true,
    });
    expect(editActions(act())).toEqual({
      endedAdd: false, endedRemove: false, endedCurrent: false, dates: false, endDate: false, itemDates: false, itemFacilitator: false,
    });
    expect(editActions(act({ changeKinds: ['ENDED_REMOVE'] }))).toMatchObject({ endedAdd: false, endedRemove: true });
  });

  test('an open activity: its start date and its completed items, never the roster or an end date', () => {
    expect(editActions(act({ completed: false, changeKinds: all }))).toEqual({
      endedAdd: false, endedRemove: false, endedCurrent: false, dates: true, endDate: false, itemDates: true, itemFacilitator: true,
    });
  });

  test("a circle's book dates are its own dates (CIRCLE_BOOK_DATES)", () => {
    expect(editActions(act({ activityType: 'sc', changeKinds: all }))).toMatchObject({ itemDates: false, itemFacilitator: true, dates: true });
  });
});

describe('validateActivityDates', () => {
  const today = '2026-12-30';
  test('a start, not in the future', () => {
    expect(validateActivityDates({ start: '', end: '', today, ended: false })).toBe('Enter the start date.');
    expect(validateActivityDates({ start: '2027-01-01', end: '', today, ended: false })).toBe("The date can't be in the future.");
    expect(validateActivityDates({ start: '2026-01-01', end: '', today, ended: false })).toBeNull();
  });
  test('a finished activity also has an end, on or after the start', () => {
    expect(validateActivityDates({ start: '2026-01-01', end: '', today, ended: true })).toBe('Enter the end date.');
    expect(validateActivityDates({ start: '2026-01-01', end: '2027-01-01', today, ended: true })).toBe("The date can't be in the future.");
    expect(validateActivityDates({ start: '2026-02-01', end: '2026-01-01', today, ended: true })).toBe("The end can't be before the start.");
    expect(validateActivityDates({ start: '2026-01-01', end: '2026-01-01', today, ended: true })).toBeNull();
  });
  test('an open activity ignores the end', () => {
    expect(validateActivityDates({ start: '2026-02-01', end: '2026-01-01', today, ended: false })).toBeNull();
  });
});

describe('ACTIVITY_EDIT_REFUSALS', () => {
  // Coordinator 2026-12-30: the texts as approved.
  test('plain words for each refusal', () => {
    expect(ACTIVITY_EDIT_REFUSALS.PERSON_NOT_IN_SRP).toBe('Push them to SRP first.');
    expect(ACTIVITY_EDIT_REFUSALS.CHANGE_PENDING).toBe("Another change is waiting for SRP. Try again once it's done.");
    expect(ACTIVITY_EDIT_REFUSALS.BAD_DATE).toBe("Dates can't be in the future, and the end can't be before the start.");
    for (const code of ['ALREADY_ON_ACTIVITY', 'NOT_ON_ACTIVITY', 'NOT_ON_ITEM', 'NO_SUCH_ITEM', 'NO_CHANGE', 'ACTIVITY_NOT_COMPLETED',
      'NO_CURRENT_MARK', 'START_AFTER_ITEM', 'END_BEFORE_ITEM', 'ITEM_OUTSIDE_ACTIVITY', 'CIRCLE_BOOK_DATES', 'NOT_YET_AVAILABLE', 'ITEM_NOT_ALL_COMPLETED', 'SC_TUTOR_CURRENT_HELD']) {
      expect(ACTIVITY_EDIT_REFUSALS[code], code).toMatch(/\.$/);
    }
  });
});

describe('endedRemovable', () => {
  // Confirmed with cluster-notebook 2026-12-30: a record here, in SRP.
  test('someone with a record here who is in SRP', () => {
    expect(endedRemovable({ individualId: 'i1', inSrp: true })).toBe(true);
    expect(endedRemovable({ individualId: 'i1' })).toBe(true);
    expect(endedRemovable({ individualId: 'i1', inSrp: false })).toBe(false);
    expect(endedRemovable({ individualId: null, inSrp: true })).toBe(false);
  });
});
