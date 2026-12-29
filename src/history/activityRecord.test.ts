import { describe, expect, test } from 'vitest';
import { activityDatesText, activityLines, type ActivityRecord } from './activityRecord';

// #31: nucleus-assistant's Full list lines, moved with their tests; the dates read as formatActivityDate says (Q286).
type Participation = ActivityRecord;
function act(over: Partial<Participation>): Participation {
  return { activityId: 'A1', activityType: 'jyg', heldAt: 'Clover Farm', role: 'PARTICIPANT', studyItem: null, studyItemTitle: null,
    startDate: '2025-09-01', endDate: null, completed: false, current: true, personCompleted: null, ...over };
}

describe('activityLines', () => {
  test('a current facilitator with no study item', () => {
    expect(activityLines([act({ role: 'FACILITATOR' })])).toEqual([
      { key: 'A1:FACILITATOR::0', icon: '🎓', title: 'Facilitator · Junior youth group, Clover Farm', detail: 'Sep 1, 2025 → now' },
    ]);
  });
  test('a study item the person completed shows book, title and dates', () => {
    const [l] = activityLines([act({ activityType: 'sc', heldAt: 'Locality A', studyItem: 'Book 3', studyItemTitle: 'Teaching Children\'s Classes, Grade 1',
      startDate: '2024-01-10', endDate: '2024-06-02', completed: true, current: false, personCompleted: true })]);
    expect(l.icon).toBe('📖');
    expect(l.title).toBe('Participant · Study circle, Locality A');
    expect(l.detail).toBe('Book 3 · Teaching Children\'s Classes, Grade 1 · Jan 10, 2024 → Jun 2, 2024 (completed)');
  });
  test('a participant\'s completion is their own; a facilitator\'s is the item\'s', () => {
    const detail = (over: Partial<Participation>) => activityLines([act({ startDate: '2024-01-10', endDate: '2024-06-02', current: false, ...over })])[0].detail;
    expect(detail({ studyItem: 'Book 1', completed: true, personCompleted: false })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (did not complete)');
    expect(detail({ studyItem: 'Book 1', completed: true, personCompleted: null })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024');
    expect(detail({ studyItem: 'Book 1', role: 'FACILITATOR', completed: true })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (completed)');
  });
  // #50 (tt, tutor desk Q54): suspended reads "(suspended)" in place of "(completed)" or "(did not complete)".
  test('suspended reads (suspended) whether or not they completed', () => {
    const detail = (over: Partial<Participation>) => activityLines([act({ studyItem: 'Book 1', startDate: '2024-01-10', endDate: '2024-06-02', current: false, ...over })])[0].detail;
    expect(detail({ suspended: true, completed: true, personCompleted: true })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (suspended)');
    expect(detail({ suspended: true, completed: true, personCompleted: false })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (suspended)');
    expect(detail({ suspended: true, completed: false, personCompleted: null })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (suspended)');
    expect(detail({ suspended: true, role: 'FACILITATOR', completed: true })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (suspended)');
  });
  // #52: suspended describes the circle, so an entry with no study item reads it too; completion notes still don't.
  test('no study item: (suspended) when suspended, no completion note otherwise', () => {
    const detail = (over: Partial<Participation>) => activityLines([act({ startDate: '2024-01-10', endDate: '2024-06-02', current: false, ...over })])[0].detail;
    expect(detail({ suspended: true })).toBe('Jan 10, 2024 → Jun 2, 2024 (suspended)');
    expect(detail({ suspended: true, role: 'FACILITATOR', completed: true })).toBe('Jan 10, 2024 → Jun 2, 2024 (suspended)');
    expect(detail({ suspended: false, completed: true, personCompleted: true })).toBe('Jan 10, 2024 → Jun 2, 2024');
  });
  test('suspended false or absent: unchanged', () => {
    const detail = (over: Partial<Participation>) => activityLines([act({ studyItem: 'Book 1', startDate: '2024-01-10', endDate: '2024-06-02', current: false, ...over })])[0].detail;
    expect(detail({ suspended: false, completed: true, personCompleted: true })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (completed)');
    expect(detail({ suspended: false, completed: true, personCompleted: false })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (did not complete)');
    expect(detail({ completed: false, personCompleted: null })).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024');
  });
  // Owner's example (coordinator, 2026-12-12): a finished class with no grade has nothing to complete.
  test('no study item: no completion note', () => {
    const detail = (over: Partial<Participation>) => activityLines([act({ startDate: '2024-02-20', endDate: '2025-10-01', current: false, completed: true, ...over })])[0].detail;
    expect(detail({ personCompleted: false })).toBe('Feb 20, 2024 → Oct 1, 2025');
    expect(detail({ personCompleted: true })).toBe('Feb 20, 2024 → Oct 1, 2025');
    expect(detail({ role: 'FACILITATOR' })).toBe('Feb 20, 2024 → Oct 1, 2025');
  });
  // Owner's example (coordinator, 2026-12-12): a current class started 2026-07-13, Grade 1 in progress with no date.
  test("no date for the item, but the activity's: the activity's start, by type", () => {
    const one = (over: Partial<Participation>) => activityLines([act({ studyItem: 'Grade 1', studyItemTitle: 'Grade 1', startDate: null, current: true, activityStartDate: '2026-07-13', ...over })])[0].detail;
    expect(one({ activityType: 'cc' })).toBe('Grade 1 · class started Jul 13, 2026');
    expect(one({ activityType: 'jyg', studyItem: 'Breezes', studyItemTitle: 'Breezes' })).toBe('Breezes · group started Jul 13, 2026');
    expect(one({ activityType: 'sc', studyItem: 'Book 1', studyItemTitle: 'Book 1' })).toBe('Book 1 · study circle started Jul 13, 2026');
    expect(one({ activityType: 'cc', current: false, endDate: '2026-11-30' })).toBe('Grade 1 · class started Jul 13, 2026, ended Nov 30, 2026');
    expect(one({ activityType: 'cc', activityStartDate: null })).toBe('Grade 1 · start date not recorded');
  });
  test('children\'s class label, unknown type code as given, missing place and dates', () => {
    expect(activityLines([act({ activityType: 'cc', heldAt: null })])[0].title).toBe('Participant · Children\'s class');
    expect(activityLines([act({ activityType: 'xx' })])[0].title).toBe('Participant · xx, Clover Farm');
    expect(activityLines([act({ startDate: null, endDate: null, current: false })])[0].detail).toBe('');
    expect(activityLines([act({ startDate: null, endDate: '2024-06-02', current: false })])[0].detail).toBe('start date not recorded, ended Jun 2, 2024');
  });
  // Owner saw "Grade 1 · Grade 1 · ? → now (did not complete)" (coordinator, 2026-12-12).
  test('current and undated: the item once, and "start date not recorded" as under Also in SRP', () => {
    const one = (over: Partial<Participation>) => activityLines([act({ activityType: 'cc', studyItem: 'Grade 1', studyItemTitle: 'Grade 1', ...over })])[0].detail;
    expect(one({ startDate: null, current: true })).toBe('Grade 1 · start date not recorded');
    expect(one({ startDate: '2026-09-08', current: true })).toBe('Grade 1 · Sep 8, 2026 → now');
  });
  test('current with personCompleted false: not "did not complete", the grade is still going', () => {
    const [l] = activityLines([act({ studyItem: 'Grade 1', startDate: '2026-09-08', current: true, completed: false, personCompleted: false })]);
    expect(l.detail).toBe('Grade 1 · Sep 8, 2026 → now');
  });
  test('completed item with personCompleted false: "(did not complete)"', () => {
    const [l] = activityLines([act({ studyItem: 'Grade 1', startDate: '2025-09-07', endDate: '2026-06-30', current: false, completed: true, personCompleted: false })]);
    expect(l.detail).toBe('Grade 1 · Sep 7, 2025 → Jun 30, 2026 (did not complete)');
  });
  test('current first, otherwise the server order', () => {
    const lines = activityLines([act({ activityId: 'P1', current: false }), act({ activityId: 'C1' }), act({ activityId: 'P2', current: false })]);
    expect(lines.map(l => l.key.split(':')[0])).toEqual(['C1', 'P1', 'P2']);
  });
  test('nothing in, nothing out', () => {
    expect(activityLines([])).toEqual([]);
  });
});


// #31: tutor-tracker's circles can be co-facilitated; the same 🎓.
test('a co-facilitator: 🎓, and their completion is the item\'s', () => {
  const [l] = activityLines([act({ role: 'CO_FACILITATOR', studyItem: 'Book 1', startDate: '2024-01-10', endDate: '2024-06-02', current: false, completed: true })]);
  expect(l.icon).toBe('🎓');
  expect(l.title).toBe('Co-facilitator · Junior youth group, Clover Farm');
  expect(l.detail).toBe('Book 1 · Jan 10, 2024 → Jun 2, 2024 (completed)');
});
test('precision: a date known only to the month never gains a day', () => {
  expect(activityLines([act({ startDate: '2024-01-10', endDate: '2024-06-02', current: false, precision: 'MONTH' })])[0].detail).toBe('Jan 2024 → Jun 2024');
});
test('activityDatesText: the dates and completion alone, for the course chips', () => {
  expect(activityDatesText(act({ studyItem: 'Book 1', startDate: '2024-01-10', endDate: '2024-06-02', current: false, completed: true, personCompleted: true })))
    .toBe('Jan 10, 2024 → Jun 2, 2024 (completed)');
  expect(activityDatesText(act({ startDate: null, endDate: null, current: false }))).toBeNull();
});

// #34 (tutor-tracker #74).
test('a missing end date reads "date not recorded", never "?"', () => {
  expect(activityLines([act({ studyItem: 'Book 1', startDate: '2024-09-01', endDate: null, current: false, completed: true, personCompleted: true })])[0].detail)
    .toBe('Book 1 · Sep 1, 2024 → date not recorded (completed)');
});
test("the activity's own title, when given, in place of its type; the place stays second", () => {
  expect(activityLines([act({ title: 'Tuesday circle', activityType: 'sc', heldAt: 'Eastgate' })])[0].title).toBe('Participant · Tuesday circle, Eastgate');
  expect(activityLines([act({ title: null, activityType: 'sc', heldAt: 'Eastgate' })])[0].title).toBe('Participant · Study circle, Eastgate');
});

// na #606: cn sends each date's own precision; none (an older record) keeps the date as it is.
test('each date by its own precision; none: as before', () => {
  const d = (over: Partial<ActivityRecord>) => activityLines([act({ startDate: '2024-01-01', endDate: '2024-06-01', current: false, ...over })])[0].detail;
  expect(d({ startPrecision: 'MONTH', endPrecision: 'DAY' })).toBe('Jan 2024 → Jun 1, 2024');
  expect(d({ startPrecision: 'YEAR', endPrecision: 'MONTH' })).toBe('2024 → Jun 2024');
  expect(d({ startPrecision: null, endPrecision: null })).toBe('Jan 1, 2024 → Jun 1, 2024');
  expect(activityLines([act({ studyItem: 'Grade 1', startDate: null, activityStartDate: '2026-07-01', activityStartPrecision: 'MONTH' })])[0].detail)
    .toBe('Grade 1 · group started Jul 2026');
});

// #38 (tutor-tracker #80): someone who left a circle still going reads "· left", not as if it ended on an unknown date.
test('left an open circle: "<start> · left"; an ended record with no end keeps "date not recorded"', () => {
  const d = (over: Partial<ActivityRecord>) => activityLines([act({ studyItem: 'Book 1', startDate: '2026-09-05', endDate: null, current: false, ...over })])[0].detail;
  expect(d({ left: true })).toBe('Book 1 · Sep 5, 2026 · left');
  expect(d({ left: true, startDate: null })).toBe('Book 1 · start date not recorded · left');
  expect(d({})).toBe('Book 1 · Sep 5, 2026 → date not recorded');
  expect(d({ left: true, endDate: '2026-10-01' })).toBe('Book 1 · Sep 5, 2026 → Oct 1, 2026 · left'); // #46: the day they left, and that they left
  expect(d({ left: true, current: true })).toBe('Book 1 · Sep 5, 2026 → now');
});

// #46 (tutor-tracker #92; owner's tutor desk Q51): a person's own dates, "about" for one first seen in, or gone from, a
// read of SRP.
describe('own dates, about', () => {
  const d = (over: Partial<Participation>) => activityDatesText(act({ studyItem: 'Book 1', ...over }));
  test('the issue\'s lines', () => {
    expect(d({ startDate: '2026-09-05', startApprox: true, current: true })).toBe('about Sep 5, 2026 → now');
    expect(d({ startDate: '2026-09-05', endDate: '2026-11-03', endApprox: true, left: true, current: false })).toBe('Sep 5, 2026 → about Nov 3, 2026 · left');
    expect(d({ startDate: null, endDate: '2026-11-03', left: true, current: false })).toBe('start date not recorded, left Nov 3, 2026');
    expect(d({ startDate: '2026-09-05', endDate: null, left: true, current: false })).toBe('Sep 5, 2026 · left');
    expect(d({ startDate: '2025-02-02', endDate: '2025-05-18', endApprox: true, current: false, completed: true, personCompleted: true })).toBe('Feb 2, 2025 → about May 18, 2025 (completed)');
  });
  test('about with no start, left, and on a month-only date', () => {
    expect(d({ startDate: null, endDate: '2026-11-03', endApprox: true, left: true, current: false })).toBe('start date not recorded, left about Nov 3, 2026');
    expect(d({ startDate: '2026-09-05', startApprox: true, endDate: null, left: true, current: false })).toBe('about Sep 5, 2026 · left');
    expect(d({ startDate: '2026-09-01', startPrecision: 'MONTH', startApprox: true, current: true })).toBe('about Sep 2026 → now');
  });
  test('no flags: today\'s output exactly', () => {
    expect(d({ startDate: '2026-09-05', endDate: '2026-11-03', current: false })).toBe('Sep 5, 2026 → Nov 3, 2026');
    expect(d({ startDate: '2026-09-05', current: true })).toBe('Sep 5, 2026 → now');
  });
});
