import { describe, expect, test } from 'vitest';
import { itemRows, rosterRows, type RowsActivity } from './rosterRows';
import type { Roster, RosterPerson } from './types';
import type { DrawnStudyItem } from './waitingChanges';

const p = (id: string, over: Partial<RosterPerson> = {}): RosterPerson => ({
  individualId: id, firstName: id.toUpperCase(), familyName: 'Example', coFacilitator: null, completed: null, current: true, ...over,
});
const roster = (people: RosterPerson[]): Roster => ({ people, others: 0, outsideRegion: 0, total: people.length });
const book = (over: Partial<DrawnStudyItem> = {}): DrawnStudyItem => ({
  name: 'Book 1', shortName: null, title: null, startDate: '2026-09-12', endDate: null, completed: false, completedCount: 0,
  facilitators: roster([p('t')]), participants: roster([p('a'), p('b', { current: false })]), ...over,
});
const ALL = ['ADD_PERSON', 'REMOVE_PERSON', 'COMPLETE', 'SUSPEND', 'CORRECT', 'ENDED_ADD', 'ENDED_REMOVE', 'ENDED_CURRENT'];
const open = (over: Partial<RowsActivity> = {}): RowsActivity => ({
  id: 'act', activityType: 'sc', completed: false, endDate: null,
  facilitators: roster([p('t')]), participants: roster([p('a')]),
  currentStudyItem: book(), completedStudyItems: [], pendingChanges: [], changeKinds: ALL, ...over,
});
const finishedBook = book({ endDate: '2026-11-12', completed: true, completedCount: 1, participants: roster([p('a', { completed: true }), p('b', { completed: false })]) });
const finished = (over: Partial<RowsActivity> = {}): RowsActivity => open({
  completed: true, endDate: '2026-11-12', currentStudyItem: null, completedStudyItems: [finishedBook],
  facilitators: roster([p('t', { canMarkCurrent: true, current: true, inSrp: true })]), participants: roster([p('a'), p('b')]), ...over,
});

describe('rosterRows: open study circle (#77)', () => {
  test("the current book's lists, so who stopped stays, unticked; Current ticks by current", () => {
    const rows = rosterRows(open(), 'PARTICIPANT')!;
    expect(rows.roster.people.map(x => x.individualId)).toEqual(['a', 'b']);
    expect(rows.check!.label).toBe('Current');
    expect(rows.roster.people.map(x => rows.check!.checked(x))).toEqual([true, false]);
  });
  test('untick = remove (or cancel a waiting add); tick back = add', () => {
    const rows = rosterRows(open(), 'PARTICIPANT')!;
    expect(rows.check!.change('a', false)).toEqual({ action: 'remove', activityId: 'act', individualId: 'a', role: 'PARTICIPANT' });
    expect(rows.check!.change('b', true)).toEqual({ action: 'add', activityId: 'act', individualId: 'b', role: 'PARTICIPANT' });
    const waiting = open({ pendingChanges: [{ id: 'c1', kind: 'ADD_PERSON', status: 'PENDING', requestedAt: '', people: [{ individualId: 'a', name: null, role: 'PARTICIPANT', completed: null, continues: null }], endDate: null, item: null, next: null }] });
    expect(rosterRows(waiting, 'PARTICIPANT')!.check!.change('a', false)).toEqual({ action: 'cancel', changeId: 'c1' });
  });
  test('each way only with its kind; never for someone without a record', () => {
    const noRemove = rosterRows(open({ changeKinds: ['ADD_PERSON'] }), 'PARTICIPANT')!;
    expect(noRemove.check!.can(p('a'))).toBe(false);
    expect(noRemove.check!.can(p('b', { current: false }))).toBe(true);
    const noAdd = rosterRows(open({ changeKinds: ['REMOVE_PERSON'] }), 'PARTICIPANT')!;
    expect(noAdd.check!.can(p('b', { current: false }))).toBe(false);
    expect(noAdd.check!.can(p('a', { individualId: null }))).toBe(false);
  });
  test('nothing while a completion waits; no kinds, no box', () => {
    const ending = open({ pendingChanges: [{ id: 'c2', kind: 'COMPLETE', status: 'PENDING', requestedAt: '', people: [], endDate: '2026-11-12', item: null, next: null }] });
    expect(rosterRows(ending, 'PARTICIPANT')!.check).toBeNull();
    expect(rosterRows(open({ changeKinds: [] }), 'FACILITATOR')!.check).toBeNull();
  });
  test('the open bin (Q69 A): only with DELETE_PERSON in changeKinds and the person\'s canDelete', () => {
    expect(rosterRows(open(), 'PARTICIPANT')!.bin).toBeNull();
    const rows = rosterRows(open({ changeKinds: [...ALL, 'DELETE_PERSON'] }), 'PARTICIPANT')!;
    expect(rows.bin!.can(p('a', { canDelete: true }))).toBe(true);
    expect(rows.bin!.can(p('a'))).toBe(false);
    expect(rows.bin!.can(p('a', { canDelete: true, individualId: null }))).toBe(false);
    expect(rows.bin!.change('a')).toEqual({ action: 'deletePerson', activityId: 'act', individualId: 'a', role: 'PARTICIPANT' });
    expect(rows.bin!.confirm(p('a', { canDelete: true }))).toBe('Delete A Example from this circle? Only if they were added by mistake. To show they stopped coming, untick instead.');
  });
  test('the open bin on a waiting PENDING add cancels it at once, no confirm', () => {
    const waiting = open({ changeKinds: ['ADD_PERSON', 'DELETE_PERSON'], pendingChanges: [change('ADD_PERSON', 'PENDING', 'z')] });
    const rows = rosterRows(waiting, 'PARTICIPANT')!;
    expect(rows.bin!.can(p('z'))).toBe(true);
    expect(rows.bin!.confirm(p('z'))).toBeUndefined();
    expect(rows.bin!.change('z')).toEqual({ action: 'cancel', changeId: 'c-ADD_PERSON-z' });
    expect(rows.bin!.can(p('a', { canDelete: true }))).toBe(true);
    expect(rosterRows(open({ changeKinds: ['ADD_PERSON'], pendingChanges: [change('ADD_PERSON', 'PENDING', 'z')] }), 'PARTICIPANT')!.bin).toBeNull();
  });
  test('the open bin waits while a change for that person waits', () => {
    const rows = rosterRows(open({ changeKinds: [...ALL, 'DELETE_PERSON'], pendingChanges: [change('DELETE_PERSON', 'PENDING', 'a')] }), 'PARTICIPANT')!;
    expect(rows.bin!.can(p('a', { canDelete: true }))).toBe(false);
  });
  test('no current book: the activity\'s own list', () => {
    expect(rosterRows(open({ currentStudyItem: null }), 'PARTICIPANT')!.roster.people.map(x => x.individualId)).toEqual(['a']);
  });
});

describe('rosterRows: finished study circle (#77)', () => {
  test("participants: the book's own marks; Completed = CORRECT on the book", () => {
    const rows = rosterRows(finished(), 'PARTICIPANT')!;
    expect(rows.roster).toBe(finishedBook.participants);
    expect(rows.check!.label).toBe('Completed');
    expect(rows.roster.people.map(x => rows.check!.checked(x))).toEqual([true, false]);
    expect(rows.check!.can(p('b'))).toBe(true);
    expect(rows.check!.change('b', true)).toEqual({ action: 'correct', activityId: 'act', studyItem: 'Book 1', itemStartDate: '2026-09-12', individualId: 'b', completed: true });
    // Without CORRECT the box is read only (#81).
    expect(rosterRows(finished({ changeKinds: ['ENDED_REMOVE'] }), 'PARTICIPANT')!.check!.can(p('b'))).toBe(false);
  });
  test("tutors: Completed is their Current (ENDED_CURRENT), only where canMarkCurrent", () => {
    const rows = rosterRows(finished(), 'FACILITATOR')!;
    expect(rows.check!.label).toBe('Completed');
    const t = rows.roster.people[0];
    expect(rows.check!.checked(t)).toBe(true);
    expect(rows.check!.checked({ ...t, current: false })).toBe(false);
    expect(rows.check!.can(t)).toBe(true);
    expect(rows.check!.can({ ...t, canMarkCurrent: false })).toBe(false);
    expect(rows.check!.change('t', false)).toEqual({ action: 'endedCurrent', activityId: 'act', individualId: 't', role: 'FACILITATOR', current: false });
  });
  test('bin = ENDED_REMOVE, after the one line; a waiting add is cancelled at once', () => {
    const rows = rosterRows(finished(), 'PARTICIPANT')!;
    expect(rows.bin!.can(p('a'))).toBe(true);
    expect(rows.bin!.can(p('a', { inSrp: false }))).toBe(false);
    expect(rows.bin!.confirm(p('a'))).toBe('Delete A Example from this circle? Only if they were added by mistake. To show they stopped coming, untick instead.');
    expect(rows.bin!.change('a')).toEqual({ action: 'endedRemove', activityId: 'act', individualId: 'a', role: 'PARTICIPANT' });
    const waiting = finished({ pendingChanges: [{ id: 'c3', kind: 'ENDED_ADD', status: 'PENDING', requestedAt: '', people: [{ individualId: 'n', name: 'N Example', role: 'PARTICIPANT', completed: null, continues: null }], endDate: null, item: null, next: null }] });
    const w = rosterRows(waiting, 'PARTICIPANT')!;
    expect(w.bin!.can(p('n', { inSrp: false }))).toBe(true);
    expect(w.bin!.confirm(p('n'))).toBeUndefined();
    expect(w.bin!.change('n')).toEqual({ action: 'cancel', changeId: 'c3' });
    expect(rosterRows(finished({ changeKinds: ['CORRECT'] }), 'PARTICIPANT')!.bin).toBeNull();
  });
});

describe('rosterRows: classes and groups (Q69)', () => {
  test('open: the same rows as a circle, with words for the type', () => {
    const rows = rosterRows(open({ activityType: 'cc', changeKinds: [...ALL, 'DELETE_PERSON'] }), 'PARTICIPANT')!;
    expect(rows.roster.people.map(x => x.individualId)).toEqual(['a', 'b']);
    expect(rows.check!.label).toBe('Current');
    expect(rows.bin!.confirm(p('a', { canDelete: true }))).toContain('from this class?');
  });
  test('finished: null, the rows are under each completed item (itemRows)', () => {
    expect(rosterRows(finished({ activityType: 'jyg' }), 'PARTICIPANT')).toBeNull();
    expect(rosterRows(finished({ activityType: 'cc' }), 'FACILITATOR')).toBeNull();
  });
});

describe('itemRows: a class or group, under each completed item (Q69 A, #86)', () => {
  const grade2 = book({ name: 'Grade 2', startDate: '2025-09-01', endDate: '2026-06-01', completed: true,
    facilitators: roster([p('t')]), participants: roster([p('a', { completed: true }), p('c', { completed: false })]) });
  const cc = (over: Partial<RowsActivity> = {}) => finished({ activityType: 'cc', completedStudyItems: [finishedBook, grade2], ...over });
  test("participants: that item's list; Completed = CORRECT on that item", () => {
    const rows = itemRows(cc(), 1, 'PARTICIPANT')!;
    expect(rows.roster.people.map(x => x.individualId)).toEqual(['a', 'c']);
    expect(rows.check!.label).toBe('Completed');
    expect(rows.roster.people.map(x => rows.check!.checked(x))).toEqual([true, false]);
    expect(rows.check!.can(p('c'))).toBe(true);
    expect(rows.check!.change('c', true)).toEqual({ action: 'correct', activityId: 'act', studyItem: 'Grade 2', itemStartDate: '2025-09-01', individualId: 'c', completed: true });
    expect(rows.bin!.can(p('c'))).toBe(false);
  });
  test('facilitators: names, no box (ITEM_CREDIT waits, tutor Q70)', () => {
    const rows = itemRows(cc(), 1, 'FACILITATOR')!;
    expect(rows.roster.people.map(x => x.individualId)).toEqual(['t']);
    expect(rows.check).toBeNull();
  });
  test("the item bin (cluster-notebook #801): where that row's canDelete, for either role, after the one line", () => {
    for (const role of ['PARTICIPANT', 'FACILITATOR'] as const) {
      const rows = itemRows(cc(), 1, role)!;
      expect(rows.bin!.can(p('a', { canDelete: true }))).toBe(true);
      expect(rows.bin!.can(p('a'))).toBe(false);
      expect(rows.bin!.can(p('a', { canDelete: true, individualId: null }))).toBe(false);
      expect(rows.bin!.confirm(p('a', { canDelete: true }))).toBe('Delete A Example from this class? Only if they were added by mistake. To show they stopped coming, untick instead.');
      expect(rows.bin!.change('a')).toEqual({ action: 'removeFromItem', activityId: 'act', studyItem: 'Grade 2', itemStart: '2025-09-01', individualId: 'a', role });
    }
    expect(itemRows(cc({ pendingChanges: [change('CORRECT', 'PENDING', 'a')] }), 1, 'PARTICIPANT')!.bin!.can(p('a', { canDelete: true }))).toBe(false);
  });
  test('read only without CORRECT, for someone with no record, or while their change waits', () => {
    const none = itemRows(cc({ changeKinds: [] }), 1, 'PARTICIPANT')!;
    expect(none.check!.show!(p('a'))).toBe(true);
    expect(none.check!.can(p('a'))).toBe(false);
    const rows = itemRows(cc(), 1, 'PARTICIPANT')!;
    expect(rows.check!.can(p('a', { individualId: null }))).toBe(false);
    expect(itemRows(cc({ pendingChanges: [change('CORRECT', 'PENDING', 'c')] }), 1, 'PARTICIPANT')!.check!.can(p('c'))).toBe(false);
  });
  test("an open class's or group's earlier items too (#86): the same rows", () => {
    const going = open({ activityType: 'jyg', completedStudyItems: [grade2] });
    const rows = itemRows(going, 0, 'PARTICIPANT')!;
    expect(rows.roster.people.map(x => x.individualId)).toEqual(['a', 'c']);
    expect(rows.check!.change('c', true)).toEqual({ action: 'correct', activityId: 'act', studyItem: 'Grade 2', itemStartDate: '2025-09-01', individualId: 'c', completed: true });
    expect(itemRows(going, 0, 'FACILITATOR')!.check).toBeNull();
  });
  test('no such item, or a circle: null', () => {
    expect(itemRows(cc(), 5, 'PARTICIPANT')).toBeNull();
    expect(itemRows(open({ activityType: 'cc' }), 0, 'PARTICIPANT')).toBeNull();
    expect(itemRows(finished(), 0, 'PARTICIPANT')).toBeNull();
    expect(itemRows(open({ completedStudyItems: [finishedBook] }), 0, 'PARTICIPANT')).toBeNull();
  });
});

describe('RowChange is a change the app may send (#77)', () => {
  test('each, with where it is sent from, parses', async () => {
    const { parseActivityChange } = await import('./changeBody');
    const rows = rosterRows(finished(), 'PARTICIPANT')!;
    for (const c of [rows.check!.change('b', true), rows.bin!.change('a'), rosterRows(finished(), 'FACILITATOR')!.check!.change('t', false), rosterRows(open(), 'PARTICIPANT')!.check!.change('a', false),
      rosterRows(open({ changeKinds: [...ALL, 'DELETE_PERSON'] }), 'PARTICIPANT')!.bin!.change('a'),
      itemRows(finished({ activityType: 'cc' }), 0, 'FACILITATOR')!.bin!.change('t')]) {
      expect(parseActivityChange({ nucleus: 'Nucleus A', ...c })).toEqual({ ok: true, value: { nucleus: 'Nucleus A', ...c } });
    }
  });
});

const change = (kind: string, status: string, individualId: string, role: 'PARTICIPANT' | 'FACILITATOR' = 'PARTICIPANT') => ({
  id: `c-${kind}-${individualId}`, kind, status, requestedAt: '', endDate: null, item: null, next: null,
  people: [{ individualId, name: `${individualId.toUpperCase()} Example`, role, completed: null, continues: null }],
});

describe('rosterRows: a box waits while a change for that person waits (#81)', () => {
  test('open: a SENDING add, or a waiting remove, has no box; a PENDING add keeps it (unticking cancels)', () => {
    const sending = rosterRows(open({ pendingChanges: [change('ADD_PERSON', 'SENDING', 'a')] }), 'PARTICIPANT')!;
    expect(sending.check!.show!(p('a'))).toBe(false);
    expect(sending.check!.can(p('a'))).toBe(false);
    const removing = rosterRows(open({ pendingChanges: [change('REMOVE_PERSON', 'PENDING', 'b')] }), 'PARTICIPANT')!;
    expect(removing.check!.can(p('b', { current: false }))).toBe(false);
    const pending = rosterRows(open({ pendingChanges: [change('ADD_PERSON', 'PENDING', 'a')] }), 'PARTICIPANT')!;
    expect(pending.check!.can(p('a'))).toBe(true);
    expect(pending.check!.can(p('b', { current: false }))).toBe(true);
  });
  test('a refused or done change, or someone else\'s, does not hold the box', () => {
    const rows = rosterRows(open({ pendingChanges: [change('REMOVE_PERSON', 'FAILED', 'a'), change('REMOVE_PERSON', 'PENDING', 'z')] }), 'PARTICIPANT')!;
    expect(rows.check!.can(p('a'))).toBe(true);
  });
  test('finished: a waiting ENDED_ADD has no Completed box yet (PENDING or SENDING), but keeps its bin while PENDING', () => {
    for (const status of ['PENDING', 'SENDING']) {
      const rows = rosterRows(finished({ pendingChanges: [change('ENDED_ADD', status, 'n')] }), 'PARTICIPANT')!;
      expect(rows.check!.show!(p('n'))).toBe(false);
      expect(rows.check!.can(p('n'))).toBe(false);
    }
    expect(rosterRows(finished({ pendingChanges: [change('ENDED_ADD', 'PENDING', 'n')] }), 'PARTICIPANT')!.bin!.can(p('n'))).toBe(true);
  });
  test('finished: a waiting correction or Current mark holds that box, still shown', () => {
    const rows = rosterRows(finished({ pendingChanges: [change('CORRECT', 'PENDING', 'a'), change('ENDED_CURRENT', 'SENDING', 't', 'FACILITATOR')] }), 'PARTICIPANT')!;
    expect(rows.check!.can(p('a'))).toBe(false);
    expect(rows.check!.show!(p('a'))).toBe(true);
    const tutors = rosterRows(finished({ pendingChanges: [change('ENDED_CURRENT', 'SENDING', 't', 'FACILITATOR')] }), 'FACILITATOR')!;
    expect(tutors.check!.can(p('t', { canMarkCurrent: true }))).toBe(false);
  });
});

describe('rosterRows: unticking a PENDING add needs only ADD_PERSON (#81)', () => {
  test('a caller with ADD_PERSON but not REMOVE_PERSON may untick (cancel) their waiting add, and no one else', () => {
    const rows = rosterRows(open({ changeKinds: ['ADD_PERSON'], pendingChanges: [change('ADD_PERSON', 'PENDING', 'n')] }), 'PARTICIPANT')!;
    expect(rows.check!.can(p('n'))).toBe(true);
    expect(rows.check!.change('n', false)).toEqual({ action: 'cancel', changeId: 'c-ADD_PERSON-n' });
    expect(rows.check!.can(p('a'))).toBe(false);
  });
});

describe('rosterRows: a finished circle shows Completed read only where it can\'t be changed (#81)', () => {
  test('without CORRECT: each participant still has the box, shown, not changeable, with their mark', () => {
    const rows = rosterRows(finished({ changeKinds: ['ENDED_REMOVE'] }), 'PARTICIPANT')!;
    expect(rows.check!.label).toBe('Completed');
    expect(rows.roster.people.map(x => rows.check!.checked(x))).toEqual([true, false]);
    expect(rows.check!.show!(p('a'))).toBe(true);
    expect(rows.check!.can(p('a'))).toBe(false);
  });
  test('without ENDED_CURRENT, or without canMarkCurrent: the tutor\'s box, read only', () => {
    const none = rosterRows(finished({ changeKinds: [] }), 'FACILITATOR')!;
    expect(none.check!.show!(p('t'))).toBe(true);
    expect(none.check!.can(p('t', { canMarkCurrent: true }))).toBe(false);
    const held = rosterRows(finished(), 'FACILITATOR')!;
    expect(held.check!.show!(p('t', { canMarkCurrent: false }))).toBe(true);
    expect(held.check!.can(p('t', { canMarkCurrent: false }))).toBe(false);
  });
  test('someone SRP lists by name only: shown too, read only', () => {
    const rows = rosterRows(finished(), 'PARTICIPANT')!;
    expect(rows.check!.show!(p('a', { individualId: null }))).toBe(true);
    expect(rows.check!.can(p('a', { individualId: null }))).toBe(false);
  });
});
