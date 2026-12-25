import { describe, expect, test } from 'vitest';
import { findRows, flatOptions, indexOfValue, nextActive } from './findOptions';

const groups = [
  { label: 'Nuclei', options: [{ value: 'nucleus:Alder', label: 'Alder' }, { value: 'nucleus:Élan Park', label: 'Élan Park' }, { value: 'nucleus:West Alder', label: 'West Alder' }] },
  { label: 'Localities', options: [{ value: 'locality:l1', label: 'Sampleton' }, { value: 'locality:l2', label: 'Alderton' }] },
];

// #13 (owner 2026-12-25): find in the long start-a-circle lists, matching as nucleus-assistant's home search does.
describe('findRows', () => {
  test('before typing, the whole list in its groups, so someone can browse', () => {
    expect(findRows(groups, '')).toEqual(groups);
    expect(findRows(groups, '   ')).toEqual(groups);
  });
  test('the home search rule: contains, any case; the groups stay, empty ones go', () => {
    expect(findRows(groups, 'SAMPLE')).toEqual([{ label: 'Localities', options: [{ value: 'locality:l1', label: 'Sampleton' }] }]);
    expect(findRows(groups, 'elan')).toEqual([]);
  });
  test('in each group, sorted by name', () => {
    expect(findRows(groups, 'a').map(g => g.options.map(o => o.label))).toEqual([['Alder', 'Élan Park', 'West Alder'], ['Alderton', 'Sampleton']]);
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

// #29: opening the list on a choice highlights it (✓, in view).
describe('indexOfValue', () => {
  test('the row holding the value, else the first', () => {
    const rows = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
    expect(indexOfValue(rows, 'b')).toBe(1);
    expect(indexOfValue(rows, 'z')).toBe(0);
    expect(indexOfValue([], 'z')).toBe(0);
  });
});
