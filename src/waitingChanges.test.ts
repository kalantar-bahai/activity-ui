import { describe, expect, test } from 'vitest';
import type { Roster } from './types';
import { ALREADY_SENDING_TEXT, applyChange, cancellableAdd, endedRemoveChange, rosterRemoveChange, shownActivity, type DrawnActivity, type DrawnStudyItem, type WaitingChange } from './waitingChanges';

// An app's own Activity carries more than the drawing reads; it comes back whole.
type Activity = DrawnActivity & { id: string; activityType: 'cc' | 'jyg' | 'sc'; title: string; placeName: string };
type ActivityStudyItem = DrawnStudyItem;
type ActivityChange = WaitingChange;

const roster = (names: [string | null, string][], others = 0): Roster => ({
  people: names.map(([id, n]) => {
    const [firstName, ...rest] = n.split(' ');
    return { individualId: id, firstName, familyName: rest.join(' ') || null, coFacilitator: null, completed: null, current: true };
  }),
  others, outsideRegion: 0, total: names.length + others,
});
const item = (name: string, participants: Roster, over: Partial<ActivityStudyItem> = {}): ActivityStudyItem => ({
  name, shortName: null, title: null, startDate: '2026-09-08', endDate: null, completed: false, completedCount: 0,
  facilitators: roster([['t1', 'Ada Example']]), participants, ...over,
});
const kids = roster([['c', 'Cara Example'], ['f', 'Fern Example'], [null, 'Ivy Example']], 1);
const act: Activity = {
  id: 'a1', activityType: 'cc', title: 'Grade 2, Locality B', endDate: null, completed: false, placeName: 'Nucleus A',
  facilitators: roster([['t1', 'Ada Example']]), participants: kids,
  currentStudyItem: item('Grade 2', kids), completedStudyItems: [], pendingChanges: [],
};
const names = (r: Roster) => r.people.map(p => [p.firstName, p.familyName].filter(Boolean).join(' '));

describe('applyChange', () => {
  test('add and remove a person: the roster and its count', () => {
    const added = applyChange(act, { action: 'add', individualId: 'z', role: 'PARTICIPANT' }, 'Zed Newcomer');
    expect(names(added.participants)).toEqual(['Cara Example', 'Fern Example', 'Ivy Example', 'Zed Newcomer']);
    expect(added.participants.total).toBe(5);
    const removed = applyChange(act, { action: 'remove', individualId: 't1', role: 'FACILITATOR' });
    expect(removed.facilitators.people).toEqual([]);
    expect(removed.facilitators.total).toBe(0);
  });

  test('complete, then the next grade with who continues', () => {
    const done = applyChange(act, {
      action: 'complete', endDate: '2026-12-03', addedBefore: [],
      marks: [{ individualId: 'c', completed: true }, { individualId: 'f', completed: false }],
      next: { studyItem: 'Grade 2', startDate: '2026-12-04', continuing: ['c', 't1'] },
    });
    expect(done.completedStudyItems[0]).toEqual(expect.objectContaining({ name: 'Grade 2', endDate: '2026-12-03', completed: true, completedCount: 3 }));
    expect(done.completedStudyItems[0].participants.people.map(p => p.completed)).toEqual([true, false, true]);
    expect(done.currentStudyItem).toEqual(expect.objectContaining({ name: 'Grade 2', startDate: '2026-12-04' }));
    // Those ticked to continue, plus people SRP holds only by name and people the user can't see.
    expect(names(done.participants)).toEqual(['Cara Example', 'Ivy Example']);
    expect(done.participants.total).toBe(3);
    expect(names(done.facilitators)).toEqual(['Ada Example']);
    expect(done.completed).toBe(false);
  });

  test('complete with no next grade, or suspend: the activity ends', () => {
    const ended = applyChange(act, { action: 'complete', endDate: '2026-12-03', marks: [], addedBefore: [], next: null });
    expect(ended).toEqual(expect.objectContaining({ completed: true, endDate: '2026-12-03', currentStudyItem: null }));
    const suspended = applyChange(act, { action: 'suspend', endDate: '2026-12-03' });
    expect(suspended).toEqual(expect.objectContaining({ completed: true, endDate: '2026-12-03', currentStudyItem: null }));
    expect(suspended.completedStudyItems[0].completedCount).toBe(0);
  });

  test("correct a completed grade's mark, or add someone to it", () => {
    const withHistory = { ...act, completedStudyItems: [item('Grade 1', roster([['c', 'Cara Example']]), { startDate: '2025-09-07', completed: true })] };
    withHistory.completedStudyItems[0].participants.people[0].completed = true;
    const fixed = applyChange(withHistory, { action: 'correct', studyItem: 'Grade 1', itemStartDate: '2025-09-07', individualId: 'c', completed: false });
    expect(fixed.completedStudyItems[0].participants.people[0].completed).toBe(false);
    const added = applyChange(withHistory, { action: 'correct', studyItem: 'Grade 1', itemStartDate: '2025-09-07', individualId: 'z', completed: true }, 'Zed Newcomer');
    expect(names(added.completedStudyItems[0].participants)).toEqual(['Cara Example', 'Zed Newcomer']);
  });
});

const sent = (over: Partial<ActivityChange>): ActivityChange => ({
  id: 'c1', kind: 'ADD_PERSON', status: 'PENDING', requestedAt: '2026-12-03T10:00:00Z', people: [], endDate: null, item: null, next: null, ...over,
});
const p = (individualId: string | null, name: string | null, over: object = {}) =>
  ({ individualId, name, role: 'PARTICIPANT' as const, completed: null, continues: null, addedBefore: null, ...over });

describe("shownActivity: the server's waiting changes drawn on the activity (#274)", () => {
  test('add and remove, while PENDING or SENDING', () => {
    const added = shownActivity({ ...act, pendingChanges: [sent({ people: [p('z', 'Zed Newcomer')] })] });
    expect(names(added.participants)).toContain('Zed Newcomer');
    const removing = shownActivity({ ...act, pendingChanges: [sent({ kind: 'REMOVE_PERSON', status: 'SENDING', people: [p('t1', 'Ada Example', { role: 'FACILITATOR' })] })] });
    expect(removing.facilitators.people).toEqual([]);
  });

  test('a waiting DELETE_PERSON (Q69): off the activity and its current item, not just unticked', () => {
    const gone = shownActivity({ ...act, pendingChanges: [sent({ kind: 'DELETE_PERSON', people: [p('c', 'Cara Example')] })] });
    expect(names(gone.participants)).not.toContain('Cara Example');
    expect(names(gone.currentStudyItem!.participants)).not.toContain('Cara Example');
    expect(gone.participants.total).toBe(3);
  });
  test('each change the item bin can queue takes them off that item while it waits (cluster-notebook #801)', () => {
    const done = item('Grade 1', kids, { completed: true, endDate: '2026-06-01', startDate: '2025-09-01' });
    const ended = { ...act, completed: true, currentStudyItem: null, completedStudyItems: [done] };
    const on = { item: { name: 'Grade 1', startDate: '2025-09-01' } };
    const off = (c: Partial<ActivityChange>) => shownActivity({ ...ended, pendingChanges: [sent(c)] }).completedStudyItems[0];
    expect(names(off({ kind: 'CORRECT', ...on, people: [p('c', 'Cara Example', { completed: null })] }).participants)).not.toContain('Cara Example');
    expect(names(off({ kind: 'ITEM_FACILITATOR', ...on, people: [p('t1', 'Ada Example', { role: 'FACILITATOR', leaves: true })] }).facilitators)).toEqual([]);
    expect(names(off({ kind: 'ENDED_REMOVE', people: [p('c', 'Cara Example')] }).participants)).not.toContain('Cara Example');
  });
  test('a waiting DELETE_PERSON also takes them off every completed item (cluster-notebook #801)', () => {
    const done = item('Grade 1', kids, { completed: true, endDate: '2026-06-01', startDate: '2025-09-01' });
    const gone = shownActivity({ ...act, completedStudyItems: [done], pendingChanges: [sent({ kind: 'DELETE_PERSON', people: [p('c', 'Cara Example')] })] });
    expect(names(gone.completedStudyItems[0].participants)).not.toContain('Cara Example');
    expect(names(gone.completedStudyItems[0].participants)).toContain('Fern Example');
  });

  test("done, refused or failed: the server's data stands", () => {
    for (const status of ['DONE', 'REFUSED', 'FAILED'] as const) {
      expect(shownActivity({ ...act, pendingChanges: [sent({ status, people: [p('z', 'Zed Newcomer')] })] }).participants.total).toBe(4);
    }
  });

  test('a completion: marks, who continues (teachers too, by id), and the next grade', () => {
    const shown = shownActivity({ ...act, pendingChanges: [sent({
      kind: 'COMPLETE', endDate: '2026-12-03', next: { name: 'Grade 3', startDate: '2026-12-04' },
      people: [p('c', 'Cara Example', { completed: true, continues: true }), p('f', 'Fern Example', { completed: false }), p('t1', 'Ada Example', { role: null, continues: true })],
    })] });
    expect(shown.currentStudyItem).toEqual(expect.objectContaining({ name: 'Grade 3', startDate: '2026-12-04' }));
    expect(shown.completedStudyItems[0].participants.people.map(x => x.completed)).toEqual([true, false, true]);
    expect(names(shown.participants)).toEqual(['Cara Example', 'Ivy Example']);
    expect(names(shown.facilitators)).toEqual(['Ada Example']);
  });

  test('a completion that ends it, and a suspension', () => {
    expect(shownActivity({ ...act, pendingChanges: [sent({ kind: 'COMPLETE', endDate: '2026-12-03' })] }).completed).toBe(true);
    expect(shownActivity({ ...act, pendingChanges: [sent({ kind: 'SUSPEND', endDate: '2026-12-03' })] }).currentStudyItem).toBeNull();
  });

  test('a correction: a mark, someone added, or someone taken off', () => {
    const withHistory = { ...act, completedStudyItems: [item('Grade 1', roster([['c', 'Cara Example']]), { startDate: '2025-09-07', completed: true })] };
    const corr = (person: object) => shownActivity({ ...withHistory, pendingChanges: [sent({ kind: 'CORRECT', item: { name: 'Grade 1', startDate: '2025-09-07' }, people: [person as never] })] });
    expect(corr(p('c', 'Cara Example', { completed: false })).completedStudyItems[0].participants.people[0].completed).toBe(false);
    expect(names(corr(p('z', 'Zed Newcomer', { completed: true })).completedStudyItems[0].participants)).toEqual(['Cara Example', 'Zed Newcomer']);
    expect(corr(p('c', 'Cara Example', { completed: null })).completedStudyItems[0].participants.people).toEqual([]);
  });

  test('in the order they were asked for', () => {
    const shown = shownActivity({ ...act, pendingChanges: [
      sent({ id: 'c2', kind: 'REMOVE_PERSON', requestedAt: '2026-12-03T11:00:00Z', people: [p('z', 'Zed Newcomer')] }),
      sent({ id: 'c1', requestedAt: '2026-12-03T10:00:00Z', people: [p('z', 'Zed Newcomer')] }),
    ] });
    expect(names(shown.participants)).not.toContain('Zed Newcomer');
  });
});

describe('a waiting add can be taken back while it is PENDING (#635)', () => {
  test('drawn with canRemove while PENDING, without it once SENDING', () => {
    const pending = shownActivity({ ...act, pendingChanges: [sent({ people: [p('z', 'Zed Newcomer')] })] });
    expect(pending.participants.people.find(x => x.individualId === 'z')?.canRemove).toBe(true);
    const sending = shownActivity({ ...act, pendingChanges: [sent({ status: 'SENDING', people: [p('z', 'Zed Newcomer')] })] });
    expect(sending.participants.people.find(x => x.individualId === 'z')?.canRemove).toBe(false);
  });

  test("a teacher's waiting add too, on the teachers' roster", () => {
    const shown = shownActivity({ ...act, pendingChanges: [sent({ people: [p('y', 'Yan Newcomer', { role: 'FACILITATOR' })] })] });
    expect(shown.facilitators.people.find(x => x.individualId === 'y')?.canRemove).toBe(true);
  });

  test('cancellableAdd: the PENDING add of that person in that role, else null', () => {
    const a = { ...act, pendingChanges: [
      sent({ id: 'c1', people: [p('z', 'Zed Newcomer')] }),
      sent({ id: 'c2', status: 'SENDING', people: [p('y', 'Yan Newcomer')] }),
      sent({ id: 'c3', kind: 'REMOVE_PERSON', people: [p('c', 'Cara Example')] }),
    ] };
    expect(cancellableAdd(a, 'z', 'PARTICIPANT')).toBe('c1');
    expect(cancellableAdd(a, 'z', 'FACILITATOR')).toBeNull();
    expect(cancellableAdd(a, 'y', 'PARTICIPANT')).toBeNull();
    expect(cancellableAdd(a, 'c', 'PARTICIPANT')).toBeNull();
    expect(cancellableAdd(a, 't1', 'FACILITATOR')).toBeNull();
  });
});

describe('the roster "−" (#58)', () => {
  const a = { ...act, pendingChanges: [sent({ id: 'c1', people: [p('z', 'Zed Newcomer')] }), sent({ id: 'c2', status: 'SENDING', people: [p('y', 'Yan Newcomer')] })] };
  test('a waiting add is cancelled; a sending one, or anyone else, is removed', () => {
    expect(rosterRemoveChange(a, 'z', 'PARTICIPANT')).toEqual({ action: 'cancel', changeId: 'c1' });
    expect(rosterRemoveChange(a, 'y', 'PARTICIPANT')).toEqual({ action: 'remove', activityId: 'a1', individualId: 'y', role: 'PARTICIPANT' });
    expect(rosterRemoveChange(a, 'c', 'PARTICIPANT')).toEqual({ action: 'remove', activityId: 'a1', individualId: 'c', role: 'PARTICIPANT' });
  });
  test("the app's own fields come back with the drawing", () => {
    expect(shownActivity(a).placeName).toBe('Nucleus A');
  });
  test('a late cancel says it was already sent', () => {
    expect(ALREADY_SENDING_TEXT).toBe("Already sent to SRP, so it can't be taken back now. The − comes back shortly.");
  });
});

// #68 (cn #767, e003434): changes to a finished activity, its dates and its completed items, drawn while they wait.
describe('a finished activity’s waiting changes (#68)', () => {
  const g1 = item('Grade 1', roster([['c', 'Cara Example']]), { startDate: '2025-09-07', endDate: '2026-05-30', completed: true, completedCount: 1 });
  const g1b = item('Grade 1', roster([]), { startDate: '2024-09-01', endDate: '2025-05-30', completed: true, completedCount: 0, facilitators: roster([]) });
  const ended: Activity = { ...act, completed: true, startDate: '2024-09-01', endDate: '2026-05-30', currentStudyItem: null, completedStudyItems: [g1, g1b] };
  const show = (c: Partial<ActivityChange>) => shownActivity({ ...ended, pendingChanges: [sent(c)] });

  test('ENDED_ADD: the roster, and each item listed with its mark', () => {
    const a = show({ kind: 'ENDED_ADD', people: [p('z', 'Zed Newcomer', { leaves: false })], items: [{ name: 'Grade 1', startDate: '2025-09-07', completed: false }] });
    expect(names(a.participants)).toContain('Zed Newcomer');
    expect(a.completedStudyItems[0].participants.people.find(x => x.individualId === 'z')?.completed).toBe(false);
    expect(names(a.completedStudyItems[1].participants)).not.toContain('Zed Newcomer');
    const t = show({ kind: 'ENDED_ADD', people: [p('y', 'Yan Tutor', { role: 'FACILITATOR', coFacilitator: true, leaves: false })], items: [{ name: 'Grade 1', startDate: '2024-09-01', completed: null }] });
    expect(t.facilitators.people.find(x => x.individualId === 'y')?.coFacilitator).toBe(true);
    expect(names(t.completedStudyItems[1].facilitators)).toEqual(['Yan Tutor']);
  });

  test('ENDED_REMOVE: off the roster and every completed item', () => {
    const a = show({ kind: 'ENDED_REMOVE', people: [p('c', 'Cara Example', { leaves: true })], items: [{ name: 'Grade 1', startDate: '2025-09-07', completed: null }] });
    expect(names(a.participants)).not.toContain('Cara Example');
    expect(a.completedStudyItems[0].participants.people).toEqual([]);
    expect(a.completedStudyItems[0].completedCount).toBe(0);
  });

  test('ENDED_CURRENT: the new mark', () => {
    const a = show({ kind: 'ENDED_CURRENT', people: [p('t1', 'Ada Example', { role: 'FACILITATOR', current: false })] });
    expect(a.facilitators.people[0].current).toBe(false);
  });

  test('ACTIVITY_DATES: the new dates; null leaves one as it was', () => {
    expect(show({ kind: 'ACTIVITY_DATES', startDate: '2024-08-15', endDate: null })).toMatchObject({ startDate: '2024-08-15', endDate: '2026-05-30' });
    expect(show({ kind: 'ACTIVITY_DATES', startDate: null, endDate: '2026-06-10' })).toMatchObject({ startDate: '2024-09-01', endDate: '2026-06-10' });
  });

  test('ITEM_DATES: the item named by its dates as they stand', () => {
    const a = show({ kind: 'ITEM_DATES', item: { name: 'Grade 1', startDate: '2024-09-01' }, startDate: '2024-09-03', endDate: '2025-06-01' });
    expect(a.completedStudyItems[1]).toMatchObject({ startDate: '2024-09-03', endDate: '2025-06-01' });
    expect(a.completedStudyItems[0]).toMatchObject({ startDate: '2025-09-07', endDate: '2026-05-30' });
  });

  test('ITEM_FACILITATOR: added, or taken off when they leave', () => {
    const added = show({ kind: 'ITEM_FACILITATOR', item: { name: 'Grade 1', startDate: '2024-09-01' }, people: [p('y', 'Yan Tutor', { role: 'FACILITATOR', coFacilitator: false, leaves: false })] });
    expect(names(added.completedStudyItems[1].facilitators)).toEqual(['Yan Tutor']);
    const off = show({ kind: 'ITEM_FACILITATOR', item: { name: 'Grade 1', startDate: '2025-09-07' }, people: [p('t1', 'Ada Example', { role: 'FACILITATOR', coFacilitator: null, leaves: true })] });
    expect(off.completedStudyItems[0].facilitators.people).toEqual([]);
  });

  test('sent by the app: an add with no items goes on every completed item; an item named once needs no start', () => {
    const a = applyChange(ended, { action: 'endedAdd', individualId: 'z', role: 'PARTICIPANT', coFacilitator: false, items: null, completed: null }, 'Zed Newcomer');
    expect(a.completedStudyItems.every(i => i.participants.people.some(x => x.individualId === 'z' && x.completed === true))).toBe(true);
    const one = { ...ended, completedStudyItems: [g1] };
    expect(applyChange(one, { action: 'itemDates', studyItem: 'Grade 1', itemStart: null, startDate: '2025-09-01', endDate: '2026-05-31' }).completedStudyItems[0].startDate).toBe('2025-09-01');
  });

  test('a record missing what it needs is not drawn', () => {
    expect(show({ kind: 'ENDED_CURRENT', people: [p('t1', 'Ada Example', { current: null })] })).toEqual({ ...ended, pendingChanges: expect.any(Array) });
    expect(show({ kind: 'ITEM_DATES', item: { name: 'Grade 1', startDate: '2024-09-01' }, startDate: null, endDate: null }).completedStudyItems).toEqual(ended.completedStudyItems);
  });
});

// #75 (tutor-tracker #131): a person just added to a finished activity, while it waits.
describe('a waiting ENDED_ADD (#75)', () => {
  const book = item('Book 1', roster([]), { startDate: '2025-01-05', endDate: '2025-06-01', completed: true, completedCount: 0, facilitators: roster([]) });
  const circle: Activity = { ...act, activityType: 'sc', completed: true, currentStudyItem: null, completedStudyItems: [book] };
  const add = (over: Partial<ActivityChange> = {}) => sent({
    kind: 'ENDED_ADD', people: [p('z', 'Zed Newcomer', { leaves: false })], items: [{ name: 'Book 1', startDate: '2025-01-05', completed: false }], ...over,
  });
  test('the mark sent, on the roster and the book', () => {
    const a = shownActivity({ ...circle, pendingChanges: [add()] });
    expect(a.participants.people.find(x => x.individualId === 'z')?.completed).toBe(false);
    expect(a.completedStudyItems[0].participants.people.find(x => x.individualId === 'z')?.completed).toBe(false);
    const done = shownActivity({ ...circle, pendingChanges: [add({ items: [{ name: 'Book 1', startDate: '2025-01-05', completed: true }] })] });
    expect(done.participants.people.find(x => x.individualId === 'z')?.completed).toBe(true);
  });
  test('cancelled while PENDING, as ADD_PERSON; once SENDING, a remove', () => {
    const a = { ...circle, pendingChanges: [add()] };
    expect(cancellableAdd(a, 'z', 'PARTICIPANT')).toBe('c1');
    expect(endedRemoveChange(a, 'z', 'PARTICIPANT')).toEqual({ action: 'cancel', changeId: 'c1' });
    const sending = { ...circle, pendingChanges: [add({ status: 'SENDING' })] };
    expect(endedRemoveChange(sending, 'z', 'PARTICIPANT')).toEqual({ action: 'endedRemove', activityId: 'a1', individualId: 'z', role: 'PARTICIPANT' });
    expect(rosterRemoveChange(a, 'z', 'PARTICIPANT')).toEqual({ action: 'cancel', changeId: 'c1' });
  });
});

// #77, confirmed with cluster-notebook 2026-12-30: an open activity's rows come from the current item's lists, which keep
// whoever stopped coming with current false; a waiting remove draws them unticked there, a waiting add ticked.
describe('add and remove on the current item (#77)', () => {
  test('a remove keeps them on the current item, not current', () => {
    const removed = applyChange(act, { action: 'remove', individualId: 'c', role: 'PARTICIPANT' });
    expect(removed.currentStudyItem!.participants.people.find(p => p.individualId === 'c')).toEqual(expect.objectContaining({ current: false }));
    expect(removed.currentStudyItem!.participants.total).toBe(4);
    expect(names(removed.participants)).not.toContain('Cara Example');
  });
  test('an add ticks someone back, or puts a newcomer on the current item', () => {
    const away = { ...act, currentStudyItem: item('Grade 2', roster([['c', 'Cara Example']])) };
    away.currentStudyItem.participants.people[0].current = false;
    const back = applyChange(away, { action: 'add', individualId: 'c', role: 'PARTICIPANT' }, 'Cara Example');
    expect(back.currentStudyItem!.participants.people).toEqual([expect.objectContaining({ individualId: 'c', current: true })]);
    const added = applyChange(act, { action: 'add', individualId: 'z', role: 'FACILITATOR' }, 'Zed Newcomer');
    expect(names(added.currentStudyItem!.facilitators)).toEqual(['Ada Example', 'Zed Newcomer']);
  });
  test('no current item: only the roster changes', () => {
    const none = { ...act, currentStudyItem: null };
    expect(applyChange(none, { action: 'remove', individualId: 'c', role: 'PARTICIPANT' }).currentStudyItem).toBeNull();
  });
});
