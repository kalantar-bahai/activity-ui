import { describe, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PersonDetails } from './types';
import { testUi } from '../testUi';
import { ActivityUiProvider, type ActivityUi } from '../context';

// Modal portals into document.body, which rendering to HTML doesn't have: draw its panel in place.
vi.mock('./Modal', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('./Modal');
  return { ...actual, default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> };
});
import { PersonDetailsEditor } from './PersonDetailsEditor';

// The app's own parts are slots: given, each shows what it was given; left out, nothing.
type EditorProps = React.ComponentProps<typeof PersonDetailsEditor> & { ui?: Partial<ActivityUi> };
const Editor = ({ ui, ...props }: EditorProps) => (
  <ActivityUiProvider value={testUi(ui)}><PersonDetailsEditor {...props} /></ActivityUiProvider>
);
const SLOTS: Partial<ActivityUi> = {
  ArchivedBanner: { Banner: p => <div data-slot="archived">archived banner {String(p.disabled)}</div>, waiting: d => (d as { archive?: unknown }).archive === 'open' },
  Caution: p => <div data-slot="caution">{(p.details as { caution?: { warning: string; reason: string } }).caution?.warning} {(p.details as { caution?: { warning: string; reason: string } }).caution?.reason}{p.readOnly ? ' (read-only)' : ''}</div>,
  RecordLocation: p => <div data-slot="location">location {String(p.canLocate)}</div>,
  Comment: p => <div data-slot="comment">{p.segments.map(g => g.text).join('')}</div>,
};

// Inspect (Q191, coordinator 2026-12-12): every value Edit details holds is shown as real text: nothing hidden, no
// inputs, phones and emails as links, entries open; an empty field isn't shown.
const LONG = '1234 Northwest Example Boulevard, Apartment 56B, Building Seven, Rear Entrance by the Garden';
const details = {
  individual: { id: 'p1', firstName: 'Mira', familyName: 'Testwood', middleNames: null, nickname: null, inSrp: true, place: null, placeSync: null, ageCategory: 'ADULT', household: null },
  firstName: 'Mira', familyName: 'Testwood', sex: 'FEMALE', birthdate: '1990-04-02', birthdateIsEstimated: false,
  estimatedAge: 36, isRegistered: true, registrationDate: null, srpComments: null, checks: null,
  address: LONG, phones: ['555-0142', '555-0143'], emails: ['mira@example.org'], devotionalHost: 'CO_HOST',
  canEdit: true, srp: null, fieldSync: [], addressParts: null, location: null, homeNucleus: { id: 'n1', name: 'Birchfield' },
  items: [
    { definitionId: 'i1', name: 'Speaks Spanish', kind: 'MARKER', value: 'true', values: null, options: [], canEdit: true },
    { definitionId: 'i2', name: 'Favourite song', kind: 'VALUE', value: 'A long value that should wrap on a phone screen', values: null, options: [], canEdit: true },
    { definitionId: 'i3', name: 'Programs', kind: 'PROGRAMS', value: null, values: ['cc', 'jy'], options: [{ key: 'cc', label: "Children's class" }, { key: 'jy', label: 'Junior youth' }], canEdit: true, display: 'CHECKBOXES' },
    { definitionId: 'i4', name: 'Camps', kind: 'ENTRIES', value: null, values: null, options: [{ key: 'camp', label: 'Summer camp' }], canEdit: true,
      entries: [{ year: 2024, program: 'camp', name: 'Lakeside', session: 2, ageCategory: null }] },
  ],
  contacts: [{ id: 'c1', relationship: 'MOTHER', name: 'Ana Testwood', phone: '555-0199', email: 'ana@example.org' }], canEditContacts: true,
  caution: { warning: 'Call first', reason: 'Visits only after the CSO has called ahead, please.', setAt: '2026-12-01', canEdit: true }, canEditCaution: true,
  comment: { segments: [{ text: 'Met at the summer picnic.', definitionId: null }] },
  archivedAt: null, canArchive: false,
} as unknown as PersonDetails;
const html = renderToStaticMarkup(
  <Editor ui={SLOTS} nucleus={null} details={details} inSrp householdSize={2} readOnly onSaved={() => {}} onClose={() => {}} />);

describe('Edit details read-only (Inspect)', () => {
  test('every value is there as text, a long address in full', () => {
    for (const v of ['Mira', 'Testwood', 'Female', '1990-04-02', LONG, 'Birchfield', '555-0142', '555-0143', 'mira@example.org',
      'Co-host', 'Call first', 'Visits only after the CSO has called ahead, please.', 'Speaks Spanish', 'Yes',
      'A long value that should wrap on a phone screen', "Children&#x27;s class, Junior youth", 'Camps', 'Lakeside', '2024',
      'Mother: Ana Testwood', '555-0199', 'ana@example.org', 'Met at the summer picnic.']) {
      expect(html, v).toContain(v);
    }
  });
  test('no inputs, no Save, no add or remove; phones and emails are links', () => {
    expect(html).not.toMatch(/<input|<textarea|<select/);
    expect(html).not.toContain('>Save<');
    expect(html).not.toMatch(/\+ Add|Remove/);
    expect(html).toContain('href="tel:5550142"');
    expect(html).toContain('href="mailto:mira@example.org"');
    expect(html).toContain('>Edit</button>');
  });
  test('an empty field is left out', () => {
    const bare = renderToStaticMarkup(<Editor nucleus={null} readOnly householdSize={0} onSaved={() => {}} onClose={() => {}}
      inSrp details={{ ...details, phones: [], emails: [], contacts: [], devotionalHost: null, items: [], caution: null, comment: null } as unknown as PersonDetails} />);
    for (const label of ['Phones', 'Emails', 'Contacts', 'Hosts devotionals']) expect(bare, label).not.toContain(`>${label}<`);
  });
});

// Q201: someone who may add people only into the neighborhoods their role is on chooses among those alone, starting on
// this page's, with a place required: no other neighborhoods, no localities (even for a class, group or study circle).
describe('Add person, allowed only by neighborhood (Q201)', () => {
  const template = { ...details, individual: { ...details.individual, id: '', inSrp: false }, homeNucleus: null, canMove: true } as unknown as PersonDetails;
  const render = (require?: 'srp') => renderToStaticMarkup(<Editor nucleus="Birchfield" details={template} inSrp={false} householdSize={0}
    onSaved={() => {}} onClose={() => {}}
    create={{ cluster: 'Test Cluster', only: ['Birchfield', 'Alder Row'], startNucleus: 'Birchfield', require, onMade: () => {} }} />);
  test('this one chosen, required', () => {
    const html = render();
    expect(html).toMatch(/<button type="button" id="person-neighborhood"[^>]*aria-haspopup="listbox" aria-expanded="false"[^>]*><span[^>]*>Birchfield<\/span><span aria-hidden="true"[^>]*>▾<\/span><\/button>/);
    expect(html).toContain('Neighborhood *');
  });
  // Opened from no neighborhood, the whole list shows: theirs alone.
  const open = (require?: 'srp') => renderToStaticMarkup(<Editor nucleus={null} details={template} inSrp={false} householdSize={0}
    onSaved={() => {}} onClose={() => {}} create={{ cluster: 'Test Cluster', only: ['Birchfield', 'Alder Row'], require, onMade: () => {} }} />);
  test('only their neighborhoods', () => {
    expect([...open().matchAll(/id="person-neighborhood-o\d+" role="option"[^>]*>([^<]*)</g)].map(m => m[1]).sort()).toEqual(['Alder Row', 'Birchfield']);
  });
  test('no localities for a class, group or study circle', () => {
    expect(open('srp')).toContain('id="person-neighborhood-o0"');
    expect(open('srp')).not.toContain('Localities');
  });
});

// Owner 2026-12-14: only a first name, age, sex and a place are required for SRP; never a family name.
describe('PersonDetailsEditor: no family name required', () => {
  test('Family name is never starred for SRP, unless asked for by name', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('./PersonDetailsEditor.tsx', import.meta.url), 'utf8');
    expect(src).toContain("const markOf = (n: SrpNeed) => (needs?.includes(n) || (needSrp && n !== 'familyName') ? ' *' : '');");
    expect(src).not.toContain('found.familyName ??=');
  });
});

// #486: an unchanged birthdate can be sent again, only for someone SRP holds two birthdates for.
describe('send this date again', () => {
  const render = (over: object, props: object = {}) => renderToStaticMarkup(
    <Editor nucleus={null} details={{ ...details, ...over } as PersonDetails} inSrp householdSize={2} onSaved={() => {}} onClose={() => {}} {...props} />);
  const OFFER = 'This date is right: send it again';
  const refused = { fieldSync: [{ field: 'PHONES', status: 'REFUSED', code: 'BIRTHDATE_MISMATCH', requestedAt: 'x' }] };
  test('offered with the code, or when opened to fix it; not otherwise', () => {
    expect(render(refused)).toContain(OFFER);
    expect(render({}, { fixBirthdate: true })).toContain(OFFER);
    expect(render({})).not.toContain(OFFER);
    expect(render({ ...refused, birthdate: '1990-01-01', birthdateIsEstimated: true })).toContain('This age is right: send it again');
    expect(render({ ...refused, birthdate: null, birthdateIsEstimated: null })).not.toContain('send it again');
    expect(render(refused, { readOnly: true })).not.toContain(OFFER);
  });
});

// The app-only parts are optional slots (activity-ui #4): left out they show nothing; given, each shows where it did.
describe('slots', () => {
  const edit = (ui: Partial<ActivityUi>, create = false) => renderToStaticMarkup(
    <Editor ui={ui} nucleus={null} details={details} inSrp householdSize={0} onSaved={() => {}} onClose={() => {}}
      create={create ? { cluster: 'Test Cluster', onMade: () => {} } : undefined} />);
  test('left out: nothing of them is drawn', () => {
    const h = edit({});
    expect(h).not.toContain('data-slot');
    expect(h).not.toContain('Call first');
    expect(h).not.toContain('Met at the summer picnic.');
  });
  test('given: the banner and caution above First name, the location under Address, the comment after the items', () => {
    const h = edit(SLOTS);
    const at = (t: string) => h.indexOf(t);
    expect(at('data-slot="archived"')).toBeGreaterThan(-1);
    expect(at('data-slot="archived"')).toBeLessThan(at('data-slot="caution"'));
    expect(at('data-slot="caution"')).toBeLessThan(at('>First name'));
    expect(at('>Address')).toBeLessThan(at('data-slot="location"'));
    expect(at('data-slot="location"')).toBeLessThan(at('>Phones'));
    expect(at('Camps')).toBeLessThan(at('data-slot="comment"'));
    expect(h).toContain('Call first Visits only after the CSO has called ahead, please.');
  });
  test('the banner is told the editor is saving state, the caution whether it is Inspect', () => {
    expect(edit(SLOTS)).toContain('archived banner false');
    expect(renderToStaticMarkup(<Editor ui={SLOTS} nucleus={null} details={details} inSrp householdSize={0} readOnly onSaved={() => {}} onClose={() => {}} />)).toContain('(read-only)');
  });
  test('adding someone: no banner and no caution, as they do not exist yet', () => {
    const h = edit(SLOTS, true);
    expect(h).not.toContain('data-slot="archived"');
    expect(h).not.toContain('data-slot="caution"');
    expect(h).toContain('data-slot="location"');
  });
});

// A tutor adding someone (cluster-notebook #628, activity-ui #4): "Where" in place of the neighborhood choices; an
// editor sees no change.
describe('tutor mode (addsAsTutor)', () => {
  const template = (addsAsTutor: boolean) => ({ ...details, individual: { ...details.individual, id: '', inSrp: false }, homeNucleus: null, canMove: true, addsAsTutor }) as unknown as PersonDetails;
  const render = (addsAsTutor: boolean, require?: 'srp') => renderToStaticMarkup(
    <Editor nucleus={null} details={template(addsAsTutor)} inSrp={false} householdSize={0} addressBook={{ streets: [], buildings: [] }} onSaved={() => {}} onClose={() => {}}
      create={{ cluster: 'Test Cluster', require, onMade: () => {} }} />);
  test('a required Where, and no Neighborhood', () => {
    const html = render(true);
    expect(html).toContain('>Where *<');
    expect(html).toContain('id="person-where"');
    expect(html).not.toContain('person-neighborhood');
    expect(html).not.toContain('>Neighborhood');
    // The places are still loading in a static render: the type-to-find box says Loading… and is off (#13).
    expect(html).toMatch(/<input type="search" id="person-where" role="combobox"[^>]*disabled=""[^>]*placeholder="Loading…"/);
  });
  test('an editor still gets the Neighborhood and no Where', () => {
    const html = render(false);
    expect(html).toContain('id="person-neighborhood"');
    expect(html).not.toContain('person-where');
  });
});

// #11: every control in the person form is at least 44px high with a 16px font, as the search box is (#8).
describe('touch targets in the Add person form', () => {
  const template = (addsAsTutor: boolean) => ({ ...details, individual: { ...details.individual, id: '', inSrp: false }, homeNucleus: null, canMove: true, addsAsTutor }) as unknown as PersonDetails;
  const html = (addsAsTutor: boolean) => renderToStaticMarkup(
    <Editor nucleus={null} details={template(addsAsTutor)} inSrp={false} householdSize={0} addressBook={{ streets: [], buildings: [] }} onSaved={() => {}} onClose={() => {}}
      create={{ cluster: 'Test Cluster', onMade: () => {} }} />);
  // Every text box, drop-down and button; check boxes and radio buttons are drawn inside their own 44px labels.
  const controls = (h: string) => (h.match(/<(?:input|select|button)\b[^>]*>/g) ?? []).filter(t => !/type="(?:radio|checkbox)"/.test(t));
  for (const [who, tutor] of [['an editor', false], ['a tutor', true]] as const) {
    test(`${who}: every control is 44px high and 16px`, () => {
      const found = controls(html(tutor));
      // First and family name, the Where or Neighborhood choice, Birthdate / Estimated age, Close, Cancel and Save, at least.
      expect(found.length).toBeGreaterThan(8);
      for (const tag of found) {
        expect(tag, tag).toMatch(/min-height:(4[4-9]|[5-9]\d)px/);
        expect(tag, tag).toMatch(/font-size:16px/);
      }
    });
  }
});
