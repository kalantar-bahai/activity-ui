// One entry in a person's history (activity-ui #31), worded as nucleus-assistant's Full list (lib/people.ts) words it,
// so both apps say it the same way. The dates read as formatActivityDate says (Q286).
import { formatActivityDate, type DatePrecision } from '../dates';
import { NO_START_DATE } from './srpCheck';

// What a history entry needs; nucleus-assistant's Participation is one. role: PARTICIPANT, FACILITATOR or
// CO_FACILITATOR. completed: the item's (or activity's) own completion; personCompleted: this participant's, null when
// unknown. current null: not known whether it goes on. activityStartDate: the activity's start, for an item with none of its own. precision: how well the dates are
// known (DAY when left out).
export type ActivityRecord = {
  activityId: string; activityType: string; heldAt: string | null; role: string;
  studyItem: string | null; studyItemTitle: string | null;
  startDate: string | null; endDate: string | null; completed: boolean; current: boolean | null;
  personCompleted: boolean | null; activityStartDate?: string | null; precision?: DatePrecision;
  // The activity's own name (#34), shown in place of its type so two at one place differ.
  title?: string | null;
  // Each date's own precision (#36), when known; precision is the fallback for all. None: the date as it is.
  startPrecision?: DatePrecision | null; endPrecision?: DatePrecision | null; activityStartPrecision?: DatePrecision | null;
  // They left while it goes on (#38): not current, no end date, the activity still open. Reads "· left".
  left?: boolean;
  // A date first seen in, or gone from, a read of SRP (#46; owner's tutor desk Q51): approximate, so it reads "about …".
  startApprox?: boolean; endApprox?: boolean;
  // Suspended (#50; tt's tutor desk Q54, from cluster-notebook #703): reads "(suspended)" in place of the completion note.
  suspended?: boolean;
};

export const FACILITATES_ICON = '🎓';
export const PARTICIPATES_ICON = '📖';
export const ACTIVITY_TYPE_NAMES: Record<string, string> = { cc: "Children's class", jyg: 'Junior youth group', sc: 'Study circle' };
const ROLE_TITLES: Record<string, string> = { FACILITATOR: 'Facilitator', CO_FACILITATOR: 'Co-facilitator', PARTICIPANT: 'Participant' };
const facilitates = (r: ActivityRecord) => r.role === 'FACILITATOR' || r.role === 'CO_FACILITATOR';

// "(completed)" after the dates: a participant's own completion (personCompleted), or for a facilitator the
// item's. "(did not complete)" only once the item itself is completed: while it goes on, they still may (coordinator,
// 2026-12-12). Nothing when unknown or not finished, and nothing without a study item: there's nothing to complete
// (owner's example, coordinator 2026-12-12). Suspended (#50) reads "(suspended)" in their place, with or without a
// study item: it describes the circle (#52).
function completionNote(r: ActivityRecord): string | null {
  if (r.suspended) return '(suspended)';
  if (!r.studyItem) return null;
  if (facilitates(r)) return r.completed ? '(completed)' : null;
  return r.personCompleted === true ? '(completed)' : r.personCompleted === false && r.completed ? '(did not complete)' : null;
}
// The dates of an entry: "Sep 8, 2026 → now", "Sep 7, 2025 → Jun 30, 2026"; with no start date for the item but one for
// the activity, "class started Jul 13, 2026" (group, study circle by type; owner's example, coordinator 2026-12-12); with
// neither, "start date not recorded" (as under Also in SRP); and when it ended. Null with none.
const LEFT = 'left';
const ABOUT = 'about';
const ACTIVITY_NOUNS: Record<string, string> = { cc: 'class', jyg: 'group', sc: 'study circle' };
function datesText(r: ActivityRecord): string | null {
  const at = (d: string, p: DatePrecision | null | undefined) => formatActivityDate(d, p ?? r.precision ?? undefined);
  const about = (approx: boolean | undefined, text: string) => (approx ? `${ABOUT} ${text}` : text);
  const start = (d: string) => about(r.startApprox, at(d, r.startPrecision));
  const end = (d: string | null) => (d ? about(r.endApprox, formatActivityDate(d, r.endPrecision ?? r.precision ?? undefined)) : formatActivityDate(d));
  // Left an activity still going (#38): when they started, and that they left; it hasn't ended. With the day they left
  // (#46): "start → end · left", or "start date not recorded, left <end>".
  if (r.left && !r.current) {
    if (!r.endDate) return `${r.startDate ? start(r.startDate) : NO_START_DATE} · ${LEFT}`;
    return r.startDate ? `${start(r.startDate)} → ${end(r.endDate)} · ${LEFT}` : `${NO_START_DATE}, ${LEFT} ${end(r.endDate)}`;
  }
  if (!r.startDate && !r.endDate && !r.current) return null;
  // current null: not known whether it goes on (what a check finds): it started, and ended when it did.
  if (r.current === null && r.startDate && !r.endDate) return `started ${start(r.startDate)}`;
  if (!r.startDate) {
    const started = r.activityStartDate ? `${ACTIVITY_NOUNS[r.activityType] ?? 'activity'} started ${at(r.activityStartDate, r.activityStartPrecision)}` : NO_START_DATE;
    return r.current || !r.endDate ? started : `${started}, ended ${end(r.endDate)}`;
  }
  return `${start(r.startDate)} → ${r.current ? 'now' : end(r.endDate)}`;
}
// The dates and completion of an entry, one wording for the history rows and nucleus-assistant's course chips.
export function activityDatesText(r: ActivityRecord): string | null {
  const dates = datesText(r);
  return dates && [dates, completionNote(r)].filter(Boolean).join(' ');
}

export type ActivityLine = { key: string; icon: string; title: string; detail: string };

// One entry as its line: "Facilitator · Study circle, Maple Court" over "Book 1 · Reflections … · Sep 7, 2025 → now".
export function recordLine(r: ActivityRecord, key: string): ActivityLine {
  const what = [r.title || (ACTIVITY_TYPE_NAMES[r.activityType] ?? r.activityType), r.heldAt].filter(Boolean).join(', ');
  return {
    key,
    icon: facilitates(r) ? FACILITATES_ICON : PARTICIPATES_ICON,
    title: `${ROLE_TITLES[r.role] ?? 'Participant'} · ${what}`,
    // The title only when it says more than the item's name ("Grade 1 · Grade 1").
    detail: [r.studyItem, r.studyItemTitle !== r.studyItem ? r.studyItemTitle : null, activityDatesText(r)].filter(Boolean).join(' · '),
  };
}

// Each entry as one line, current ones first, then in the order given.
export function activityLines(records: ActivityRecord[]): ActivityLine[] {
  const ordered = [...records.filter(r => r.current), ...records.filter(r => !r.current)];
  return ordered.map((r, i) => recordLine(r, `${r.activityId}:${r.role}:${r.studyItem ?? ''}:${i}`));
}
