import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityUiProvider } from './context';
import { vi } from 'vitest';
import PersonSearch, { ActivityPersonSearch, afterAdd } from './PersonSearch';
import { testUi } from './testUi';

const render = (el: React.ReactNode) => renderToStaticMarkup(<ActivityUiProvider value={testUi()}>{el}</ActivityUiProvider>);

describe('PersonSearch', () => {
  test('a labelled box with the placeholder; Cancel only with onCancel', () => {
    const html = render(<PersonSearch at="Maple Court" onPick={() => {}} />);
    expect(html).toContain('aria-label="Find a person"');
    expect(html).toContain('placeholder="Find a person in this cluster…"');
    expect(html).not.toContain('Cancel');
    expect(render(<PersonSearch at="Maple Court" onPick={() => {}} onCancel={() => {}} />)).toContain('>Cancel</button>');
  });
  test("16px and at least 44px high, so iPhones don't zoom and it is easy to tap (#8)", () => {
    const html = render(<PersonSearch at="Maple Court" onPick={() => {}} />);
    expect(html).toMatch(/<input[^>]*style="[^"]*font-size:16px[^"]*min-height:44px/);
  });
  test('the activity search says it searches everyone in the cluster', () => {
    expect(render(<ActivityPersonSearch owner={{ nucleus: 'N' }} allowNew onPick={() => {}} />)).toContain('placeholder="Search everyone in the cluster"');
  });
  // #11: the typed name stayed, so "Add “name”…" still showed and the new person wasn't listed: easy to add twice.
  test('after Add person the box is cleared first, then the new person is picked', () => {
    const calls: string[] = [];
    const person = { id: 'p1', name: 'Ada Example', place: 'Maple Court', homeNucleus: 'Maple Court', inSrp: true };
    const onPick = vi.fn(() => { calls.push('pick'); });
    afterAdd(person, () => calls.push('clear'), onPick);
    expect(calls).toEqual(['clear', 'pick']);
    expect(onPick).toHaveBeenCalledWith(person);
  });
  // #19: the lines show only once something is typed (searchNote decides which).
  test('nothing typed: no Searching… and no No one found', () => {
    const html = render(<PersonSearch at="Maple Court" onPick={() => {}} />);
    expect(html).not.toContain('Searching…');
    expect(html).not.toContain('No one found');
  });
  test('the note is drawn grey, as a status, above the rows and Add', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('./PersonSearch.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/\{note && <div role="status"[^\n]*\n\s*\{results\.map/);
  });
});
