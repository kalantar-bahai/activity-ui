import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityUiProvider } from './context';
import { ActivityDatesFlow, datesChange, EndedAddFlow, endedAddChange, endedItemChoices } from './FinishedFlows';
import { ENDED_REMOVE_CONFIRM, RemoveConfirm } from './RemoveButton';
import { testUi } from './testUi';

const render = (el: React.ReactNode) => renderToStaticMarkup(<ActivityUiProvider value={testUi()}>{el}</ActivityUiProvider>);
const props = { owner: { nucleus: 'Maple Court' }, send: async () => null, onClose: () => {} };
const open = { id: 'a1', completed: false, startDate: '2026-01-05', endDate: null };
const ended = { id: 'a1', completed: true, startDate: '2026-01-05', endDate: '2026-06-01' };

// #68: an activity's start, and its end once finished.
describe('ActivityDatesFlow', () => {
  test('an open activity: Start only, then Save and Cancel', () => {
    const html = render(<ActivityDatesFlow {...props} activity={open} />);
    expect(html).toContain('data-title="Dates"');
    expect(html).toMatch(/Start<input type="date"[^>]*value="2026-01-05"/);
    expect(html).not.toContain('End<input');
    expect(html).toMatch(/>Save<\/button>[\s\S]*>Cancel<\/button>/);
  });
  test('a finished activity: Start and End', () => {
    const html = render(<ActivityDatesFlow {...props} activity={ended} />);
    expect(html).toMatch(/End<input type="date"[^>]*value="2026-06-01"/);
  });
});

describe('datesChange', () => {
  test('only the dates that changed; null when none did', () => {
    expect(datesChange(open, '2026-01-05', '')).toBeNull();
    expect(datesChange(open, '2026-01-04', '')).toEqual({ startDate: '2026-01-04', endDate: null });
    expect(datesChange(ended, '2026-01-05', '2026-05-30')).toEqual({ startDate: null, endDate: '2026-05-30' });
    expect(datesChange(ended, '2026-01-01', '2026-05-30')).toEqual({ startDate: '2026-01-01', endDate: '2026-05-30' });
  });
  test('an open activity never sends an end', () => {
    expect(datesChange(open, '2026-01-05', '2026-03-01')).toBeNull();
  });
});

// #68 part 3: adding someone to a finished activity, and the confirm before taking someone off.
const item = (name: string, startDate: string) => ({ name, startDate });
const cc = { id: 'a1', activityType: 'cc' as const, title: 'Grade 1, Locality B', currentIds: [], completedStudyItems: [item('Grade 1', '2024-09-01'), item('Grade 2', '2025-09-07'), item('Grade 1', '2023-09-04')] };
const sc = { ...cc, activityType: 'sc' as const, completedStudyItems: [item('Book 1', '2025-01-05')] };

describe('endedItemChoices', () => {
  test('each completed item; a repeated one says when it started', () => {
    expect(endedItemChoices(cc.completedStudyItems).map(c => c.label)).toEqual(['Grade 1 (Sep 1, 2024)', 'Grade 2', 'Grade 1 (Sep 4, 2023)']);
  });
});

describe('endedAddChange', () => {
  test('a class: every item ticked sends none (cn: all completed items)', () => {
    expect(endedAddChange(cc, 'PARTICIPANT', {}, true)).toEqual({ coFacilitator: false, items: null, completed: null });
  });
  test('some unticked: those ticked, by start only where the name repeats', () => {
    expect(endedAddChange(cc, 'PARTICIPANT', { 1: false, 2: false }, true)).toEqual({
      coFacilitator: false, completed: null, items: [{ studyItem: 'Grade 1', itemStart: '2024-09-01', completed: true }],
    });
    expect(endedAddChange(cc, 'FACILITATOR', { 0: false, 2: false }, true)).toMatchObject({ items: [{ studyItem: 'Grade 2', itemStart: null, completed: true }] });
  });
  test('none ticked: nothing to send', () => {
    expect(endedAddChange(cc, 'PARTICIPANT', { 0: false, 1: false, 2: false }, true)).toBeNull();
  });
  test("a circle: a participant's Completed mark; a tutor goes on the book", () => {
    expect(endedAddChange(sc, 'PARTICIPANT', {}, false)).toEqual({ coFacilitator: false, items: null, completed: false });
    expect(endedAddChange(sc, 'FACILITATOR', {}, false)).toEqual({ coFacilitator: false, items: null, completed: null });
  });
});

describe('EndedAddFlow', () => {
  test('first the search, titled by type', () => {
    const html = render(<EndedAddFlow {...props} activity={cc} role="FACILITATOR" />);
    expect(html).toContain('data-title="Add a teacher"');
    expect(html).toContain('aria-label="Find a person"');
  });
  test('then, on a class, the completed grades, all ticked', () => {
    const html = render(<EndedAddFlow {...props} activity={cc} role="PARTICIPANT" picked={{ id: 'z', name: 'Zed Newcomer', inSrp: true }} />);
    expect(html).toContain('Zed Newcomer');
    expect(html.match(/type="checkbox"[^>]*checked=""/g)).toHaveLength(3);
    expect(html).toContain('Grade 1 (Sep 1, 2024)');
    expect(html).toMatch(/>Add<\/button>/);
  });
  test('on a circle, a participant gets Completed, ticked; a tutor gets no choice', () => {
    const kid = render(<EndedAddFlow {...props} activity={sc} role="PARTICIPANT" picked={{ id: 'z', name: 'Zed Newcomer', inSrp: true }} />);
    expect(kid).toMatch(/type="checkbox"[^>]*checked=""[^>]*\/>Completed/);
    const tutor = render(<EndedAddFlow {...props} activity={sc} role="FACILITATOR" picked={{ id: 'z', name: 'Zed Newcomer', inSrp: true }} />);
    expect(tutor).not.toContain('checkbox');
  });
  test('someone SRP lacks: told to push them to SRP first, with no Add', () => {
    const html = render(<EndedAddFlow {...props} activity={cc} role="PARTICIPANT" picked={{ id: 'z', name: 'Zed Newcomer', inSrp: false }} />);
    expect(html).toContain('Push them to SRP first.');
    expect(html).not.toMatch(/>Add<\/button>/);
  });
});

describe('RemoveConfirm', () => {
  // Coordinator 2026-12-30: one short line, one tap.
  test('the line, a red Remove, and Cancel, each 44px', () => {
    const html = render(<RemoveConfirm text={ENDED_REMOVE_CONFIRM} onRemove={() => {}} onCancel={() => {}} />);
    expect(ENDED_REMOVE_CONFIRM).toBe('Remove from this finished activity? Their completion goes too.');
    expect(html).toContain(ENDED_REMOVE_CONFIRM);
    expect(html).toMatch(/<button[^>]*min-height:44px[^>]*>Remove<\/button>/);
    expect(html).toMatch(/<button[^>]*min-height:44px[^>]*>Cancel<\/button>/);
  });
});
