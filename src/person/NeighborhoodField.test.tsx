import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { NeighborhoodField, neighborhoodGroups } from './NeighborhoodField';

// Q191 part C (owner on the mocks): under Address, "Use <nucleus>" (no sentence), the drop-down, and "Also moves: …"
// only once a different neighborhood is chosen; the keep-roles tick under it (coordinator, #394).
const base = {
  name: 'Ana Example', current: 'Maple Court', choices: ['Birch Row', 'Cedar Walk', 'Maple Court'], suggestion: null as string | null,
  alsoMoves: ['Ravi', 'Lena'], oldRoles: ['accompanier'], keep: true, disabled: false,
  onChoose: () => {}, onKeep: () => {},
};
const html = (over: Partial<typeof base> & { value?: string }) => renderToStaticMarkup(<NeighborhoodField value="Maple Court" {...base} {...over} />);

describe('NeighborhoodField', () => {
  test('unchanged: the drop-down on the current one, nothing else', () => {
    const h = html({});
    expect(h).toContain('>Neighborhood</label>');
    // #13: the type-to-find box, showing the current one with ✕.
    expect(h).toMatch(/<button type="button" id="person-neighborhood"[^>]*aria-haspopup="listbox" aria-expanded="false"[^>]*><span[^>]*>Maple Court<\/span><span aria-hidden="true"[^>]*>▾<\/span><\/button>/);
    expect(h).not.toContain('✕');
    expect(h).not.toContain('Also moves');
    expect(h).not.toContain('Keep roles');
    expect(h).not.toContain('Use ');
  });
  test('a different one chosen: Also moves, then the keep-roles tick', () => {
    const h = html({ value: 'Cedar Walk' });
    expect(h).toContain('Also moves: Ravi, Lena');
    expect(h).toContain('Ana Example is Accompanying 🤝 at Maple Court.');
    expect(h).toContain('Keep roles at Maple Court (still working there)');
    const onItsPage = renderToStaticMarkup(<NeighborhoodField {...base} value="Cedar Walk" here="Maple Court" />);
    expect(onItsPage).toContain('Keep roles here (still working in this nucleus)');
  });
  test('a suggestion other than the chosen one: a Use button, and only then', () => {
    expect(html({ suggestion: 'Cedar Walk' })).toContain('>Use Cedar Walk</button>');
    expect(html({ suggestion: 'Maple Court' })).not.toContain('Use Maple Court');
    expect(html({ suggestion: 'Elsewhere' })).not.toContain('Use Elsewhere');
  });
  test('no nucleus yet: Search… over the whole list, no roles question', () => {
    const h = html({ current: null as unknown as string, value: '' });
    expect(h).toContain('placeholder="Search…"');
    expect([...h.matchAll(/role="option"[^>]*>([^<]*)</g)].map(m => m[1])).toEqual(['Birch Row', 'Cedar Walk', 'Maple Court']);
    expect(html({ current: null as unknown as string, value: 'Birch Row' })).not.toContain('Keep roles');
  });
});

// Q195: for a class, group or study circle, the cluster's localities too, grouped under the neighborhoods.
describe('NeighborhoodField with localities', () => {
  test('two groups; a locality by its id', () => {
    const h = renderToStaticMarkup(<NeighborhoodField value="" current={null} name="Ana" choices={['Cedar Walk']} suggestion={null} alsoMoves={[]} oldRoles={[]}
      keep disabled={false} onChoose={() => {}} onKeep={() => {}} localities={[{ id: 'l1', name: 'Chapel Hill' }]} />);
    expect(h).toMatch(/>Neighborhoods<\/div><div id="person-neighborhood-o0" role="option"[^>]*>Cedar Walk</);
    expect(h).toMatch(/>Localities<\/div><div id="person-neighborhood-o1" role="option"[^>]*>Chapel Hill</);
    expect(h).not.toContain('<select');
  });
});

// Review of #412: the starting neighborhood shows as chosen even before the choices arrive.
describe('NeighborhoodField, a choice not yet listed', () => {
  test('shown and selected', () => {
    const h = renderToStaticMarkup(<NeighborhoodField value="Cedar Walk" current={null} name="Ana" choices={[]} suggestion={null} alsoMoves={[]} oldRoles={[]}
      keep disabled={false} onChoose={() => {}} onKeep={() => {}} />);
    expect(h).toMatch(/<button type="button" id="person-neighborhood"[^>]*aria-haspopup="listbox" aria-expanded="false"[^>]*><span[^>]*>Cedar Walk<\/span><span aria-hidden="true"[^>]*>▾<\/span><\/button>/);
  });
});

describe('neighborhoodGroups', () => {
  test('a locality is chosen by its id, under Localities', () => {
    expect(neighborhoodGroups(['Cedar Walk'], [{ id: 'l1', name: 'Chapel Hill' }])).toEqual([
      { label: 'Neighborhoods', options: [{ value: 'Cedar Walk', label: 'Cedar Walk' }] },
      { label: 'Localities', options: [{ value: 'locality:l1', label: 'Chapel Hill' }] },
    ]);
  });
  test('no localities: one list, no group names', () => {
    expect(neighborhoodGroups(['Cedar Walk'])).toEqual([{ options: [{ value: 'Cedar Walk', label: 'Cedar Walk' }] }]);
  });
});
