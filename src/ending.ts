// Ending an activity's current item, or the activity (#21, moved from nucleus-assistant's lib/activityEdit.ts): what
// each step offers and checks, independent of how cluster-notebook takes the change. Owner-approved mockup,
// coordinator 2026-12-03: everyone who took part in the item is listed when completing it, those no longer coming
// unticked; the next item defaults to the one after.
import { personName } from './roster';
import type { ActivityTypeCode, Roster } from './types';

// A grade, text or book on an activity, with its rosters.
// endDate: when it was completed, for correcting its dates (#68).
export type EndingStudyItem = { name: string | null; startDate: string | null; endDate?: string | null; facilitators: Roster; participants: Roster };

// What the ending screens read of an activity. Structural, so each app passes its own cluster-notebook Activity.
// changeKinds: the kinds cluster-notebook says this caller may ask for; pendingChanges: those not yet confirmed.
export type EndingActivity = {
  id: string;
  activityType: ActivityTypeCode;
  completed: boolean;
  canAddPeopleNotInSrp: boolean;
  participants: { others: number };
  currentStudyItem: EndingStudyItem | null;
  completedStudyItems: EndingStudyItem[];
  changeKinds: readonly string[];
  pendingChanges: readonly { kind: string; status: string }[];
};

// Someone on an item's roster: `current` false once they stopped coming (they stay in its history). `id` is null for
// someone SRP lists whom we hold no record of (owner, Q62).
// look: what the app's PersonName needs to draw them (#25: the not-in-SRP dot, Archived, Possible match).
export type PersonLook = { inSrp: boolean; archived: boolean; possibleMatch: boolean };
export type ItemPerson = { id: string | null; name: string; current: boolean; look?: PersonLook };

const keyOf = (p: ItemPerson) => p.id ?? `srp:${p.name}`;

// A roster as the steps take it. Only current false means someone stopped coming; null (not said) counts as current.
export function itemPeople(r: Roster): ItemPerson[] {
  return r.people.map(p => ({
    id: p.individualId, name: personName(p) || 'Someone', current: p.current !== false,
    look: { inSrp: p.inSrp ?? true, archived: Boolean(p.archivedAt), possibleMatch: Boolean(p.possibleMatch) },
  }));
}

export function dayAfter(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// Step 3's start date. Coordinator 2026-12-03: the day after completion, unless that is in the future (cluster-notebook
// refuses a future start); then the completion date itself.
export function defaultNextStart(completedOn: string, today: string): string {
  const next = dayAfter(completedOn);
  return next <= today ? next : completedOn;
}

// Step 2 (and correcting a completed item): who completed it. Coordinator 2026-12-03, with cluster-notebook: never look
// as if we decided someone's completion. Only people with a record here can be ticked; someone SRP lists whom we hold
// no record of is shown read only, as SRP records them (completed unless changed in SRP).
export type CompletionChoice = { key: string; name: string; done: boolean; note: string; readOnly: boolean; look?: PersonLook };

export function completionChoices(people: ItemPerson[]): CompletionChoice[] {
  return people.map(p => p.id === null
    ? { key: keyOf(p), name: p.name, done: true, note: 'recorded as completed; change it in SRP', readOnly: true, look: p.look }
    : { key: keyOf(p), name: p.name, done: p.current, note: p.current ? '' : 'no longer coming', readOnly: false, look: p.look });
}

// People the user can't see: SRP records them as completed (anyone not marked keeps SRP's default).
export function hiddenCompletionLine(n: number): string | null {
  if (n <= 0) return null;
  return `and ${n} ${n === 1 ? 'other' : 'others'} you can't see (recorded as completed)`;
}

// Step 3: who carries on into the next item.
export function continuingChoices(people: ItemPerson[]): { key: string; name: string; on: boolean; look?: PersonLook }[] {
  return people.filter(p => p.current).map(p => ({ key: keyOf(p), name: p.name, on: true, look: p.look }));
}

// Step 3: "Next, studying". `items` in their order (grades, texts or books); any may be picked (JY texts go in any
// order, and a grade may be repeated or skipped). The default is the one after `currentId`, or the last again.
export function nextItemChoices(items: { id: string; name: string }[], currentId: string | null): { options: { id: string; label: string }[]; defaultId: string | null } {
  const options = items.map(i => ({ id: i.id, label: i.id === currentId ? `${i.name} (again)` : i.name }));
  const at = items.findIndex(i => i.id === currentId);
  const next = at < 0 ? items[0] : items[Math.min(at + 1, items.length - 1)];
  return { options, defaultId: next?.id ?? null };
}

export function validateCompletion({ completedOn, today, nextStart }: { completedOn: string; today: string; nextStart?: string }): string | null {
  if (!completedOn) return 'Enter the date it was completed.';
  if (completedOn > today) return "The date can't be in the future.";
  if (nextStart === undefined) return null;
  if (!nextStart) return 'Enter the starting date.';
  if (nextStart < completedOn) return 'The next one starts on or after the day this one was completed.';
  return null;
}

// Whether Cancel and Back ask "Discard your changes?" (#27; owner, #15): only once a value was entered or changed,
// never for moving on a step. added: how many people were added on the who-completed-it step.
export function completeEdited(v: {
  completedOn: string; today: string; ticks: Record<string, boolean>; added: number;
  nextItem: string | null; nextStart: string | null; continuing: Record<string, boolean>;
}): boolean {
  return v.completedOn !== v.today || Object.keys(v.ticks).length > 0 || v.added > 0
    || v.nextItem !== null || v.nextStart !== null || Object.keys(v.continuing).length > 0;
}

// Step 3: people the user can't see carry on into the next item (coordinator 2026-12-03, as SRP itself does).
export function hiddenContinuingLine(n: number): string | null {
  if (n <= 0) return null;
  return n === 1 ? "and 1 other you can't see (continues)" : `and ${n} others you can't see (continue)`;
}

// Which guided changes the activity page offers. Coordinator 2026-12-03: only kinds cluster-notebook says this caller
// may ask for (Activity.changeKinds: the kinds SRP is sent, or all for an administrator of its cluster), so nothing
// waits for days to go to SRP at once. An ended activity can still have its completed grades corrected. While a
// completion or suspension waits for SRP, cluster-notebook takes nothing else (CHANGE_PENDING) but corrections.
// Never decided by the app: only by these flags.
export function allowedActions(a: Pick<EndingActivity, 'completed' | 'pendingChanges' | 'changeKinds'> & { currentStudyItem: { name: string | null } | null }): {
  add: boolean; remove: boolean; complete: boolean; suspend: boolean; correct: boolean;
} {
  const may = (k: string) => a.changeKinds.includes(k);
  const ending = a.pendingChanges.some(c => (c.kind === 'COMPLETE' || c.kind === 'SUSPEND') && (c.status === 'PENDING' || c.status === 'SENDING'));
  const open = !a.completed && !ending;
  return {
    add: open && may('ADD_PERSON'),
    remove: open && may('REMOVE_PERSON'),
    complete: open && !!a.currentStudyItem?.name && may('COMPLETE'),
    suspend: open && !!a.currentStudyItem?.name && may('SUSPEND'),
    correct: may('CORRECT'),
  };
}
