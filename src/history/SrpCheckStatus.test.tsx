import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityUiProvider } from '../context';
import { testUi } from '../testUi';
import { SrpCheckStatus, SrpCheckView } from './SrpCheckStatus';
import type { PersonSrpActivities } from './srpCheck';

// #31: nucleus-assistant's "Also in SRP", shared. It asks through the client's srpActivities slot, never on its own.
const now = new Date('2026-12-06T20:00:00Z');
const done = (over: Partial<PersonSrpActivities> = {}): PersonSrpActivities => ({
  status: 'DONE', requestedAt: '2026-12-06T19:50:00Z', startedAt: '2026-12-06T19:50:05Z', checkedAt: '2026-12-06T19:50:20Z',
  error: null, entries: [], books: [], ...over,
});
const view = (state: Parameters<typeof SrpCheckView>[0]['state'], own: string[] = []) =>
  renderToStaticMarkup(<SrpCheckView state={state} ownActivityIds={own} now={now} onTryAgain={() => {}} />);

describe('SrpCheckStatus', () => {
  const slot = { check: () => new Promise<never>(() => {}), read: () => new Promise<never>(() => {}) };
  const ui = testUi();
  const withSlot = { ...ui, client: { ...ui.client, srpActivities: slot } };
  test('first draw: Checking SRP…, in a polite live line', () => {
    const html = renderToStaticMarkup(<ActivityUiProvider value={withSlot}><SrpCheckStatus individualId="i1" inSrp ownActivityIds={[]} /></ActivityUiProvider>);
    expect(html).toMatch(/aria-live="polite"[^>]*>Checking SRP…/);
  });
  test('not in SRP: says so, and asks nothing', () => {
    const html = renderToStaticMarkup(<ActivityUiProvider value={withSlot}><SrpCheckStatus individualId="i1" inSrp={false} ownActivityIds={[]} /></ActivityUiProvider>);
    expect(html).toContain('Not in SRP yet, so SRP has no activities for them.');
  });
  test('an app without the slot shows nothing', () => {
    expect(renderToStaticMarkup(<ActivityUiProvider value={ui}><SrpCheckStatus individualId="i1" inSrp ownActivityIds={[]} /></ActivityUiProvider>)).toBe('');
  });
});

describe('SrpCheckView', () => {
  test('an error, with Try again', () => {
    const html = view({ s: null, error: "Couldn't reach the server.", gaveUp: false });
    expect(html).toMatch(/role="alert"[^>]*><span>Couldn&#x27;t reach the server.<\/span><button type="button"[^>]*>Try again<\/button>/);
  });
  test('gave up: the gave-up line', () => {
    expect(view({ s: done({ status: 'RUNNING' }), error: null, gaveUp: true })).toContain('SRP hasn&#x27;t answered yet.');
  });
  test('done: the entries not already listed, their notes, and the Books and Courses records', () => {
    const html = view({ s: done({
      entries: [
        { activityId: 'a1', type: 'cc', locality: 'Westbrook', notReadHere: false, notOnOurRoster: false, rostersReadAt: null, items: [] },
        { activityId: 'a2', type: 'sc', locality: 'Westbrook', notReadHere: true, notOnOurRoster: true, rostersReadAt: '2026-12-06T10:00:00Z',
          items: [{ title: 'Book 1', role: 'PARTICIPANT', completed: true, startDate: '2026-01-04', completedDate: '2026-03-01' }] },
      ],
      books: [{ activityType: 'study_circle', studyItem: 'Book 2', title: 'Book 2: Arising to Serve', role: 'participant', completed: true, completedDate: '2026-05-01', linked: false }],
    }), error: null, gaveUp: false }, ['a1']);
    expect(html).toContain('Checked in SRP 9 min ago');
    expect(html).not.toContain("Children's class");
    expect(html).toContain('Book 1, study circle, Westbrook (not read here), completed Mar 2026');
    expect(html).toContain('Not on our list for this activity');
    expect(html).toContain('Books and Courses');
    expect(html).toContain('Book 2, study circle, completed May 2026');
    expect(html).toContain('Book 2: Arising to Serve');
  });
  test('done with nothing more: the empty line', () => {
    expect(view({ s: done(), error: null, gaveUp: false })).toContain('SRP lists no activities for them.');
  });
});

// The rule (owner, coordinator 2026-12-06): asked once, when mounted; a client made anew on each render asks nothing more.
test('asks only from its mount effect, keyed on the person and Try again, not on the client', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('./SrpCheckStatus.tsx', import.meta.url), 'utf8');
  expect(src.match(/\.check\(/g)).toHaveLength(1);
  expect(src).toContain('}, [individualId, inSrp, attempt, hasSlot]);');
});
