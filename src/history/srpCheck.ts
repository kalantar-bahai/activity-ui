// A person's SRP check and its texts (activity-ui #31), moved from nucleus-assistant (lib/srpActivities.ts,
// lib/srpCheckFollow.ts, the types from lib/clusterNotebook/people.ts) with no change in what they do. The GraphQL stays
// in each app: it reaches this through the client's srpActivities slot.

import { formatActivityDate, type DatePrecision } from '../dates';

// Said the same way wherever SRP gave no start date (owner, 2026-12-12; it also leaves it out for one not started yet).
// Q286 (owner, 2026-12-25): no mention of SRP in a person's history.
export const NO_START_DATE = 'start date not recorded';

// Confirmed with cluster-notebook 2026-12-06 (their #315; issue #323): a person's activities as SRP lists them, from a
// lookup the worker makes. checkSrpActivities queues one, waking the worker at once, or returns the current state if a
// check is pending or one finished (DONE or NOT_FOUND) less than 6 hours ago; a FAILED one is retried. Open to whoever
// can see the person's details without a nucleus (findPeople's rule); FORBIDDEN or NOT_FOUND otherwise.
// startedAt null while pending: the worker hasn't picked it up (queued, or suspended). error is NOT_IN_SRP when the
// person has no SRP link. Entries and their items are newest first; activityId is Activity.id (null when not one we
// read, notReadHere). notOnOurRoster: we hold the activity, its rosters were read (rostersReadAt), and our roster lacks
// the person. locality is our activity's when we hold it, else SRP's. Dates are YYYY-MM-DD.
export type SrpActivitiesStatus = 'PENDING' | 'RUNNING' | 'DONE' | 'NOT_FOUND' | 'FAILED';
export interface SrpActivityItem {
  title: string | null; role: 'PARTICIPANT' | 'FACILITATOR' | 'CO_FACILITATOR';
  completed: boolean | null; startDate: string | null; completedDate: string | null;
  // How exact completedDate is (cn, na #606); null or left out: as it is.
  completedDatePrecision?: DatePrecision | null;
}
export interface SrpActivityEntry {
  activityId: string | null; type: string; locality: string | null;
  notReadHere: boolean; notOnOurRoster: boolean; rostersReadAt: string | null; items: SrpActivityItem[];
}
// Confirmed with cluster-notebook 2026-12-07 (their #363, Q161): books are the person's Books and Courses records from
// the latest check ([] before one). activityType is srp-client's word (children_class, junior_youth_group,
// study_circle); studyItem is SRP's short name ("Book 1"), title its long one. role is "participant" or "facilitator".
// linked: an activity's roster keeps it (it's the same item shown under that activity in entries). SRP's repeating and
// derived flags (meaning unconfirmed) and unit aren't selected: they aren't shown.
export interface SrpBookRecord {
  activityType: string; studyItem: string; title: string | null; role: string;
  completed: boolean; completedDate: string | null; linked: boolean;
  completedDatePrecision?: DatePrecision | null;
}
export interface PersonSrpActivities {
  status: SrpActivitiesStatus; requestedAt: string; startedAt: string | null; checkedAt: string | null;
  error: string | null; entries: SrpActivityEntry[]; books: SrpBookRecord[];
  // Confirmed with cluster-notebook 2026-12-12 (#368): a FAILED check isn't asked again for 10 minutes from checkedAt;
  // retryAfter is set while that lasts, null once it may be asked again (and on every other status).
  retryAfter?: string | null;
  // Confirmed with cluster-notebook 2026-12-30 (#791/#792; activity-ui #83): why a PENDING check is not being made.
  // SRP_DAILY_LIMIT while the day's SRP searches hold it back; it goes on the next (UTC) day. Null otherwise.
  waitingFor?: string | null;
  // From srp-client v0.35.4 (activity-ui #42; cluster-notebook to expose): records the check couldn't read, so the rest
  // still shows. count for everyone; records (section, SRP's label, our reason, names only) for Administrators and a CSO
  // of the person's cluster, else null.
  unreadableRecords?: UnreadableRecords | null;
}
export type UnreadableRecord = { section: string; label: string | null; reason: string };
export type UnreadableRecords = { count: number; records: UnreadableRecord[] | null };

// Following a person's SRP-activities check (#368). Asking (checkSrpActivities) queues a check, and cluster-notebook
// queues a failed one again, so the app asks once, when the section opens, and from then on only reads. Polling
// asking again every 15 s re-queued each failure, never showed it, and logged the worker in to SRP every 30 s.
export const SRP_POLL_MS = 15_000;
// After this, stop reading and say so: a check that takes longer is waiting on a busy or suspended worker.
export const SRP_POLL_LIMIT_MS = 3 * 60_000;
const RETRY_MS = 2_000;

export type SrpFollow = { s: PersonSrpActivities | null; error: string | null; gaveUp: boolean };

// Held back by the day's SRP searches (#83): it won't move until tomorrow, so it is shown and not read again.
export const srpCheckHeld = (s: PersonSrpActivities | null) => s?.status === 'PENDING' && s.waitingFor === 'SRP_DAILY_LIMIT';
const pending = (s: PersonSrpActivities | null) => (s?.status === 'PENDING' || s?.status === 'RUNNING') && !srpCheckHeld(s);

export async function followSrpCheck({ ask, read, wait, now, live, show }: {
  ask: () => Promise<SrpFollow>; read: () => Promise<SrpFollow>;
  wait: (ms: number) => Promise<void>; now: () => number; live: () => boolean; show: (f: SrpFollow) => void;
}): Promise<void> {
  let state = await ask();
  // One quiet retry: two first checks at once (two tabs, a double tap) can fail one of them (cluster-notebook, 2026-12-06).
  if (state.error && live()) { await wait(RETRY_MS); if (!live()) return; state = await ask(); }
  if (!live()) return;
  show(state);
  const start = now();
  while (!state.error && pending(state.s)) {
    if (now() - start >= SRP_POLL_LIMIT_MS) { show({ ...state, gaveUp: true }); return; }
    await wait(SRP_POLL_MS);
    if (!live()) return;
    state = await read();
    if (!live()) return;
    show(state);
  }
}

// ---- Texts ----

// A person's activities as SRP lists them (#323), under the activities from the lists we read. SRP gives no activity
// name or facilitators, so each item reads "Grade 1, children's class, Westbrook (not read here), completed Jan 2023"
// (coordinator, 2026-12-06). Entries already shown from our own lists are left out.

const TYPES: Record<string, string> = { cc: "children's class", jyg: 'junior youth group', sc: 'study circle' };
const ROLES: Record<SrpActivityItem['role'], string | null> = { PARTICIPANT: null, FACILITATOR: 'facilitator', CO_FACILITATOR: 'co-facilitator' };

// After polling stopped at its time limit (#368), while the check still waits or runs.
export const srpGaveUpText = "SRP hasn't answered yet. Close this and open it again later to see the answer.";

// Try again after a failed check (#368): only once cluster-notebook's cooldown (retryAfter) has passed, so the tap asks.
export const canRetrySrpCheck = (s: PersonSrpActivities | null, now: Date) =>
  s?.status === 'FAILED' && s.error !== 'NOT_IN_SRP' && (!s.retryAfter || Date.parse(s.retryAfter) <= now.getTime());

export const srpCheckPending = (s: PersonSrpActivities | null) => s?.status === 'PENDING' || s?.status === 'RUNNING';

export function srpStatusText(s: PersonSrpActivities | null, now: Date): string {
  if (!s) return 'Checking SRP…';
  if (s.error === 'NOT_IN_SRP') return "This person isn't in SRP yet.";
  if (srpCheckHeld(s)) return "SRP's daily limit is reached. Continues tomorrow.";
  if (s.status === 'PENDING' && !s.startedAt) {
    // A check normally starts within seconds; a longer wait means the worker is busy or suspended.
    const asked = agoText(s.requestedAt, now);
    return asked === 'just now' ? 'Checking SRP…' : `Checking SRP… waiting for the worker (asked ${asked})`;
  }
  if (s.status === 'PENDING' || s.status === 'RUNNING') return 'Checking SRP…';
  if (s.status === 'NOT_FOUND') return "SRP doesn't have this person.";
  if (s.status === 'FAILED') {
    const wait = s.retryAfter ? Math.ceil((Date.parse(s.retryAfter) - now.getTime()) / 60_000) : 0;
    return wait > 0 ? `Couldn't check SRP. You can try again in ${wait} min.` : "Couldn't check SRP.";
  }
  return s.checkedAt ? `Checked in SRP ${agoText(s.checkedAt, now)}` : 'Checked in SRP';
}

// "Jan 2023": the wording is formatActivityDate's (Q286).
const month = (date: string) => formatActivityDate(date, 'MONTH');

// SRP has lately returned some items with no start date (owner, 2026-12-12: unclear if a bug or a feature; SRP also leaves
// it out for an item not started yet). Whenever it is missing, the line says so rather than leaving it out silently, and a
// completed one most of all (coordinator, 2026-12-12).
const NO_DATE = NO_START_DATE;

function itemLine(e: SrpActivityEntry, where: string, i: SrpActivityItem): string {
  const when = i.completed ? (i.completedDate ? `completed ${month(i.completedDate)}` : 'completed')
    : i.startDate ? `started ${month(i.startDate)}` : null;
  const undated = !i.startDate ? NO_DATE : null;
  return [i.title, TYPES[e.type] ?? e.type, where, ROLES[i.role], when, undated].filter(Boolean).join(', ');
}

export type SrpEntryView = { key: string; lines: string[]; note: string | null };

// ownIds: the activities already listed from our own rosters.
export function srpActivityEntries(entries: SrpActivityEntry[], ownIds: Set<string>, now: Date): SrpEntryView[] {
  return entries.filter(e => !e.activityId || !ownIds.has(e.activityId)).map((e, n) => {
    const where = [e.locality, e.notReadHere ? '(not read here)' : null].filter(Boolean).join(' ');
    const type = TYPES[e.type] ?? e.type;
    return {
      key: e.activityId ?? `${e.locality}:${e.type}:${n}`,
      lines: e.items.length ? e.items.map(i => itemLine(e, where, i)) : [[type[0].toUpperCase() + type.slice(1), where].filter(Boolean).join(', ')],
      note: e.notOnOurRoster ? `Not on our list for this activity (read ${sinceText(e.rostersReadAt, now)}).` : null,
    };
  });
}

// Books and Courses records (#363) name their type in srp-client's words.
const BOOK_TYPES: Record<string, string> = { children_class: "children's class", junior_youth_group: 'junior youth group', study_circle: 'study circle' };

export type BookView = { key: string; line: string; title: string | null };

// One Books and Courses record: "Book 1, study circle, facilitator, completed May 2021", with SRP's long title under it
// when it says more than the short name.
export function bookView(b: { activityType: string; studyItem: string; title: string | null; role: string; completedDate: string | null },
  completed: boolean | null, n: number): BookView {
  const when = completed === false ? 'not completed' : b.completedDate ? `completed ${month(b.completedDate)}` : completed ? 'completed' : null;
  return {
    key: `${b.activityType}:${b.studyItem}:${b.role}:${n}`,
    line: [b.studyItem, BOOK_TYPES[b.activityType] ?? b.activityType, b.role === 'facilitator' ? 'facilitator' : null, when].filter(Boolean).join(', '),
    title: b.title && b.title !== b.studyItem ? b.title : null,
  };
}

// The person's own records: those an activity keeps (linked) are already shown under that activity.
export const srpBookLines = (books: SrpBookRecord[]) => books.filter(b => !b.linked).map((b, n) => bookView(b, b.completed, n));

// When a finished check shows nothing: how many entries and Books and Courses records SRP gave.
export const srpEmptyText = (entries: number, books = 0) =>
  entries || books ? 'SRP lists nothing beyond the activities above.' : 'SRP lists no activities for them.';

// ---- Time words (nucleus-assistant's lib/srpReads.ts) ----

const minutesSince = (iso: string | null, now: Date) => iso ? (now.getTime() - new Date(iso).getTime()) / 60_000 : 0;

export function sinceText(iso: string | null, now: Date): string {
  if (!iso) return 'never';
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 60) return 'just now';
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

// Like sinceText, but in minutes for the last hour: a request asked for a moment ago.
export function agoText(iso: string, now: Date): string {
  const minutes = Math.floor(minutesSince(iso, now));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return sinceText(iso, now);
}
