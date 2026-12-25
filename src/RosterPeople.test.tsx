import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityUiProvider } from './context';
import { RosterPeople, removable } from './RosterPeople';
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
