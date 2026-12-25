import { describe, expect, test } from 'vitest';
import { searchByName } from './searchByName';

// nucleus-assistant's home search rule (owner 2026-11-28), kept here so both apps match (#13, owner 2026-12-25).
describe('searchByName', () => {
  const names = ['West Alder', 'alder', 'Birch', 'Élan Park'];
  test('the name contains the text, in any case, sorted by name', () => {
    expect(searchByName(names, ' ALDER ', n => n)).toEqual(['alder', 'West Alder']);
  });
  test('a blank text matches nothing', () => {
    expect(searchByName(names, '  ', n => n)).toEqual([]);
  });
  test('no accent folding, as on the home page', () => {
    expect(searchByName(names, 'elan', n => n)).toEqual([]);
    expect(searchByName(names, 'élan', n => n)).toEqual(['Élan Park']);
  });
});
