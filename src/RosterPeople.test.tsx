import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityUiProvider } from './context';
import { CurrentTick, NO_CREDIT_TEXT, RosterPeople, removable } from './RosterPeople';
import { AddPersonScreen } from './AddPersonScreen';
import { testUi } from './testUi';
import type { Roster, RosterPerson } from './types';

const person = (firstName: string, over: Partial<RosterPerson> = {}): RosterPerson => ({
  individualId: firstName.toLowerCase(), firstName, familyName: 'Example', coFacilitator: null, completed: null, current: true, canRemove: true, ...over,
});
const roster = (people: RosterPerson[], others = 0): Roster => ({ people, others, outsideRegion: 0, total: people.length + others });
const render = (el: React.ReactNode) => renderToStaticMarkup(<ActivityUiProvider value={testUi()}>{el}</ActivityUiProvider>);

describe('removable (cn #626)', () => {
  test("only someone cluster-notebook says may be taken off, with a record here", () => {
    expect(removable(person('Ada'))).toBe(true);
    expect(removable(person('Ada', { canRemove: false }))).toBe(false);
    expect(removable(person('Ada', { canRemove: undefined }))).toBe(false);
    expect(removable(person('Ada', { individualId: null }))).toBe(false);
  });
});

describe('RosterPeople', () => {
  test('names through the app, then who else there is; the − only where allowed, labelled by type', () => {
    const html = render(<RosterPeople roster={roster([person('Ada'), person('Ben', { canRemove: false, inSrp: false, possibleMatch: true })], 2)}
      role="facilitator" code="sc" onRemove={() => {}} />);
    expect(html).toContain('data-name="Ada Example" data-srp="true"');
    expect(html).toContain('data-name="Ben Example" data-srp="false" data-archived="false" data-match="true"');
    expect(html).toContain('aria-label="Remove Ada Example (no longer tutoring)"');
    expect(html).not.toContain('Remove Ben Example');
    expect(html).toContain("and 2 others you can&#x27;t see");
  });
  test('no − without onRemove; marks when asked; an empty roster says so', () => {
    expect(render(<RosterPeople roster={roster([person('Ada', { completed: true }), person('Ben', { completed: false })])} marks />))
      .toMatch(/Ada Example<\/span> ✓[\s\S]*Ben Example<\/span> ✗/);
    expect(render(<RosterPeople roster={roster([person('Ada')])} />)).not.toContain('Remove');
    expect(render(<RosterPeople roster={roster([])} />)).toContain('No one recorded.');
  });
});

// #68: a finished activity's Current tick, where cluster-notebook gives canMarkCurrent.
test('with confirmRemove, the − is offered by the app\'s canRemove (#68)', () => {
  const r = roster([person('Ada', { canRemove: false }), person('Ben', { canRemove: false, inSrp: false })]);
  const html = render(<RosterPeople roster={r} onRemove={() => {}} canRemove={p => p.inSrp !== false} confirmRemove="Sure?" />);
  expect(html).toContain('aria-label="Remove Ada Example (no longer attending)"');
  expect(html).not.toContain('Remove Ben Example');
  expect(html).not.toContain('Sure?');
});

// #73: the tick on its own, for an app that draws its own rows (tutor-tracker #130).
describe('CurrentTick', () => {
  test('a 44px "Current" tick, named for the person', () => {
    const html = render(<CurrentTick name="Ada Example" current onChange={() => {}} />);
    expect(html).toMatch(/<label[^>]*min-height:44px[^>]*><input type="checkbox" aria-label="Ada Example current"[^>]*checked=""[^>]*\/>Current<\/label>/);
    expect(html).not.toContain('credits');
  });
  test('the no-credit line only when unticked and asked for', () => {
    expect(render(<CurrentTick name="Ada Example" current={false} onChange={() => {}} noCredit />)).toContain(NO_CREDIT_TEXT);
    expect(render(<CurrentTick name="Ada Example" current onChange={() => {}} noCredit />)).not.toContain(NO_CREDIT_TEXT);
    expect(render(<CurrentTick name="Ada Example" current={false} onChange={() => {}} />)).not.toContain(NO_CREDIT_TEXT);
    expect(NO_CREDIT_TEXT).toBe('SRP no longer credits them for the book.');
  });
});

test('confirmRemove may depend on the person: none for a waiting add, which is cancelled at once (#75)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('./RosterPeople.tsx', import.meta.url), 'utf8');
  expect(src).toContain("const ask = typeof confirmRemove === 'function' ? confirmRemove(p) : confirmRemove;");
  const r = roster([person('Ada', { canRemove: false })]);
  expect(render(<RosterPeople roster={r} onRemove={() => {}} canRemove={() => true} confirmRemove={() => undefined} />)).toContain('aria-label="Remove Ada Example');
});

describe('RosterPeople Current', () => {
  test('a "Current" tick only where canMarkCurrent, and only with onCurrent', () => {
    const r = roster([person('Ada', { canMarkCurrent: true }), person('Ben', { canMarkCurrent: true, current: false }), person('Cara')]);
    const html = render(<RosterPeople roster={r} onCurrent={() => {}} />);
    expect(html.match(/type="checkbox"/g)).toHaveLength(2);
    expect(html).toMatch(/aria-label="Ada Example current"[^>]*checked=""/);
    expect(html).toMatch(/<input type="checkbox" aria-label="Ben Example current"(?![^>]*checked)[^>]*>/);
    expect(html).toContain('>Current<');
    expect(render(<RosterPeople roster={r} />)).not.toContain('checkbox');
  });
  test("an unticked tutor of a finished circle: one line on the book (owner, #68)", () => {
    const r = roster([person('Ben', { canMarkCurrent: true, current: false })]);
    expect(render(<RosterPeople roster={r} role="facilitator" code="sc" onCurrent={() => {}} />)).toContain('SRP no longer credits them for the book.');
    expect(render(<RosterPeople roster={r} role="facilitator" code="cc" onCurrent={() => {}} />)).not.toContain('credits');
    expect(render(<RosterPeople roster={roster([person('Ben', { canMarkCurrent: true })])} role="facilitator" code="sc" onCurrent={() => {}} />)).not.toContain('credits');
  });
});

describe('AddPersonScreen', () => {
  test('titled by type, with the activity and the search', () => {
    const html = render(<AddPersonScreen owner={{ nucleus: 'N' }} role="FACILITATOR" code="jyg" title="Breezes, Maple Court" currentIds={[]}
      onAdd={async () => null} onCancel={() => {}} busy={false} allowNew={false} />);
    expect(html).toContain('data-title="Add an animator"');
    expect(html).toContain('Breezes, Maple Court');
    expect(html).toContain('aria-label="Find a person"');
    expect(render(<AddPersonScreen owner={{ nucleus: 'N' }} role="PARTICIPANT" code="sc" title="t" currentIds={[]}
      onAdd={async () => null} onCancel={() => {}} busy={false} allowNew={false} />)).toContain('data-title="Add a participant"');
  });
});

// #22: the roster's − is the shared RemoveButton, 44px to tap.
test("RosterPeople's − is RemoveButton", () => {
  const html = render(<RosterPeople roster={roster([person('Ada')])} onRemove={() => {}} />);
  expect(html).toMatch(/<button[^>]*style="[^"]*width:44px;height:44px[^>]*aria-label="Remove Ada Example \(no longer attending\)"[^>]*><span aria-hidden="true"[^>]*>−<\/span>/);
});
