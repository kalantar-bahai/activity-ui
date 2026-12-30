// An activity's changes still waiting for SRP, drawn onto it (#58, moved from nucleus-assistant's
// lib/activityOptimistic.ts so both apps draw them alike; owner: "same thing, same code"). A change is shown straight
// away (owner 2026-12-03: no "Sending to SRP" banner or other mark). Each change cluster-notebook holds as waiting is
// drawn from its own record, so it shows after a reload too; once SRP has it, the re-read stands, and a refused or
// failed change no longer applies. Structural types, so each app passes its own cluster-notebook Activity.
import type { ActivityChangeBody } from './changeBody';
import type { ActivityRole, Roster, RosterPerson } from './types';

// A grade, text or book on an activity as cluster-notebook gives it, with its rosters.
export type DrawnStudyItem = {
  name: string | null; shortName: string | null; title: string | null; startDate: string | null; endDate: string | null;
  completed: boolean; completedCount: number; facilitators: Roster; participants: Roster;
};
// Confirmed with cluster-notebook 2026-12-03 (their #238/#239): what a change asks for. Someone the caller can't see has
// null id and name. In COMPLETE, people are those added before, those with a mark and those continuing (a continuing
// teacher has role null: match by id). CORRECT's completed null means taken off the item.
// #68 (cn #767, e003434): current is ENDED_CURRENT's new mark; leaves is true when they come off (ENDED_REMOVE, an
// ITEM_FACILITATOR remove); coFacilitator for a facilitator added.
export type WaitingChangePerson = {
  individualId: string | null; name: string | null; role: ActivityRole | null;
  completed: boolean | null; continues: boolean | null;
  current?: boolean | null; coFacilitator?: boolean | null; leaves?: boolean | null;
};
// A completed item a finished-activity change puts someone on or takes them off (#68), and their mark on it.
export type WaitingChangeItem = { name: string | null; startDate: string | null; completed: boolean | null };
// One of cluster-notebook's ActivityChange records (kind ADD_PERSON, REMOVE_PERSON, COMPLETE, SUSPEND, CORRECT are drawn;
// status PENDING or SENDING are waiting).
export type WaitingChange = {
  id: string; kind: string; status: string; requestedAt: string; people: readonly WaitingChangePerson[];
  endDate: string | null; item: { name: string | null; startDate: string | null } | null;
  next: { name: string | null; startDate: string | null } | null;
  // #68: ACTIVITY_DATES' new dates (null: unchanged) and ITEM_DATES' new item dates (endDate above), and the items.
  startDate?: string | null; items?: readonly WaitingChangeItem[] | null;
};
// What the drawing reads and changes of an activity.
export type DrawnActivity = {
  completed: boolean; startDate?: string | null; endDate: string | null; facilitators: Roster; participants: Roster;
  currentStudyItem: DrawnStudyItem | null; completedStudyItems: DrawnStudyItem[]; pendingChanges: readonly WaitingChange[];
};

// A change as the page sent it, without where it was sent (Omit taken over each kind of change in turn).
type Sent = Extract<ActivityChangeBody, { action: 'add' | 'remove' | 'deletePerson' | 'complete' | 'suspend' | 'correct'
  | 'endedAdd' | 'endedRemove' | 'endedCurrent' | 'dates' | 'itemDates' | 'itemFacilitatorAdd' | 'itemFacilitatorRemove' }>;
type Change = Sent extends infer C ? (C extends Sent ? Omit<C, 'nucleus' | 'activityId'> : never) : never;
// A correction drawn from the server may also take someone off the item (completed null).
export type DrawnChange = Exclude<Change, { action: 'correct' }> | (Omit<Extract<Change, { action: 'correct' }>, 'completed'> & { completed: boolean | null });

const person = (id: string, name: string, extra: Partial<RosterPerson> = {}): RosterPerson => {
  const [firstName, ...rest] = name.trim().split(/\s+/);
  return { individualId: id, firstName: firstName || null, familyName: rest.join(' ') || null, coFacilitator: null, completed: null, current: true, ...extra };
};
const withPerson = (r: Roster, p: RosterPerson): Roster =>
  r.people.some(x => x.individualId === p.individualId) ? r : { ...r, people: [...r.people, p], total: r.total + 1 };
const without = (r: Roster, keep: (p: RosterPerson) => boolean): Roster => {
  const people = r.people.filter(keep);
  return { ...r, people, total: r.total - (r.people.length - people.length) };
};
const rosterKey = (role: ActivityRole) => (role === 'FACILITATOR' ? 'facilitators' : 'participants');

// The current item, completed: its marks (people SRP holds only by name and people the user can't see keep SRP's
// default, completed), and how many completed.
function completedItem(item: DrawnStudyItem, endDate: string, marks: Map<string, boolean>): DrawnStudyItem {
  const people = item.participants.people.map(p => ({ ...p, completed: p.individualId === null ? true : (marks.get(p.individualId) ?? true) }));
  const completedCount = people.filter(p => p.completed).length + item.participants.others;
  return { ...item, endDate, completed: true, completedCount, participants: { ...item.participants, people } };
}

// The completed item named, by its start date when given (itemStart null: the name alone, cn: when it appears once).
const itemAt = (items: DrawnStudyItem[], name: string, start: string | null) =>
  items.findIndex(i => i.name === name && (start === null || i.startDate === start));
const counted = (r: Roster) => r.people.filter(p => p.completed).length + r.others;
// Each completed item changed by `f`; the rest as they were.
const eachItem = (items: DrawnStudyItem[], pick: (at: number) => boolean, f: (i: DrawnStudyItem, at: number) => DrawnStudyItem) =>
  items.map((i, at) => (pick(at) ? f(i, at) : i));

// #77, confirmed with cluster-notebook 2026-12-30: the current item's lists keep whoever stopped coming, with current
// false (the activity's own lists hold current people only). An add ticks them back, or puts a newcomer on; a remove
// unticks them.
function onItem(item: DrawnStudyItem | null, key: 'facilitators' | 'participants', id: string, current: boolean, name: string, extra: Partial<RosterPerson>): DrawnStudyItem | null {
  if (!item) return item;
  const r = item[key];
  const on = r.people.some(p => p.individualId === id);
  if (!on && !current) return item;
  const next = on ? { ...r, people: r.people.map(p => (p.individualId === id ? { ...p, current } : p)) } : withPerson(r, person(id, name, extra));
  return { ...item, [key]: next };
}

// extra: what the drawn entry carries besides its name (a waiting add's canRemove, #635).
export function applyChange<A extends DrawnActivity>(a: A, c: DrawnChange, name = '', extra: Partial<RosterPerson> = {}): A {
  return { ...a, ...drawn(a, c, name, extra) };
}

// The fields a change alters.
function drawn(a: DrawnActivity, c: DrawnChange, name: string, extra: Partial<RosterPerson>): Partial<DrawnActivity> {
  switch (c.action) {
    case 'add': {
      const key = rosterKey(c.role);
      return { ...a, [key]: withPerson(a[key], person(c.individualId, name, extra)), currentStudyItem: onItem(a.currentStudyItem, key, c.individualId, true, name, extra) };
    }
    case 'remove': {
      const key = rosterKey(c.role);
      return { ...a, [key]: without(a[key], p => p.individualId !== c.individualId), currentStudyItem: onItem(a.currentStudyItem, key, c.individualId, false, name, extra) };
    }
    case 'deletePerson': {
      // Off the activity, its current item and every completed item altogether, not unticked (Q69; cluster-notebook #801).
      const key = rosterKey(c.role);
      const off = (r: Roster) => without(r, p => p.individualId !== c.individualId);
      return { ...a, [key]: off(a[key]), currentStudyItem: a.currentStudyItem && { ...a.currentStudyItem, [key]: off(a.currentStudyItem[key]) },
        completedStudyItems: a.completedStudyItems.map(i => ({ ...i, [key]: off(i[key]) })) };
    }
    case 'suspend': {
      const done = a.currentStudyItem ? [completedItem(a.currentStudyItem, c.endDate, new Map(a.currentStudyItem.participants.people.flatMap(p => (p.individualId ? [[p.individualId, false]] : []))))] : [];
      // Suspending marks no one it can name as completed.
      if (done[0]) done[0] = { ...done[0], completedCount: 0, participants: { ...done[0].participants, people: done[0].participants.people.map(p => ({ ...p, completed: false })) } };
      return { ...a, completed: true, endDate: c.endDate, currentStudyItem: null, completedStudyItems: [...done, ...a.completedStudyItems] };
    }
    case 'complete': {
      const marks = new Map(c.marks.map(m => [m.individualId, m.completed]));
      const done = a.currentStudyItem ? [completedItem(a.currentStudyItem, c.endDate, marks)] : [];
      const history = [...done, ...a.completedStudyItems];
      if (!c.next) return { ...a, completed: true, endDate: c.endDate, currentStudyItem: null, completedStudyItems: history };
      // Who continues: those ticked, plus people SRP holds only by name and people the user can't see (they always do).
      const continuing = new Set(c.next.continuing);
      const keep = (p: RosterPerson) => p.individualId === null || continuing.has(p.individualId);
      const participants = without(a.participants, keep);
      const facilitators = without(a.facilitators, keep);
      const next: DrawnStudyItem = {
        name: c.next.studyItem, shortName: null, title: null, startDate: c.next.startDate, endDate: null, completed: false, completedCount: 0,
        facilitators, participants,
      };
      return { ...a, participants, facilitators, currentStudyItem: next, completedStudyItems: history };
    }
    case 'correct': {
      const at = a.completedStudyItems.findIndex(i => i.name === c.studyItem && i.startDate === c.itemStartDate);
      if (at < 0) return a;
      const item = a.completedStudyItems[at];
      const on = item.participants.people.some(p => p.individualId === c.individualId);
      const completed = c.completed;
      const participants = completed === null
        ? without(item.participants, p => p.individualId !== c.individualId)
        : on
          ? { ...item.participants, people: item.participants.people.map(p => (p.individualId === c.individualId ? { ...p, completed } : p)) }
          : withPerson(item.participants, person(c.individualId, name, { completed }));
      const items = [...a.completedStudyItems];
      items[at] = { ...item, participants };
      return { ...a, completedStudyItems: items };
    }
    case 'endedAdd': {
      const key = rosterKey(c.role);
      const facilitator = c.role === 'FACILITATOR';
      const entry = (completed: boolean | null) => person(c.individualId, name, facilitator ? { coFacilitator: c.coFacilitator } : { completed });
      // No items given: every completed item (cn: a class or group's every completed item; a finished circle's book).
      const marks = new Map<number, boolean>();
      if (c.items) for (const i of c.items) { const at = itemAt(a.completedStudyItems, i.studyItem, i.itemStart); if (at >= 0) marks.set(at, i.completed); }
      const completedStudyItems = eachItem(a.completedStudyItems, at => (c.items ? marks.has(at) : true), (i, at) => {
        if (facilitator) return { ...i, facilitators: withPerson(i.facilitators, entry(null)) };
        const participants = withPerson(i.participants, entry(marks.get(at) ?? c.completed ?? true));
        return { ...i, participants, completedCount: counted(participants) };
      });
      // The roster's mark (#75): as sent, or from the items (completed only if every one is), else completed.
      const rosterMark = c.completed ?? (c.items?.length ? c.items.every(i => i.completed) : true);
      return { ...a, [key]: withPerson(a[key], entry(facilitator ? null : rosterMark)), completedStudyItems };
    }
    case 'endedRemove': {
      const key = rosterKey(c.role);
      const keep = (p: RosterPerson) => p.individualId !== c.individualId;
      const completedStudyItems = a.completedStudyItems.map(i => {
        if (c.role === 'FACILITATOR') return { ...i, facilitators: without(i.facilitators, keep) };
        const participants = without(i.participants, keep);
        return { ...i, participants, completedCount: counted(participants) };
      });
      return { ...a, [key]: without(a[key], keep), completedStudyItems };
    }
    case 'endedCurrent': {
      const key = rosterKey(c.role);
      return { ...a, [key]: { ...a[key], people: a[key].people.map(p => (p.individualId === c.individualId ? { ...p, current: c.current } : p)) } };
    }
    case 'dates':
      return { ...a, startDate: c.startDate ?? a.startDate ?? null, endDate: c.endDate ?? a.endDate };
    case 'itemDates': {
      const at = itemAt(a.completedStudyItems, c.studyItem, c.itemStart);
      return { ...a, completedStudyItems: eachItem(a.completedStudyItems, i => i === at, i => ({ ...i, startDate: c.startDate, endDate: c.endDate })) };
    }
    case 'itemFacilitatorAdd':
    case 'itemFacilitatorRemove': {
      const at = itemAt(a.completedStudyItems, c.studyItem, c.itemStart);
      const facilitators = (r: Roster) => (c.action === 'itemFacilitatorAdd'
        ? withPerson(r, person(c.individualId, name, { coFacilitator: c.coFacilitator }))
        : without(r, p => p.individualId !== c.individualId));
      return { ...a, completedStudyItems: eachItem(a.completedStudyItems, i => i === at, i => ({ ...i, facilitators: facilitators(i.facilitators) })) };
    }
  }
}

// A waiting change from cluster-notebook, as the change it asks for, with the name of who it adds; null for kinds not
// drawn on an activity (CREATE, LINK) or a record missing what it needs.
function asDrawn(c: WaitingChange): { change: DrawnChange; name: string } | null {
  const first = c.people[0];
  switch (c.kind) {
    case 'ADD_PERSON':
    case 'REMOVE_PERSON':
      if (!first?.individualId || !first.role) return null;
      return { change: { action: c.kind === 'ADD_PERSON' ? 'add' : 'remove', individualId: first.individualId, role: first.role }, name: first.name ?? '' };
    case 'DELETE_PERSON':
      if (!first?.individualId || !first.role) return null;
      return { change: { action: 'deletePerson', individualId: first.individualId, role: first.role }, name: '' };
    case 'COMPLETE': {
      if (!c.endDate) return null;
      const marks = c.people.flatMap(p => (p.individualId && p.completed !== null ? [{ individualId: p.individualId, completed: p.completed }] : []));
      const next = c.next?.name && c.next.startDate
        ? { studyItem: c.next.name, startDate: c.next.startDate, continuing: c.people.flatMap(p => (p.individualId && p.continues ? [p.individualId] : [])) }
        : null;
      return { change: { action: 'complete', endDate: c.endDate, marks, addedBefore: [], next }, name: '' };
    }
    case 'SUSPEND':
      return c.endDate ? { change: { action: 'suspend', endDate: c.endDate }, name: '' } : null;
    case 'CORRECT':
      if (!c.item?.name || !c.item.startDate || !first?.individualId) return null;
      return { change: { action: 'correct', studyItem: c.item.name, itemStartDate: c.item.startDate, individualId: first.individualId, completed: first.completed }, name: first.name ?? '' };
    case 'ENDED_ADD':
    case 'ENDED_REMOVE':
    case 'ENDED_CURRENT': {
      if (!first?.individualId || !first.role) return null;
      const who = { individualId: first.individualId, role: first.role };
      if (c.kind === 'ENDED_REMOVE') return { change: { action: 'endedRemove', ...who }, name: '' };
      if (c.kind === 'ENDED_CURRENT') return typeof first.current === 'boolean' ? { change: { action: 'endedCurrent', ...who, current: first.current }, name: '' } : null;
      const items = (c.items ?? []).flatMap(i => (i.name ? [{ studyItem: i.name, itemStart: i.startDate, completed: i.completed ?? true }] : []));
      return {
        change: { action: 'endedAdd', ...who, coFacilitator: first.coFacilitator ?? false, items: items.length ? items : null, completed: null },
        name: first.name ?? '',
      };
    }
    case 'ACTIVITY_DATES':
      return { change: { action: 'dates', startDate: c.startDate ?? null, endDate: c.endDate }, name: '' };
    case 'ITEM_DATES':
      if (!c.item?.name || !c.startDate || !c.endDate) return null;
      return { change: { action: 'itemDates', studyItem: c.item.name, itemStart: c.item.startDate, startDate: c.startDate, endDate: c.endDate }, name: '' };
    case 'ITEM_FACILITATOR': {
      if (!c.item?.name || !first?.individualId) return null;
      const item = { studyItem: c.item.name, itemStart: c.item.startDate, individualId: first.individualId };
      return first.leaves
        ? { change: { action: 'itemFacilitatorRemove', ...item }, name: '' }
        : { change: { action: 'itemFacilitatorAdd', ...item, coFacilitator: first.coFacilitator ?? false }, name: first.name ?? '' };
    }
    default:
      return null;
  }
}

// The activity as shown: what the server says, with each change still waiting for SRP drawn on it, oldest first.
export function shownActivity<A extends DrawnActivity>(a: A): A {
  return a.pendingChanges
    .filter(c => c.status === 'PENDING' || c.status === 'SENDING')
    .sort((x, y) => x.requestedAt.localeCompare(y.requestedAt))
    .reduce((shown, c) => {
      const d = asDrawn(c);
      // A waiting add can be taken back (cancelled) only while PENDING; once SENDING, its "−" waits for the re-read (#635).
      // A finished activity's "−" goes by endedRemovable, not canRemove (#75).
      return d ? applyChange(shown, d.change, d.name, c.kind === 'ADD_PERSON' ? { canRemove: c.status === 'PENDING' } : {}) : shown;
    }, a);
}

// The kinds of waiting add a "−" cancels: an open activity's, and a finished one's (#75; confirmed with cluster-notebook
// 2026-12-30: cancelActivityChange takes a PENDING ENDED_ADD, ALREADY_SENDING once claimed).
const ADDS = new Set(['ADD_PERSON', 'ENDED_ADD']);

// The waiting add of this person in this role that can still be cancelled (PENDING, not yet sent), or null (#635).
// Confirmed with cluster-notebook 2026-12-29: cancelActivityChange needs only the right to make the change, not canRemove;
// once sending it is refused (ALREADY_SENDING), and a remove is refused (NOT_ON_ITEM) until the add is done.
export function cancellableAdd(a: Pick<DrawnActivity, 'pendingChanges'>, individualId: string, role: ActivityRole): string | null {
  const c = a.pendingChanges.find(x => ADDS.has(x.kind) && x.status === 'PENDING'
    && x.people[0]?.individualId === individualId && x.people[0]?.role === role);
  return c?.id ?? null;
}

// What a roster's "−" asks for (#58): a person whose add still waits is taken off by cancelling that add; anyone else
// by a remove. The app adds where it is sent from (ownerBody) and sends it.
export function rosterRemoveChange(a: Pick<DrawnActivity, 'pendingChanges'> & { id: string }, individualId: string, role: ActivityRole):
  { action: 'cancel'; changeId: string } | { action: 'remove'; activityId: string; individualId: string; role: ActivityRole } {
  const changeId = cancellableAdd(a, individualId, role);
  return changeId ? { action: 'cancel', changeId } : { action: 'remove', activityId: a.id, individualId, role };
}

// What a finished activity's "−" asks for (#75): a person whose add still waits is taken off by cancelling it (until then
// cluster-notebook refuses a remove of them, NOT_ON_ACTIVITY); anyone else by removeFromEndedActivity.
export function endedRemoveChange(a: Pick<DrawnActivity, 'pendingChanges'> & { id: string }, individualId: string, role: ActivityRole):
  { action: 'cancel'; changeId: string } | { action: 'endedRemove'; activityId: string; individualId: string; role: ActivityRole } {
  const changeId = cancellableAdd(a, individualId, role);
  return changeId ? { action: 'cancel', changeId } : { action: 'endedRemove', activityId: a.id, individualId, role };
}

// cluster-notebook's refusal of a cancel that came too late, and what the user is told. The app re-reads after it, so
// the add shows as on its way and its "−" goes until SRP has them.
export const ALREADY_SENDING = 'ALREADY_SENDING';
export const ALREADY_SENDING_TEXT = "Already sent to SRP, so it can't be taken back now. The − comes back shortly.";
