import { describe, expect, test } from 'vitest';
import {
  allowedActions, completeEdited, completionChoices, defaultNextStart, hiddenCompletionLine, hiddenContinuingLine, itemPeople, continuingChoices, dayAfter, nextItemChoices, validateCompletion,
} from './ending';

// Moved with the screens from nucleus-assistant's lib/activityEdit.test.ts (#21).

const person = (name: string, current = true, id: string | null = name.toLowerCase()) => ({ id, name, current });

describe('dates', () => {
  test("the day after (across a month's end)", () => {
    expect(dayAfter('2026-12-03')).toBe('2026-12-04');
    expect(dayAfter('2026-12-31')).toBe('2027-01-01');
  });
});

describe('completionChoices', () => {
  test('everyone who took part; those no longer coming listed but not ticked', () => {
    expect(completionChoices([person('Cara Example'), person('Fern Example', false)])).toEqual([
      { key: 'cara example', name: 'Cara Example', done: true, note: '', readOnly: false },
      { key: 'fern example', name: 'Fern Example', done: false, note: 'no longer coming', readOnly: false },
    ]);
  });

  // Coordinator 2026-12-03 (with cluster-notebook): never look as if we decided their completion.
  test('someone SRP lists with no record here: read only, recorded as completed', () => {
    expect(completionChoices([person('Ivy Example', true, null)])).toEqual([
      { key: 'srp:Ivy Example', name: 'Ivy Example', done: true, note: 'recorded as completed; change it in SRP', readOnly: true },
    ]);
  });
});

describe('hiddenCompletionLine', () => {
  test('people the user cannot see are recorded as completed', () => {
    expect(hiddenCompletionLine(0)).toBeNull();
    expect(hiddenCompletionLine(1)).toBe("and 1 other you can't see (recorded as completed)");
    expect(hiddenCompletionLine(2)).toBe("and 2 others you can't see (recorded as completed)");
  });
});

describe('continuingChoices', () => {
  test('only the current participants, all ticked', () => {
    expect(continuingChoices([person('Cara Example'), person('Fern Example', false)])).toEqual([
      { key: 'cara example', name: 'Cara Example', on: true },
    ]);
  });
});

describe('nextItemChoices', () => {
  const grades = [{ id: 'g1', name: 'Grade 1' }, { id: 'g2', name: 'Grade 2' }, { id: 'g3', name: 'Grade 3' }];

  test('defaults to the next one; the current one again is offered as "(again)"; any other may be picked', () => {
    expect(nextItemChoices(grades, 'g2')).toEqual({
      options: [{ id: 'g1', label: 'Grade 1' }, { id: 'g2', label: 'Grade 2 (again)' }, { id: 'g3', label: 'Grade 3' }],
      defaultId: 'g3',
    });
  });

  test('after the last one, defaults to it again', () => {
    expect(nextItemChoices(grades, 'g3').defaultId).toBe('g3');
  });

  test('nothing current: the first', () => {
    expect(nextItemChoices(grades, null).defaultId).toBe('g1');
    expect(nextItemChoices([], null)).toEqual({ options: [], defaultId: null });
  });
});

describe('validateCompletion', () => {
  const today = '2026-12-03';
  test('a date is needed, and not in the future', () => {
    expect(validateCompletion({ completedOn: '', today })).toBe('Enter the date it was completed.');
    expect(validateCompletion({ completedOn: '2026-12-04', today })).toBe("The date can't be in the future.");
    expect(validateCompletion({ completedOn: today, today })).toBeNull();
  });

  test('the next one starts on or after the completion date', () => {
    expect(validateCompletion({ completedOn: today, today, nextStart: '2026-12-02' })).toBe('The next one starts on or after the day this one was completed.');
    expect(validateCompletion({ completedOn: today, today, nextStart: '' })).toBe('Enter the starting date.');
    expect(validateCompletion({ completedOn: today, today, nextStart: '2026-12-04' })).toBeNull();
  });
});

describe('itemPeople', () => {
  const roster = (people: { individualId: string | null; firstName: string; current: boolean | null }[]) => ({
    people: people.map(p => ({ ...p, familyName: 'Example', coFacilitator: null, completed: null })), others: 0, outsideRegion: 0, total: people.length,
  });

  test('only false means no longer coming; null (not said) counts as current', () => {
    expect(itemPeople(roster([
      { individualId: 'i1', firstName: 'Cara', current: null },
      { individualId: 'i2', firstName: 'Fern', current: false },
      { individualId: null, firstName: 'Ivy', current: true },
    ])).map(p => ({ id: p.id, name: p.name, current: p.current }))).toEqual([
      { id: 'i1', name: 'Cara Example', current: true },
      { id: 'i2', name: 'Fern Example', current: false },
      { id: null, name: 'Ivy Example', current: true },
    ]);
  });
});

describe('defaultNextStart', () => {
  // Coordinator 2026-12-03: the day after completion, unless that is in the future; then the completion date.
  test('the day after an earlier completion; the same day for one today', () => {
    expect(defaultNextStart('2026-12-01', '2026-12-03')).toBe('2026-12-02');
    expect(defaultNextStart('2026-12-02', '2026-12-03')).toBe('2026-12-03');
    expect(defaultNextStart('2026-12-03', '2026-12-03')).toBe('2026-12-03');
  });
});

describe('hiddenContinuingLine', () => {
  // Coordinator 2026-12-03: people the user can't see continue, as SRP itself does.
  test('people the user cannot see continue', () => {
    expect(hiddenContinuingLine(0)).toBeNull();
    expect(hiddenContinuingLine(1)).toBe("and 1 other you can't see (continues)");
    expect(hiddenContinuingLine(3)).toBe("and 3 others you can't see (continue)");
  });
});

describe('allowedActions', () => {
  const act = (over: object = {}) => ({ completed: false, currentStudyItem: { name: 'Grade 2' }, pendingChanges: [], changeKinds: [], ...over }) as never;
  const all = ['ADD_PERSON', 'REMOVE_PERSON', 'COMPLETE', 'SUSPEND', 'CORRECT', 'LINK'];

  // Coordinator 2026-12-03: an action shows only when cluster-notebook says this caller may ask for its kind.
  test('each action follows its kind', () => {
    expect(allowedActions(act({ changeKinds: ['ADD_PERSON', 'CORRECT'] }))).toEqual({ add: true, remove: false, complete: false, suspend: false, correct: true });
    expect(allowedActions(act({ changeKinds: all }))).toEqual({ add: true, remove: true, complete: true, suspend: true, correct: true });
    expect(allowedActions(act())).toEqual({ add: false, remove: false, complete: false, suspend: false, correct: false });
  });

  test('an ended activity can only have its completed grades corrected', () => {
    expect(allowedActions(act({ completed: true, changeKinds: all }))).toEqual({ add: false, remove: false, complete: false, suspend: false, correct: true });
  });

  test('nothing to complete without a current grade', () => {
    expect(allowedActions(act({ currentStudyItem: null, changeKinds: all })).complete).toBe(false);
  });

  test('while a completion or suspension waits for SRP, only corrections', () => {
    const waiting = { kind: 'COMPLETE', status: 'PENDING' };
    expect(allowedActions(act({ changeKinds: all, pendingChanges: [waiting] }))).toEqual({ add: false, remove: false, complete: false, suspend: false, correct: true });
    expect(allowedActions(act({ changeKinds: all, pendingChanges: [{ ...waiting, status: 'REFUSED' }] })).add).toBe(true);
  });
});

// #25: what PersonName needs rides along with each person.
describe('what PersonName needs', () => {
  const r = { people: [
    { individualId: 'i1', firstName: 'Cara', familyName: 'Example', coFacilitator: null, completed: null, current: true, inSrp: false, possibleMatch: true },
    { individualId: 'i2', firstName: 'Eli', familyName: 'Example', coFacilitator: null, completed: null, current: true, archivedAt: '2026-01-01' },
  ], others: 0, outsideRegion: 0, total: 2 };
  test('itemPeople keeps inSrp (true when not said), archived and possibleMatch', () => {
    expect(itemPeople(r).map(p => p.look)).toEqual([{ inSrp: false, archived: false, possibleMatch: true }, { inSrp: true, archived: true, possibleMatch: false }]);
  });
  test('the choices carry it', () => {
    expect(completionChoices(itemPeople(r))[0].look).toEqual({ inSrp: false, archived: false, possibleMatch: true });
    expect(continuingChoices(itemPeople(r))[1].look).toEqual({ inSrp: true, archived: true, possibleMatch: false });
  });
});

// #27 (owner, #15): Cancel and Back ask only when something was entered or changed, never for moving on a step.
describe('completeEdited', () => {
  const base = { completedOn: '2026-12-25', today: '2026-12-25', ticks: {}, added: 0, nextItem: null, nextStart: null, continuing: {} };
  test('nothing entered, whatever the step: not edited', () => {
    expect(completeEdited(base)).toBe(false);
  });
  test('each value counts', () => {
    expect(completeEdited({ ...base, completedOn: '2026-12-24' })).toBe(true);
    expect(completeEdited({ ...base, ticks: { i1: false } })).toBe(true);
    expect(completeEdited({ ...base, added: 1 })).toBe(true);
    expect(completeEdited({ ...base, nextItem: 'Grade 3' })).toBe(true);
    expect(completeEdited({ ...base, nextStart: '2026-12-26' })).toBe(true);
    expect(completeEdited({ ...base, continuing: { i1: false } })).toBe(true);
  });
});
