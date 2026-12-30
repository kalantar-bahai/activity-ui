import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityUiProvider, type ActivityUi } from './context';
import { CompleteFlow, CorrectFlow, itemCorrections, SuspendFlow } from './EndingFlows';
import { allowedActions, type EndingActivity } from './ending';
import { testUi } from './testUi';
import type { RosterPerson } from './types';

const person = (firstName: string, over: Partial<RosterPerson> = {}): RosterPerson => ({
  individualId: firstName.toLowerCase(), firstName, familyName: 'Example', coFacilitator: null, completed: null, current: true, ...over,
});
const roster = (people: RosterPerson[], others = 0) => ({ people, others, outsideRegion: 0, total: people.length + others });
const activity = (code: EndingActivity['activityType'], over: Partial<EndingActivity> = {}): EndingActivity => ({
  id: 'a1', activityType: code, completed: false, canAddPeopleNotInSrp: false, participants: { others: 1 },
  currentStudyItem: { name: code === 'sc' ? 'Book 1' : 'Grade 2', startDate: '2026-09-08', facilitators: roster([person('Ada')]), participants: roster([person('Cara'), person('Dev', { current: false })], 1) },
  completedStudyItems: [{ name: 'Grade 1', startDate: '2025-09-07', facilitators: roster([]), participants: roster([person('Cara', { completed: true }), person('Eli', { completed: false })]) }],
  changeKinds: ['COMPLETE', 'SUSPEND', 'CORRECT'], pendingChanges: [], ...over,
});
const render = (el: React.ReactNode, ui: ActivityUi = testUi()) => renderToStaticMarkup(<ActivityUiProvider value={ui}>{el}</ActivityUiProvider>);
const props = { owner: { nucleus: 'Maple Court' }, send: async () => null, onClose: () => {} };

// #21: the same words as nucleus-assistant's, for every type; Cancel on every screen (#15).
describe('CompleteFlow', () => {
  test('a class: step 1 of 3, the date, Next: who completed it, then Cancel', () => {
    const html = render(<CompleteFlow {...props} activity={activity('cc')} />);
    expect(html).toContain('data-title="Complete Grade 2"');
    expect(html).toContain('data-meta="Step 1 of 3"');
    expect(html).toContain('Date Grade 2 was completed');
    expect(html).toContain('Defaults to today.');
    expect(html).toMatch(/>Next: who completed it<\/button><button[^>]*>Cancel<\/button>/);
  });
  test('a study circle: 2 steps', () => {
    const html = render(<CompleteFlow {...props} activity={activity('sc')} />);
    expect(html).toContain('data-title="Complete Book 1"');
    expect(html).toContain('data-meta="Step 1 of 2"');
  });
});

describe('SuspendFlow', () => {
  test('what it does, the date, the red button, and Cancel', () => {
    const html = render(<SuspendFlow {...props} activity={activity('sc')} />);
    expect(html).toContain('data-title="Suspend circle"');
    expect(html).toContain('Suspending this circle will:');
    expect(html).toContain('• add #suspended to its comments');
    expect(html).toContain('• end Book 1 without marking anyone as completed (participants SRP holds only by name keep SRP&#x27;s mark)');
    expect(html).toContain('• mark the circle completed');
    expect(html).toMatch(/background:#c53030[^>]*>Suspend circle<\/button><button[^>]*>Cancel<\/button>/);
  });
  test('a class and a group by their own nouns', () => {
    expect(render(<SuspendFlow {...props} activity={activity('cc')} />)).toContain('data-title="Suspend class"');
    expect(render(<SuspendFlow {...props} activity={activity('jyg')} />)).toContain('data-title="Suspend group"');
  });
});

describe('CorrectFlow', () => {
  test("who completed it, with each person's mark as recorded, and Cancel", () => {
    const html = render(<CorrectFlow {...props} activity={activity('cc')} itemIndex={0} />);
    expect(html).toContain('data-title="Correct Grade 1"');
    expect(html).toContain('Everyone recorded in Grade 1. Tick those who completed it and untick those who did not.');
    expect(html).toMatch(/<input type="checkbox" style="[^"]*" checked=""\/><span[^>]*><span><span data-name="Cara Example"/);
    expect(html).toMatch(/<input type="checkbox" style="[^"]*"\/><span[^>]*><span><span data-name="Eli Example"/);
    expect(html).toContain('>Cancel</button>');
  });
});

// #62 (owner, tutor desk Q31): a study circle's finished book is corrected the same way, in its own words.
describe('CorrectFlow on a study circle', () => {
  const circle = activity('sc', {
    completed: true, currentStudyItem: null, canAddPeopleNotInSrp: true,
    completedStudyItems: [{ name: 'Book 1', startDate: '2025-09-07', facilitators: roster([person('Ada')]),
      participants: roster([person('Cara', { completed: true }), person('Eli', { completed: false })]) }],
  });
  test('its book, each mark as recorded, adding a participant, Save and Cancel', () => {
    const html = render(<CorrectFlow {...props} activity={circle} itemIndex={0} />);
    expect(html).toContain('data-title="Correct Book 1"');
    expect(html).toContain('Everyone recorded in Book 1. Tick those who completed it and untick those who did not.');
    expect(html).toMatch(/<input type="checkbox" style="[^"]*" checked=""\/><span[^>]*><span><span data-name="Cara Example"/);
    expect(html).toMatch(/<input type="checkbox" style="[^"]*"\/><span[^>]*><span><span data-name="Eli Example"/);
    expect(html).toContain('+ Add a participant who took part but wasn&#x27;t recorded');
    expect(html).not.toContain('data-name="Ada Example"');
    expect(html).toContain('>Save</button>');
    expect(html).toContain('>Cancel</button>');
  });
  test('offered on an ended circle when cluster-notebook gives CORRECT, and only then', () => {
    expect(allowedActions(circle).correct).toBe(true);
    expect(allowedActions({ ...circle, changeKinds: [] }).correct).toBe(false);
    expect(allowedActions(circle)).toEqual(expect.objectContaining({ add: false, remove: false, complete: false, suspend: false }));
  });
});

// Owner's Q31 2A: the app's guide above "Who completed it"; left out, nothing.
describe('the CompletionGuide slot', () => {
  const guided = testUi({ CompletionGuide: ({ activityId, code, studyItem, itemStartDate }) => <div data-guide={`${activityId}|${code}|${studyItem}|${itemStartDate}`} /> });
  test('Correct draws it above who completed it, with the item', () => {
    const html = render(<CorrectFlow {...props} activity={activity('sc')} itemIndex={0} />, guided);
    expect(html).toMatch(/data-guide="a1\|sc\|Grade 1\|2025-09-07"[\s\S]*Everyone recorded in Grade 1/);
  });
  test('without it, nothing', () => {
    expect(render(<CorrectFlow {...props} activity={activity('sc')} itemIndex={0} />)).not.toContain('data-guide');
  });
  test('Complete draws it on its who-completed-it step', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('./EndingFlows.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/<Guide activity=\{activity\} item=\{item\} \/>\n\s*<WhoCompleted [^\n]*\n[^\n]*\n[^\n]*withTeachers allowNew/);
  });
});

// #25: each person is drawn by the app's PersonName, so the not-in-SRP dot and Possible match show.
describe('names through PersonName', () => {
  const marked = activity('cc', {
    completedStudyItems: [{ name: 'Grade 1', startDate: '2025-09-07', facilitators: roster([]),
      participants: roster([person('Cara', { completed: true, inSrp: false }), person('Eli', { completed: false, possibleMatch: true, archivedAt: '2026-01-01' })]) }],
  });
  test('Correct: who completed it', () => {
    const html = render(<CorrectFlow {...props} activity={marked} itemIndex={0} />);
    expect(html).toContain('data-name="Cara Example" data-srp="false" data-archived="false" data-match="false"');
    expect(html).toContain('data-name="Eli Example" data-srp="true" data-archived="true" data-match="true"');
  });
});

// #68 part 4: a completed item's dates (class or group) and facilitators, on the same Correct screen, each only when
// cluster-notebook gives its kind.
describe('CorrectFlow with item dates and facilitators', () => {
  const ended = activity('cc', {
    completed: true, currentStudyItem: null,
    completedStudyItems: [{ name: 'Grade 1', startDate: '2025-09-07', endDate: '2026-05-30', facilitators: roster([person('Ada'), person('Bo', { inSrp: false })]),
      participants: roster([person('Cara', { completed: true })]) }],
  });
  test('dates, then teachers with − and + Add, then who completed it', () => {
    const html = render(<CorrectFlow {...props} activity={ended} itemIndex={0} edits={{ correct: true, itemDates: true, itemFacilitator: true }} />);
    expect(html).toMatch(/Start<input type="date"[^>]*value="2025-09-07"[\s\S]*End<input type="date"[^>]*value="2026-05-30"[\s\S]*Teachers[\s\S]*Everyone recorded in Grade 1/);
    expect(html).toContain('aria-label="Remove Ada Example (no longer teaching)"');
    expect(html).not.toContain('Remove Bo Example');
    expect(html).toContain('>+ Add a teacher</button>');
  });
  test('only what cluster-notebook gives', () => {
    const dates = render(<CorrectFlow {...props} activity={ended} itemIndex={0} edits={{ itemDates: true }} />);
    expect(dates).toContain('Start<input');
    expect(dates).not.toContain('Teachers');
    expect(dates).not.toContain('Everyone recorded');
    const old = render(<CorrectFlow {...props} activity={ended} itemIndex={0} />);
    expect(old).not.toContain('Start<input');
    expect(old).toContain('Everyone recorded');
  });
  test("a circle's book has no dates of its own", () => {
    const html = render(<CorrectFlow {...props} activity={{ ...ended, activityType: 'sc' }} itemIndex={0} edits={{ itemDates: true, itemFacilitator: true }} />);
    expect(html).not.toContain('Start<input');
    expect(html).toContain('Tutors');
  });
});

describe('itemCorrections', () => {
  const item = { name: 'Grade 1', startDate: '2025-09-07', endDate: '2026-05-30' };
  test('facilitators off, then on, then marks, then the dates last (cn: dates need everyone marked)', () => {
    expect(itemCorrections('a1', item, {
      marks: [{ id: 'c', completed: false }], removed: ['ada'], added: ['zed'], start: '2025-09-01', end: '2026-05-30',
    })).toEqual([
      { action: 'itemFacilitatorRemove', activityId: 'a1', studyItem: 'Grade 1', itemStart: '2025-09-07', individualId: 'ada' },
      { action: 'itemFacilitatorAdd', activityId: 'a1', studyItem: 'Grade 1', itemStart: '2025-09-07', individualId: 'zed', coFacilitator: false },
      { action: 'correct', activityId: 'a1', studyItem: 'Grade 1', itemStartDate: '2025-09-07', individualId: 'c', completed: false },
      { action: 'itemDates', activityId: 'a1', studyItem: 'Grade 1', itemStart: '2025-09-07', startDate: '2025-09-01', endDate: '2026-05-30' },
    ]);
  });
  test('unchanged dates send nothing', () => {
    expect(itemCorrections('a1', item, { marks: [], removed: [], added: [], start: '2025-09-07', end: '2026-05-30' })).toEqual([]);
  });
});
