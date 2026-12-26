import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { HistoryStatus, PersonHistory } from './PersonHistory';
import type { ActivityRecord } from './activityRecord';
import type { PersonCheck } from './usePersonCheck';

// #33: one list, then the one status line under it.
const now = new Date('2026-12-25T12:00:00Z');
const rec: ActivityRecord = { activityId: 'A1', activityType: 'sc', heldAt: 'Maple Court', role: 'PARTICIPANT', studyItem: 'Book 2', studyItemTitle: null,
  startDate: '2026-09-07', endDate: null, completed: false, current: true, personCompleted: null };
const check = (over: Partial<PersonCheck['state']> = {}): PersonCheck => ({ state: { s: null, error: null, gaveUp: false, ...over }, tryAgain: () => {} });
const doneCheck = check({ s: { status: 'DONE', requestedAt: '2026-12-25T11:50:00Z', startedAt: null, checkedAt: '2026-12-25T11:55:00Z', error: null,
  entries: [{ activityId: null, type: 'cc', locality: 'Westbrook', notReadHere: true, notOnOurRoster: false, rostersReadAt: null,
    items: [{ title: 'Grade 1', role: 'PARTICIPANT', completed: true, startDate: '2022-09-04', completedDate: '2023-01-15' }] }], books: [] } });

describe('PersonHistory', () => {
  test('the rows, the find with its note, then Checked <when>; no SRP', () => {
    const html = renderToStaticMarkup(<PersonHistory records={[rec]} check={doneCheck} now={now} />);
    expect(html.indexOf('Book 2 · Sep 7, 2026 → now')).toBeLessThan(html.indexOf('Grade 1 · Sep 4, 2022'));
    expect(html).toContain('Westbrook · not in our lists');
    expect(html).toMatch(/aria-live="polite"[^>]*>Checked 5 min ago</);
    expect(html).not.toContain('SRP');
  });
  test('open: an own row links, a find does not', () => {
    const html = renderToStaticMarkup(<PersonHistory records={[rec]} check={doneCheck} now={now} open={id => ({ href: `/a/${id}` })} />);
    expect(html.match(/<a href=/g)).toHaveLength(1);
    expect(html).toContain('<a href="/a/A1"');
  });
});

describe('HistoryStatus', () => {
  test('while looking', () => {
    expect(renderToStaticMarkup(<HistoryStatus check={check()} now={now} />)).toMatch(/aria-live="polite"[^>]*>Looking for additional records…<\/div>/);
  });
  test("an app error: an alert with Try again", () => {
    expect(renderToStaticMarkup(<HistoryStatus check={check({ error: "Couldn't check." })} now={now} />))
      .toMatch(/role="alert"[^>]*>Couldn&#x27;t check\. <button type="button"[^>]*>Try again<\/button>/);
  });
  test('no line: nothing drawn', () => {
    expect(renderToStaticMarkup(<HistoryStatus check={check({ s: { ...doneCheck.state.s!, status: 'NOT_FOUND' } })} now={now} />)).toBe('');
  });
});

// The rule (owner; coordinator 2026-12-06): one ask, the first time it is enabled; reads after; never on page load by itself.
test('usePersonCheck asks only from its one effect, once enabled, and keys it on the person and Try again', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('./usePersonCheck.ts', import.meta.url), 'utf8');
  expect(src.match(/\.check\(/g)).toHaveLength(1);
  expect(src).toContain('if (!go || !inSrp || !calls) return;');
  expect(src).toContain('}, [individualId, inSrp, attempt, hasSlot, go]);');
  expect(src).toContain('if (enabled && !go) setGo(true);');
});

test('HistoryStatus: Checked …, then the count, and the reasons in a disclosure', () => {
  const s = { ...doneCheck.state.s!, unreadableRecords: { count: 1, records: [{ section: 'Activities', label: 'Grade 3', reason: 'no start date' }] } };
  const html = renderToStaticMarkup(<HistoryStatus check={check({ s })} now={now} />);
  expect(html).toMatch(/Checked 5 min ago<\/div><div[^>]*>1 record couldn&#x27;t be read\.<\/div><details[^>]*><summary[^>]*>Why<\/summary><div>Activities: Grade 3 — no start date<\/div><\/details>/);
  const plain = renderToStaticMarkup(<HistoryStatus check={check({ s: { ...s, unreadableRecords: { count: 1, records: null } } })} now={now} />);
  expect(plain).toContain('1 record couldn&#x27;t be read.');
  expect(plain).not.toContain('<details');
});

test("HistoryStatus retry 'auto': no Try again button", () => {
  const html = renderToStaticMarkup(<HistoryStatus check={check({ error: "Couldn't check." })} now={now} retry="auto" timeZone="America/New_York" />);
  expect(html).toContain('Couldn&#x27;t check.');
  expect(html).not.toContain('Try again');
});

test("retry 'auto' and records it couldn't read: the count shows, still no Try again", () => {
  const s = { ...doneCheck.state.s!, unreadableRecords: { count: 2, records: null } };
  const html = renderToStaticMarkup(<HistoryStatus check={check({ s })} now={now} retry="auto" timeZone="America/New_York" />);
  expect(html).toContain('2 records couldn&#x27;t be read.');
  expect(html).not.toContain('Try again');
});
