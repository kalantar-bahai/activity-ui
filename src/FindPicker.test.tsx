import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FindPicker } from './FindPicker';

const groups = [
  { label: 'Nuclei', options: [{ value: 'nucleus:Alder', label: 'Alder' }] },
  { label: 'Localities', options: [{ value: 'locality:l1', label: 'Sampleton' }] },
];
const html = (over: Partial<Parameters<typeof FindPicker>[0]> = {}) =>
  renderToStaticMarkup(<FindPicker id="where" label="Where" groups={groups} value="" onChange={() => {}} {...over} />);

// #13 (owner 2026-12-25): the home search's box, the list in the flow under it, two labelled groups.
describe('FindPicker', () => {
  test('nothing chosen: the box, labelled, with the whole list under it in its groups', () => {
    const h = html();
    expect(h).toContain('<label for="where"');
    expect(h).toContain('>Where</label>');
    // The home search's box (owner 2026-12-25).
    expect(h).toMatch(/<input type="search" id="where" role="combobox"[^>]*aria-controls="where-list"/);
    expect(h).toContain('placeholder="Search…"');
    expect(h).toMatch(/role="listbox"[^>]*aria-label="Where choices"/);
    expect(h).toMatch(/role="group" aria-labelledby="where-g0"[\s\S]*>Nuclei<[\s\S]*role="option"[^>]*>Alder</);
    expect(h).toMatch(/>Localities<[\s\S]*role="option"[^>]*>Sampleton</);
  });
  test('the list shows about 10 rows of 44px or more and scrolls', () => {
    const h = html();
    expect(h).toContain('max-height:480px');
    expect(h).toContain('overflow-y:auto');
    expect(h).toMatch(/role="option"[^>]*style="[^"]*min-height:44px/);
    // The home result rows' look: a white card, a thin border, rounded.
    expect(h).toMatch(/role="option"[^>]*style="[^"]*border:1px solid #e2e8f0;border-radius:8px/);
  });
  // #29 (owner): a choice is one full-width control with ▾; tapping it opens the search and the list. No ✕.
  test('a choice made: one control showing it, with ▾, and no list', () => {
    const h = html({ value: 'locality:l1' });
    expect(h).toMatch(/<button type="button" id="where"[^>]*aria-haspopup="listbox" aria-expanded="false"[^>]*><span[^>]*>Sampleton<\/span><span aria-hidden="true"[^>]*>▾<\/span><\/button>/);
    expect(h).toMatch(/<button[^>]*style="[^"]*width:100%[^"]*min-height:44px/);
    expect(h).not.toContain('Clear');
    expect(h).not.toContain('✕');
    expect(h).not.toContain('role="listbox"');
    expect(h).not.toContain('placeholder="Search…"');
  });
  test('loading: the box says so and is off', () => {
    const h = html({ groups: [], loading: true });
    expect(h).toContain('placeholder="Loading…"');
    expect(h).toMatch(/<input[^>]*disabled=""/);
  });
  test('required and an error', () => {
    const h = html({ required: true, error: 'Choose where' });
    expect(h).toContain('>Where *</label>');
    expect(h).toContain('role="alert"');
    expect(h).toContain('Choose where');
  });
});
