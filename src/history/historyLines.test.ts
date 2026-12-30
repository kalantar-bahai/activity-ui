import { describe, expect, test } from 'vitest';
import { historyLines, historyStatus, HISTORY_WORDS, unreadableNote } from './historyLines';
import type { ActivityRecord } from './activityRecord';
import type { PersonSrpActivities, SrpActivityEntry, SrpBookRecord, SrpFollow } from './srpCheck';

// #33 (owner, Q287): what the check finds joins the person's rows in one list, newest first, with no word of SRP.
const now = new Date('2026-12-25T12:00:00Z');
const rec = (over: Partial<ActivityRecord> = {}): ActivityRecord => ({
  activityId: 'A1', activityType: 'sc', heldAt: 'Maple Court', role: 'PARTICIPANT', studyItem: 'Book 2', studyItemTitle: null,
  startDate: '2026-09-07', endDate: null, completed: false, current: true, personCompleted: null, ...over,
});
const check = (over: Partial<PersonSrpActivities> = {}): PersonSrpActivities => ({
  status: 'DONE', requestedAt: '2026-12-25T11:50:00Z', startedAt: '2026-12-25T11:50:05Z', checkedAt: '2026-12-25T11:55:00Z',
  error: null, entries: [], books: [], ...over,
});
const entry = (over: Partial<SrpActivityEntry> = {}): SrpActivityEntry => ({
  activityId: null, type: 'cc', locality: 'Westbrook', notReadHere: true, notOnOurRoster: false, rostersReadAt: null,
  items: [{ title: 'Grade 1', role: 'PARTICIPANT', completed: true, startDate: '2022-09-04', completedDate: '2023-01-15' }], ...over,
});
const book = (over: Partial<SrpBookRecord> = {}): SrpBookRecord => ({
  activityType: 'study_circle', studyItem: 'Book 1', title: 'Book 1: Reflections on the Life of the Spirit', role: 'participant',
  completed: true, completedDate: '2021-05-01', linked: false, ...over,
});
const done = (s: PersonSrpActivities): SrpFollow => ({ s, error: null, gaveUp: false });
const shown = (records: ActivityRecord[], state: SrpFollow) =>
  historyLines(records, state, now).map(h => [h.line.title, h.line.detail, h.note ?? ''].join(' | '));

describe('historyLines', () => {
  test('before the check is done: only the app\'s rows', () => {
    expect(shown([rec()], { s: null, error: null, gaveUp: false })).toEqual(['Participant · Study circle, Maple Court | Book 2 · Sep 7, 2026 → now | ']);
  });
  test('the finds join, newest first after the current ones; the place we don\'t read as a short note', () => {
    const lines = shown([rec(), rec({ activityId: 'A0', studyItem: 'Book 1', startDate: '2026-01-04', endDate: '2026-03-01', current: false, completed: true, personCompleted: true })],
      done(check({ entries: [entry()], books: [book()] })));
    expect(lines).toEqual([
      'Participant · Study circle, Maple Court | Book 2 · Sep 7, 2026 → now | ',
      'Participant · Study circle, Maple Court | Book 1 · Jan 4, 2026 → Mar 1, 2026 (completed) | ',
      "Participant · Children's class, Westbrook | Grade 1 · Sep 4, 2022 → Jan 15, 2023 (completed) | Westbrook · not in our lists",
      'Participant · Study circle | Book 1 · Book 1: Reflections on the Life of the Spirit · completed May 2021 | ',
    ]);
  });
  test('deduped as now: an activity the app lists is not found twice', () => {
    expect(shown([rec({ activityId: 'A9' })], done(check({ entries: [entry({ activityId: 'A9' })] })))).toHaveLength(1);
  });
  test('an activity whose list lacks them: the note with how old the list is', () => {
    const [l] = historyLines([], done(check({ entries: [entry({ activityId: 'A5', notReadHere: false, notOnOurRoster: true, rostersReadAt: '2026-12-22T12:00:00Z' })] })), now);
    expect(l.note).toBe('not on our list (read 3 days ago)');
  });
  test('a find not completed and not ended: "started", never "→ now" or "→ ?"', () => {
    const items = [{ title: 'Book 3', role: 'FACILITATOR' as const, completed: false, startDate: '2026-01-04', completedDate: null }];
    const [l] = historyLines([], done(check({ entries: [entry({ type: 'sc', items })] })), now);
    expect(l.line.icon).toBe('🎓');
    expect(l.line.detail).toBe('Book 3 · started Jan 4, 2026');
  });
  test('a find with no items: the activity alone', () => {
    const [l] = historyLines([], done(check({ entries: [entry({ items: [] })] })), now);
    expect(l.line.title).toBe("Participant · Children's class, Westbrook");
    expect(l.line.detail).toBe('');
  });
  test('Books and Courses: only those no activity keeps; a facilitator\'s, and one not completed', () => {
    const lines = historyLines([], done(check({ books: [book({ linked: true }), book({ role: 'facilitator', studyItem: 'Book 7', title: 'Book 7', completed: false, completedDate: null })] })), now);
    expect(lines.map(h => [h.line.icon, h.line.title, h.line.detail])).toEqual([['🎓', 'Facilitator · Study circle', 'Book 7 · not completed']]);
  });
  test('undated rows last; keys unique', () => {
    const lines = historyLines([rec({ activityId: 'U', startDate: null, current: false })], done(check({ entries: [entry()] })), now);
    expect(lines.map(h => h.activityId)).toEqual([null, 'U']);
    expect(new Set(lines.map(h => h.line.key)).size).toBe(lines.length);
  });
});

describe('historyStatus: the one line under the list, no SRP in it', () => {
  const st = (state: SrpFollow) => historyStatus(state, now);
  test('asking or reading', () => {
    expect(st({ s: null, error: null, gaveUp: false }).text).toBe('Looking for additional records…');
    expect(st(done(check({ status: 'PENDING', startedAt: null, requestedAt: '2026-12-25T11:00:00Z' }))).text).toBe('Looking for additional records…');
    expect(st(done(check({ status: 'RUNNING' }))).text).toBe('Looking for additional records…');
  });
  test('done: Checked <when>, whatever was found', () => {
    expect(st(done(check())).text).toBe('Checked 5 min ago');
  });
  test('failed: Couldn\'t check., with Try again once the wait is over', () => {
    expect(st(done(check({ status: 'FAILED', retryAfter: null })))).toEqual({ text: "Couldn't check.", tryAgain: true, alert: false });
    expect(st(done(check({ status: 'FAILED', retryAfter: '2026-12-25T12:04:00Z' })))).toEqual({ text: "Couldn't check. You can try again in 4 min.", tryAgain: false, alert: false });
    expect(st({ s: null, error: "Couldn't check.", gaveUp: false })).toEqual({ text: "Couldn't check.", tryAgain: true, alert: true });
  });
  test("held by the day's limit (#83): waits for tomorrow, not stuck or failed", () => {
    const held = done(check({ status: 'PENDING', startedAt: null, checkedAt: null, waitingFor: 'SRP_DAILY_LIMIT' }));
    expect(st(held)).toEqual({ text: "Today's limit is reached. Continues tomorrow.", tryAgain: false, alert: false });
    expect(historyStatus(held, now, { retry: 'auto' }).text).toBe("Today's limit is reached. Continues tomorrow.");
    expect(st(done(check({ status: 'PENDING', startedAt: null, waitingFor: null }))).text).toBe('Looking for additional records…');
  });
  test('gave up: Still looking., with Try again', () => {
    expect(st({ s: check({ status: 'RUNNING' }), error: null, gaveUp: true })).toEqual({ text: 'Still looking.', tryAgain: true, alert: false });
  });
  test('not in SRP, or SRP doesn\'t have them: no line', () => {
    expect(st(done(check({ status: 'NOT_FOUND' }))).text).toBeNull();
    expect(st(done(check({ status: 'FAILED', error: 'NOT_IN_SRP' }))).text).toBeNull();
  });
  test('no word of SRP anywhere', () => {
    const words = Object.values(HISTORY_WORDS).map(w => (typeof w === 'function' ? (w as (x: string) => string)('x') : w));
    expect(words.join(' ')).not.toMatch(/SRP/);
  });
});

// na #606: the check's completion dates by their precision; a book's stays a month unless only the year is known.
test("the check's completedDatePrecision", () => {
  const items = [{ title: 'Grade 1', role: 'PARTICIPANT' as const, completed: true, startDate: '2022-09-04', completedDate: '2023-01-01', completedDatePrecision: 'MONTH' as const }];
  expect(historyLines([], done(check({ entries: [entry({ items })] })), now)[0].line.detail).toBe('Grade 1 · Sep 4, 2022 → Jan 2023 (completed)');
  expect(historyLines([], done(check({ books: [book({ completedDatePrecision: 'YEAR' })] })), now)[0].line.detail).toContain('completed 2021');
  expect(historyLines([], done(check({ books: [book({ completedDatePrecision: 'DAY' })] })), now)[0].line.detail).toContain('completed May 2021');
});

// #42 (owner: tolerate and flag, never hide): records the check couldn't read.
describe('unreadableNote', () => {
  test('none, or not done: nothing', () => {
    expect(unreadableNote(done(check()))).toBeNull();
    expect(unreadableNote(done(check({ unreadableRecords: { count: 0, records: null } })))).toBeNull();
    expect(unreadableNote(done(check({ status: 'RUNNING', unreadableRecords: { count: 2, records: null } })))).toBeNull();
  });
  test('a count for everyone', () => {
    expect(unreadableNote(done(check({ unreadableRecords: { count: 1, records: null } })))).toEqual({ text: "1 record couldn't be read.", reasons: [] });
    expect(unreadableNote(done(check({ unreadableRecords: { count: 3, records: null } })))!.text).toBe("3 records couldn't be read.");
  });
  test('the reasons, for Administrators and CSOs', () => {
    expect(unreadableNote(done(check({ unreadableRecords: { count: 2, records: [
      { section: 'Books and Courses', label: 'Book 4', reason: 'no completion date' },
      { section: 'Activities', label: null, reason: 'unknown type' },
    ] } })))!.reasons).toEqual(['Books and Courses: Book 4 — no completion date', 'Activities — unknown type']);
  });
});

// #40: an app whose check asks by itself (tutor-tracker's My study): no Try again anywhere; a failure says when.
describe("historyStatus, retry 'auto'", () => {
  const auto = (state: SrpFollow, at = now) => historyStatus(state, at, { retry: 'auto', timeZone: 'America/New_York' });
  const failed = (retryAfter: string | null) => done(check({ status: 'FAILED', retryAfter }));
  test('FAILED: when it tries again, as a day and time in that time zone', () => {
    // now is 2026-12-25 12:00Z = 7:00 AM in New York.
    expect(auto(failed('2026-12-25T20:15:00Z'))).toEqual({ text: "Couldn't check. Will try again today at 3:15 PM.", tryAgain: false, alert: false });
    expect(auto(failed('2026-12-26T20:15:00Z')).text).toBe("Couldn't check. Will try again tomorrow at 3:15 PM.");
    expect(auto(failed('2026-12-27T20:15:00Z')).text).toBe("Couldn't check. Will try again Sun, Dec 27 at 3:15 PM.");
    // 03:00Z on the 26th is still the 25th in New York.
    expect(auto(failed('2026-12-26T03:00:00Z')).text).toBe("Couldn't check. Will try again today at 10:00 PM.");
  });
  test('FAILED with no time given: just Couldn\'t check.', () => {
    expect(auto(failed(null))).toEqual({ text: "Couldn't check.", tryAgain: false, alert: false });
  });
  test('a call error and a give-up: no Try again', () => {
    expect(auto({ s: null, error: "Couldn't check.", gaveUp: false })).toEqual({ text: "Couldn't check.", tryAgain: false, alert: true });
    expect(auto({ s: check({ status: 'RUNNING' }), error: null, gaveUp: true })).toEqual({ text: 'Still looking.', tryAgain: false, alert: false });
  });
  test('the default is unchanged', () => {
    expect(historyStatus(failed(null), now).tryAgain).toBe(true);
    expect(historyStatus({ s: check({ status: 'RUNNING' }), error: null, gaveUp: true }, now).tryAgain).toBe(true);
  });
});
