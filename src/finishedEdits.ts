// Editing a finished activity, an activity's dates, and a completed grade, text or book (#68; cluster-notebook #764,
// PR #767). Owner: coordinators correct finished activities in both apps. What each control is offered, the dates
// check before sending, and the words for cluster-notebook's refusals.
import type { EndingActivity } from './ending';
import type { RosterPerson } from './types';

// Which edits the activity page offers. Owner (#68): a control shows only when its kind is in changeKinds (who may ask
// is cluster-notebook's: an Administrator, or a CSO, CIC or CIC collaborator whose area holds the activity). The
// roster and the end date are only for a finished activity; an open one offers its start date and its completed items.
// A circle's book dates are the circle's own (CIRCLE_BOOK_DATES), so only a class or group has item dates.
export function editActions(a: Pick<EndingActivity, 'activityType' | 'completed' | 'changeKinds'>): {
  endedAdd: boolean; endedRemove: boolean; endedCurrent: boolean; dates: boolean; endDate: boolean; itemDates: boolean; itemFacilitator: boolean;
} {
  const may = (k: string) => a.changeKinds.includes(k);
  const dates = may('ACTIVITY_DATES');
  return {
    endedAdd: a.completed && may('ENDED_ADD'),
    endedRemove: a.completed && may('ENDED_REMOVE'),
    endedCurrent: a.completed && may('ENDED_CURRENT'),
    dates,
    endDate: dates && a.completed,
    itemDates: a.activityType !== 'sc' && may('ITEM_DATES'),
    itemFacilitator: may('ITEM_FACILITATOR'),
  };
}

// Who a finished activity's "−" (ENDED_REMOVE), or a completed item's facilitator "−" (ITEM_FACILITATOR), is offered for.
// Confirmed with cluster-notebook 2026-12-30: canRemove stays false there; anyone with a record here who is in SRP may
// be taken off (others are refused).
export function endedRemovable(p: Pick<RosterPerson, 'individualId' | 'inSrp'>): boolean {
  return Boolean(p.individualId) && p.inSrp !== false;
}

// The dates screen's check before sending (cluster-notebook refuses the same as BAD_DATE). An open activity has no end.
export function validateActivityDates({ start, end, today, ended }: { start: string; end: string; today: string; ended: boolean }): string | null {
  if (!start) return 'Enter the start date.';
  if (start > today) return "The date can't be in the future.";
  if (!ended) return null;
  if (!end) return 'Enter the end date.';
  if (end > today) return "The date can't be in the future.";
  if (end < start) return "The end can't be before the start.";
  return null;
}

// What the user is told for each refusal of these changes. Coordinator 2026-12-30: the texts as approved. Each app maps
// cluster-notebook's code to these (nucleus-assistant: clusterNotebookError).
export const ACTIVITY_EDIT_REFUSALS: Record<string, string> = {
  PERSON_NOT_IN_SRP: 'Push them to SRP first.', // "Push to SRP" (owner 2026-12-31; aui #89, na #674)
  ALREADY_ON_ACTIVITY: "They're already on it.",
  NOT_ON_ACTIVITY: "They're not on it any more. Reload to see.",
  NOT_ON_ITEM: "They're not on it any more. Reload to see.",
  NO_SUCH_ITEM: "That grade, text or book isn't on this activity.",
  NO_CHANGE: 'Nothing changed.',
  CHANGE_PENDING: "Another change is waiting for SRP. Try again once it's done.",
  ACTIVITY_NOT_COMPLETED: 'This activity is still open.',
  NO_CURRENT_MARK: "A finished circle's participants have no Current mark.",
  START_AFTER_ITEM: "The start can't be after its first grade, text or book starts.",
  END_BEFORE_ITEM: "The end can't be before its last one ends.",
  BAD_DATE: "Dates can't be in the future, and the end can't be before the start.",
  ITEM_OUTSIDE_ACTIVITY: "Its dates must be within the activity's.",
  CIRCLE_BOOK_DATES: "Change the circle's own dates instead.",
  NOT_YET_AVAILABLE: 'Not available yet.',
  // Confirmed with cluster-notebook 2026-12-30: SRP changes an item's dates only when everyone on it completed it.
  // Confirmed with cluster-notebook 2026-12-30 (#73): changing a finished circle's tutor's Current mark is switched off
  // there (it also sets their credit for the book); canMarkCurrent is false then, so this shows only if it was switched
  // off while the page was open.
  SC_TUTOR_CURRENT_HELD: "A tutor's Current mark can't be changed here now. Ask an Administrator to change it in SRP.",
  ITEM_NOT_ALL_COMPLETED: "Its dates change only once everyone on it is marked completed. Mark them, or take off whoever didn't finish.",
};
