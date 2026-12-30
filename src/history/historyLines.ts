// A person's history as one list (activity-ui #33; owner, Q287): the app's rows and what the person check finds, newest
// first, with no word of SRP. The check keeps SRP's latest answer: each check replaces it, so what SRP no longer lists
// goes. Every word is in HISTORY_WORDS.
import { ACTIVITY_TYPE_NAMES, FACILITATES_ICON, PARTICIPATES_ICON, recordLine, type ActivityLine, type ActivityRecord } from './activityRecord';
import { formatActivityDate } from '../dates';
import { agoText, canRetrySrpCheck, sinceText, srpCheckHeld, type SrpActivityEntry, type SrpBookRecord, type SrpFollow } from './srpCheck';

export const HISTORY_WORDS = {
  looking: 'Looking for additional records…',
  checked: (when: string) => `Checked ${when}`,
  failed: "Couldn't check.",
  failedWait: (minutes: string) => `Couldn't check. You can try again in ${minutes} min.`,
  willTryAgain: (when: string) => `Couldn't check. Will try again ${when}.`,
  today: 'today', tomorrow: 'tomorrow', at: 'at',
  gaveUp: 'Still looking.',
  held: "Today's limit is reached. Continues tomorrow.",
  notInOurLists: (place: string) => (place ? `${place} · not in our lists` : 'not in our lists'),
  notOnOurList: (since: string) => `not on our list (read ${since})`,
  unreadable: (n: number) => (n === 1 ? "1 record couldn't be read." : `${n} records couldn't be read.`),
  why: 'Why',
  notCompleted: 'not completed',
  completed: 'completed',
};

// One row of the list. activityId: the activity it is, when known (to open it); note: a short grey line under it.
export type HistoryLine = { line: ActivityLine; note: string | null; activityId: string | null; current: boolean; sort: string | null };

// Books and Courses name their type in srp-client's words.
const BOOK_TYPES: Record<string, string> = { children_class: 'cc', junior_youth_group: 'jyg', study_circle: 'sc' };

function foundLines(e: SrpActivityEntry, n: number, now: Date): HistoryLine[] {
  const note = e.notReadHere ? HISTORY_WORDS.notInOurLists(e.locality ?? '')
    : e.notOnOurRoster ? HISTORY_WORDS.notOnOurList(sinceText(e.rostersReadAt, now)) : null;
  const base = { activityId: e.activityId ?? `found:${n}`, activityType: e.type, heldAt: e.locality, studyItemTitle: null, activityStartDate: null };
  if (!e.items.length) {
    const r: ActivityRecord = { ...base, role: 'PARTICIPANT', studyItem: null, startDate: null, endDate: null, completed: false, current: null, personCompleted: null };
    return [{ line: { ...recordLine(r, `found:${n}`), detail: '' }, note, activityId: e.activityId, current: false, sort: null }];
  }
  return e.items.map((i, k) => {
    const r: ActivityRecord = { ...base, role: i.role, studyItem: i.title, startDate: i.startDate, endDate: i.completedDate,
      completed: i.completed === true, current: null, personCompleted: i.completed, endPrecision: i.completedDatePrecision };
    return { line: recordLine(r, `found:${n}:${k}`), note, activityId: e.activityId, current: false, sort: i.completedDate ?? i.startDate };
  });
}

function bookLine(b: SrpBookRecord, n: number): HistoryLine {
  const facilitator = b.role === 'facilitator';
  const type = ACTIVITY_TYPE_NAMES[BOOK_TYPES[b.activityType] ?? b.activityType] ?? b.activityType;
  const when = b.completed ? (b.completedDate ? `${HISTORY_WORDS.completed} ${formatActivityDate(b.completedDate, b.completedDatePrecision === 'YEAR' ? 'YEAR' : 'MONTH')}` : HISTORY_WORDS.completed)
    : HISTORY_WORDS.notCompleted;
  return {
    line: {
      key: `book:${n}`, icon: facilitator ? FACILITATES_ICON : PARTICIPATES_ICON,
      title: `${facilitator ? 'Facilitator' : 'Participant'} · ${type}`,
      detail: [b.studyItem, b.title && b.title !== b.studyItem ? b.title : null, when].filter(Boolean).join(' · '),
    },
    note: null, activityId: null, current: false, sort: b.completedDate,
  };
}

// The app's rows and, once the check is done, what it found beyond them (an activity the app lists is not shown twice;
// Books and Courses records an activity keeps are already under it). Current first, then newest first by end, completion
// or start; undated last.
export function historyLines(records: ActivityRecord[], state: SrpFollow, now: Date): HistoryLine[] {
  const own: HistoryLine[] = records.map((r, i) => ({
    line: recordLine(r, `own:${r.activityId}:${r.role}:${r.studyItem ?? ''}:${i}`), note: null, activityId: r.activityId,
    current: r.current === true, sort: r.endDate ?? r.startDate ?? r.activityStartDate ?? null,
  }));
  const s = state.s;
  const ownIds = new Set(records.map(r => r.activityId));
  const found = s?.status === 'DONE'
    ? [...s.entries.filter(e => !e.activityId || !ownIds.has(e.activityId)).flatMap((e, n) => foundLines(e, n, now)),
      ...s.books.filter(b => !b.linked).map(bookLine)]
    : [];
  const rank = (h: HistoryLine) => (h.current ? 0 : h.sort ? 1 : 2);
  return [...own, ...found].map((h, i) => ({ h, i })).sort((a, b) =>
    rank(a.h) - rank(b.h) || (a.h.sort && b.h.sort ? b.h.sort.localeCompare(a.h.sort) : 0) || a.i - b.i).map(x => x.h);
}

// How a check is asked again (#40): 'manual' (the default), by Try again; 'auto', by the app itself (tutor-tracker's
// My study, which cluster-notebook asks again at most once a day): no Try again anywhere, and a failure says when.
export type HistoryRetry = 'manual' | 'auto';
export type HistoryStatusOptions = { retry?: HistoryRetry; timeZone?: string };

// "today at 3:15 PM", "tomorrow at 3:15 PM", "Sun, Dec 27 at 3:15 PM", by the calendar day in timeZone.
export function retryWhen(iso: string, now: Date, timeZone?: string): string {
  const at = new Date(iso);
  const day = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  // Newer ICU puts a narrow no-break space before AM/PM; one plain space everywhere.
  const time = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(at).replace(/\s/g, ' ');
  const tomorrow = new Date(Date.parse(day(now) + 'T12:00:00Z') + 86_400_000).toISOString().slice(0, 10);
  const which = day(at) === day(now) ? HISTORY_WORDS.today : day(at) === tomorrow ? HISTORY_WORDS.tomorrow
    : new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', month: 'short', day: 'numeric' }).format(at);
  return `${which} ${HISTORY_WORDS.at} ${time}`;
}

// The line under the list: null for none. tryAgain: show Try again; alert: it is an error from the app.
export function historyStatus(state: SrpFollow, now: Date, { retry = 'manual', timeZone }: HistoryStatusOptions = {}): { text: string | null; tryAgain: boolean; alert: boolean } {
  const manual = retry === 'manual';
  if (state.error) return { text: state.error, tryAgain: manual, alert: true };
  const s = state.s;
  if (state.gaveUp) return { text: HISTORY_WORDS.gaveUp, tryAgain: manual, alert: false };
  if (srpCheckHeld(s)) return { text: HISTORY_WORDS.held, tryAgain: false, alert: false };
  if (!s || s.status === 'PENDING' || s.status === 'RUNNING') return { text: HISTORY_WORDS.looking, tryAgain: false, alert: false };
  if (s.error === 'NOT_IN_SRP' || s.status === 'NOT_FOUND') return { text: null, tryAgain: false, alert: false };
  if (s.status === 'FAILED' && !manual) {
    return { text: s.retryAfter ? HISTORY_WORDS.willTryAgain(retryWhen(s.retryAfter, now, timeZone)) : HISTORY_WORDS.failed, tryAgain: false, alert: false };
  }
  if (s.status === 'FAILED') {
    const wait = s.retryAfter ? Math.ceil((Date.parse(s.retryAfter) - now.getTime()) / 60_000) : 0;
    return { text: wait > 0 ? HISTORY_WORDS.failedWait(String(wait)) : HISTORY_WORDS.failed, tryAgain: canRetrySrpCheck(s, now), alert: false };
  }
  return { text: HISTORY_WORDS.checked(s.checkedAt ? agoText(s.checkedAt, now) : 'just now'), tryAgain: false, alert: false };
}

// After "Checked …" (#42; owner: tolerate and flag, never hide): how many records the check couldn't read, and for
// Administrators and CSOs why, each "<section>: <label> — <reason>". Null when none, or the check isn't done.
export function unreadableNote(state: SrpFollow): { text: string; reasons: string[] } | null {
  const s = state.s;
  const u = s?.status === 'DONE' ? s.unreadableRecords : null;
  if (!u || u.count <= 0) return null;
  return {
    text: HISTORY_WORDS.unreadable(u.count),
    reasons: (u.records ?? []).map(r => `${r.section}${r.label ? `: ${r.label}` : ''} — ${r.reason}`),
  };
}
