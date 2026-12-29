import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DeleteZone, deleteConfirmed, deleteCountLine, deleteZoneCount } from './DeleteZone';

// #60: a shared, confirmed delete section (an activity page's first).
describe('deleteCountLine', () => {
  test('each part left out when zero, and singular for one', () => {
    expect(deleteCountLine({ gatherings: 2, notes: 3 })).toBe('2 gatherings and 3 notes go with it');
    expect(deleteCountLine({ gatherings: 1, notes: 1 })).toBe('1 gathering and 1 note go with it');
    expect(deleteCountLine({ gatherings: 0, notes: 2 })).toBe('2 notes go with it');
    expect(deleteCountLine({ gatherings: 4 })).toBe('4 gatherings go with it');
    expect(deleteCountLine({ gatherings: 0, notes: 0 })).toBeNull();
    expect(deleteCountLine(undefined)).toBeNull();
  });
});

// cluster-notebook's Activity.deleteImpact (#762): notes are the gatherings' notes and the tutor notes (null while kept).
describe('deleteZoneCount', () => {
  test('gatherings, and every note that goes', () => {
    expect(deleteZoneCount({ gatherings: 3, gatheringNotes: 2, tutorNotes: 1 })).toEqual({ gatherings: 3, notes: 3 });
    expect(deleteZoneCount({ gatherings: 3, gatheringNotes: 2, tutorNotes: null })).toEqual({ gatherings: 3, notes: 2 });
    expect(deleteZoneCount(null)).toBeUndefined();
  });
});

describe('deleteConfirmed', () => {
  test('only the name itself, spaces round it aside', () => {
    expect(deleteConfirmed('Book 1, Alder', 'Book 1, Alder')).toBe(true);
    expect(deleteConfirmed('  Book 1, Alder ', 'Book 1, Alder')).toBe(true);
    expect(deleteConfirmed('book 1, alder', 'Book 1, Alder')).toBe(false);
    expect(deleteConfirmed('Book 1', 'Book 1, Alder')).toBe(false);
    expect(deleteConfirmed('', '')).toBe(false);
  });
});

describe('DeleteZone', () => {
  const props = { name: 'Book 1, Alder', notice: 'This deletes the study circle here and in SRP.', buttonLabel: 'Delete study circle', onDelete: () => {} };
  test('closed by default: only its 44px header', () => {
    const html = renderToStaticMarkup(<DeleteZone {...props} count={{ gatherings: 2 }} />);
    expect(html).toMatch(/<button type="button" aria-expanded="false"[^>]*min-height:44px/);
    expect(html).toContain('Danger Zone');
    expect(html).not.toContain('This deletes');
    expect(html).not.toContain('Delete study circle');
  });
  test('open: the notice, what goes with it, the name to type, and the red button off until it matches', () => {
    const html = renderToStaticMarkup(<DeleteZone {...props} count={{ gatherings: 2, notes: 0 }} defaultOpen />);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('This deletes the study circle here and in SRP.');
    expect(html).toContain('2 gatherings go with it');
    expect(html).toContain('Type “Book 1, Alder” to confirm');
    expect(html).toMatch(/<input type="text"[^>]*min-height:44px/);
    expect(html).toMatch(/<button type="button" disabled=""[^>]*min-height:44px[^>]*>Delete study circle<\/button>/);
  });
  // #66: the arrow before the title, as the apps' cards draw it (▶ closed, ▼ open).
  test('the arrow on the left, as the apps\' cards', () => {
    expect(renderToStaticMarkup(<DeleteZone {...props} />)).toMatch(/aria-expanded="false"[^>]*><span aria-hidden="true"[^>]*>▶<\/span>Danger Zone<\/button>/);
    expect(renderToStaticMarkup(<DeleteZone {...props} defaultOpen />)).toMatch(/aria-expanded="true"[^>]*><span aria-hidden="true"[^>]*>▼<\/span>Danger Zone<\/button>/);
  });
  test('no count line when nothing goes with it', () => {
    expect(renderToStaticMarkup(<DeleteZone {...props} defaultOpen />)).not.toContain('go with it');
  });
  test('busy and error', () => {
    const html = renderToStaticMarkup(<DeleteZone {...props} busy error="It couldn't be deleted." defaultOpen />);
    expect(html).toContain('>Deleting…</button>');
    expect(html).toContain('<div role="alert"');
    expect(html).toContain("It couldn&#x27;t be deleted.");
  });
});
