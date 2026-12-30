// One roster for every activity (#77, owner 2026-12-30): which list each section shows, and what its checkbox and bin
// send. Only kinds cluster-notebook's changeKinds holds are offered; a control without its kind is hidden. Mapping
// confirmed with cluster-notebook 2026-12-30 (on #77):
// - Open, any type: untick = REMOVE_PERSON, tick back = ADD_PERSON. The rows are the current item's lists, which keep
//   whoever stopped coming with current false (the activity's own lists hold current people only).
// - Finished circle: a participant's Completed is their mark on the book (CORRECT); a tutor's is their Current
//   (ENDED_CURRENT, where canMarkCurrent); the bin is ENDED_REMOVE, and cancels a waiting ENDED_ADD.
// A box waits while a change for that person waits (changeWaits, #81); a finished circle's Completed shows read only
// where it can't be changed.
// Owner, tutor Q69 (all A), 2026-12-30: the open bin on every type deletes someone added by mistake from the activity
// and every item they're on (DELETE_PERSON, where changeKinds has it and RosterPerson.canDelete). A finished class or
// group has no rows of its own (null here): each completed item has its rows (itemRows), with no Current; an open
// one's earlier items have the same (#86). The item bin
// and a facilitator's credit box (ITEM_CREDIT) wait for cluster-notebook's kinds.
import { allowedActions } from './ending';
import { endedRemovable } from './finishedEdits';
import { personName } from './roster';
import type { ActivityRole, ActivityTypeCode, Roster, RosterPerson } from './types';
import { cancellableAdd, endedRemoveChange, rosterRemoveChange, type DrawnActivity } from './waitingChanges';
import { binConfirmText, itemBinConfirmText } from './words';

export type RowsActivity = DrawnActivity & { id: string; activityType: ActivityTypeCode; changeKinds: readonly string[] };

// A change as the page sends it, without where it is sent from (the app adds ownerBody).
export type RowChange =
  | { action: 'add' | 'remove' | 'deletePerson'; activityId: string; individualId: string; role: ActivityRole }
  | { action: 'cancel'; changeId: string }
  | { action: 'correct'; activityId: string; studyItem: string; itemStartDate: string; individualId: string; completed: boolean }
  | { action: 'endedCurrent'; activityId: string; individualId: string; role: ActivityRole; current: boolean }
  | { action: 'endedRemove'; activityId: string; individualId: string; role: ActivityRole }
  | { action: 'removeFromItem'; activityId: string; studyItem: string; itemStart: string | null; individualId: string; role: ActivityRole };

export type RowsCheck = {
  label: 'Current' | 'Completed';
  checked: (p: RosterPerson) => boolean;
  can: (p: RosterPerson) => boolean;
  // Drawn, disabled, where it can't be changed (#81); RosterPeople's show.
  show?: (p: RosterPerson) => boolean;
  change: (individualId: string, on: boolean) => RowChange;
};
export type RowsBin = {
  can: (p: RosterPerson) => boolean;
  confirm: (p: RosterPerson) => string | undefined;
  change: (individualId: string) => RowChange;
};
export type RosterRows = { roster: Roster; check: RowsCheck | null; bin: RowsBin | null };

// #81 (moved from nucleus-assistant's boxWaits, #651): a box waits while a change for that person waits for SRP, since
// cluster-notebook would refuse a second one (a remove before an add is sent, NOT_ON_ITEM; a correction before SRP has a
// just-added person). Only an open add still PENDING keeps its box: unticking cancels it.
export function changeWaits(a: Pick<DrawnActivity, 'pendingChanges'>, individualId: string): boolean {
  return a.pendingChanges.some(c => (c.status === 'PENDING' || c.status === 'SENDING')
    && c.people.some(x => x.individualId === individualId)
    && !(c.kind === 'ADD_PERSON' && c.status === 'PENDING'));
}
const waits = (a: RowsActivity, p: RosterPerson) => Boolean(p.individualId) && changeWaits(a, p.individualId!);
// A finished circle's just-added person: no Completed box until SRP has them (the #78 review).
const adding = (a: RowsActivity, p: RosterPerson) => Boolean(p.individualId) && a.pendingChanges.some(c => c.kind === 'ENDED_ADD'
  && (c.status === 'PENDING' || c.status === 'SENDING') && c.people.some(x => x.individualId === p.individualId));

const key = (role: ActivityRole) => (role === 'FACILITATOR' ? 'facilitators' : 'participants');

export function rosterRows(a: RowsActivity, role: ActivityRole): RosterRows | null {
  if (!a.completed) return openRows(a, role);
  return a.activityType === 'sc' ? finishedRows(a, role) : null;
}

function openRows(a: RowsActivity, role: ActivityRole): RosterRows {
  const roster = a.currentStudyItem ? a.currentStudyItem[key(role)] : a[key(role)];
  const allowed = allowedActions({ ...a, currentStudyItem: a.currentStudyItem });
  const current = (p: RosterPerson) => p.current !== false;
  // A PENDING add is unticked by cancelling it, which needs only the right to add (#81; the old "−" allowed it).
  const may = (p: RosterPerson) => Boolean(p.individualId) && !waits(a, p)
    && (current(p) ? allowed.remove || (allowed.add && cancellableAdd(a, p.individualId!, role) !== null) : allowed.add);
  const check: RowsCheck | null = allowed.add || allowed.remove ? {
    label: 'Current',
    checked: current,
    can: may,
    show: may,
    change: (individualId, on) => (on ? { action: 'add', activityId: a.id, individualId, role } : rosterRemoveChange(a, individualId, role)),
  } : null;
  // The bin (Q69): delete someone added by mistake; a waiting add is cancelled at once instead, as unticking does. All of
  // it hidden until changeKinds holds DELETE_PERSON (cluster-notebook turns it on after SRP-258).
  const kind = a.changeKinds.includes('DELETE_PERSON');
  const waitingAdd = (p: RosterPerson) => Boolean(p.individualId) && allowed.add && cancellableAdd(a, p.individualId!, role) !== null;
  const bin: RowsBin | null = kind ? {
    can: p => Boolean(p.individualId) && (waitingAdd(p) || (kind && p.canDelete === true && !waits(a, p))),
    confirm: p => (waitingAdd(p) ? undefined : binConfirmText(personName(p) || 'them', a.activityType)),
    change: individualId => {
      const changeId = cancellableAdd(a, individualId, role);
      return changeId ? { action: 'cancel', changeId } : { action: 'deletePerson', activityId: a.id, individualId, role };
    },
  } : null;
  return { roster, check, bin };
}

function finishedRows(a: RowsActivity, role: ActivityRole): RosterRows {
  const may = (k: string) => a.changeKinds.includes(k);
  const book = a.completedStudyItems[0] ?? null;
  const facilitator = role === 'FACILITATOR';
  const roster = facilitator || !book ? a[key(role)] : book.participants;
  // #81: a finished circle always shows Completed; read only where its kind isn't offered or the person can't be
  // changed, and not at all for someone whose add still waits.
  const shown = (p: RosterPerson) => !adding(a, p);
  let check: RowsCheck;
  if (facilitator) {
    const kind = may('ENDED_CURRENT');
    check = {
      label: 'Completed',
      checked: p => p.current !== false,
      can: p => kind && Boolean(p.individualId) && p.canMarkCurrent === true && shown(p) && !waits(a, p),
      show: shown,
      change: (individualId, on) => ({ action: 'endedCurrent', activityId: a.id, individualId, role, current: on }),
    };
  } else {
    const name = book?.name ?? null, startDate = book?.startDate ?? null;
    const kind = may('CORRECT') && Boolean(name && startDate);
    check = {
      label: 'Completed',
      checked: p => p.completed === true,
      can: p => kind && Boolean(p.individualId) && shown(p) && !waits(a, p),
      show: shown,
      change: (individualId, on) => ({ action: 'correct', activityId: a.id, studyItem: name!, itemStartDate: startDate!, individualId, completed: on }),
    };
  }
  const waitingAdd = (p: RosterPerson) => Boolean(p.individualId) && cancellableAdd(a, p.individualId!, role) !== null;
  const bin: RowsBin | null = may('ENDED_REMOVE') || may('ENDED_ADD') ? {
    can: p => waitingAdd(p) || (may('ENDED_REMOVE') && endedRemovable(p)),
    confirm: p => (waitingAdd(p) ? undefined : binConfirmText(personName(p) || 'them', a.activityType)),
    change: individualId => endedRemoveChange(a, individualId, role),
  } : null;
  return { roster, check, bin };
}

// A class or group, open or finished (Q69 A; #86): the rows under completed item `index` (newest first, as
// completedStudyItems).
// Participants: Completed is their mark on that item (CORRECT), read only where it can't be changed. Facilitators: names
// only until ITEM_CREDIT (tutor Q70). The bin (cluster-notebook #801, removeFromStudyItem) takes someone off that item
// only, and off the activity too if it was their last; offered where that row's canDelete. Null for a circle or no such item.
export function itemRows(a: RowsActivity, index: number, role: ActivityRole): RosterRows | null {
  const item = a.completedStudyItems[index];
  if (a.activityType === 'sc' || !item) return null;
  const name = item.name, startDate = item.startDate;
  const bin: RowsBin | null = name ? {
    can: p => Boolean(p.individualId) && p.canDelete === true && !waits(a, p),
    confirm: p => itemBinConfirmText(personName(p) || 'them', name),
    change: individualId => ({ action: 'removeFromItem', activityId: a.id, studyItem: name, itemStart: startDate, individualId, role }),
  } : null;
  if (role === 'FACILITATOR') return { roster: item.facilitators, check: null, bin };
  const kind = a.changeKinds.includes('CORRECT') && Boolean(name && startDate);
  const check: RowsCheck = {
    label: 'Completed',
    checked: p => p.completed === true,
    can: p => kind && Boolean(p.individualId) && !waits(a, p),
    show: () => true,
    change: (individualId, on) => ({ action: 'correct', activityId: a.id, studyItem: name!, itemStartDate: startDate!, individualId, completed: on }),
  };
  return { roster: item.participants, check, bin };
}
