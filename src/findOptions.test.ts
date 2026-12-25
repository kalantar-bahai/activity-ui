import { describe, expect, test } from 'vitest';
import { findRows, flatOptions, nextActive } from './findOptions';

const groups = [
  { label: 'Nuclei', options: [{ value: 'nucleus:Alder', label: 'Alder' }, { value: 'nucleus:Élan Park', label: 'Élan Park' }, { value: 'nucleus:West Alder', label: 'West Alder' }] },
  { label: 'Localities', options: [{ value: 'locality:l1', label: 'Sampleton' }, { value: 'locality:l2', label: 'Alderton' }] },
];

// #13 (owner 2026-12-25): type to find in the long start-a-circle lists, as TagPicker does.
describe('findRows', () => {
  test('before typing, the whole list in its groups, so someone can browse', () => {
    expect(findRows(groups, '')).toEqual(groups);
    expect(findRows(groups, '   ')).toEqual(groups);
  });
  test('matching ignores case and accents; the groups stay, empty ones go', () => {
    expect(findRows(groups, 'elan')).toEqual([{ label: 'Nuclei', options: [{ value: 'nucleus:Élan Park', label: 'Élan Park' }] }]);
    expect(findRows(groups, 'SAMPLE')).toEqual([{ label: 'Localities', options: [{ value: 'locality:l1', label: 'Sampleton' }] }]);
  });
  test('in each group, names starting with the text come first, then those containing it', () => {
    expect(findRows(groups, 'alder').map(g => g.options.map(o => o.label))).toEqual([['Alder', 'West Alder'], ['Alderton']]);
  });
  test('a book matches on its name or its title', () => {
    const books = [{ options: [{ value: 'Book 1', label: 'Book 1 · Reflections on the Life of the Spirit' }, { value: 'Book 2', label: 'Book 2 · Arising to Serve' }] }];
    expect(flatOptions(findRows(books, 'arising')).map(o => o.value)).toEqual(['Book 2']);
    expect(flatOptions(findRows(books, 'book 1')).map(o => o.value)).toEqual(['Book 1']);
  });
  test('nothing matches: no rows', () => {
    expect(findRows(groups, 'zzz')).toEqual([]);
  });
});

describe('nextActive', () => {
  test('arrows move through the rows and wrap, as in TagPicker', () => {
    expect(nextActive(0, 'ArrowDown', 3)).toBe(1);
    expect(nextActive(2, 'ArrowDown', 3)).toBe(0);
    expect(nextActive(0, 'ArrowUp', 3)).toBe(2);
    expect(nextActive(0, 'ArrowDown', 0)).toBe(0);
  });
});
