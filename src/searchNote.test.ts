import { describe, expect, test } from 'vitest';
import { searchNote } from './searchNote';

// #19 (owner 2026-12-25): nothing showed while waiting or for no match, so it looked as if there were no search.
describe('searchNote', () => {
  test('nothing typed: nothing', () => {
    expect(searchNote('', null, 0, '')).toBe(null);
  });
  test('typed, its answer not in yet (the wait and the request): Searching…', () => {
    expect(searchNote('ada', null, 0, '')).toBe('Searching…');
    expect(searchNote('ada', 'ad', 3, '')).toBe('Searching…');
  });
  test('answered with no one: No one found', () => {
    expect(searchNote('ada', 'ada', 0, '')).toBe('No one found');
  });
  test('answered with people: nothing more', () => {
    expect(searchNote('ada', 'ada', 2, '')).toBe(null);
  });
  test('an error stays as it is, red, with neither line', () => {
    expect(searchNote('ada', null, 0, 'Not allowed')).toBe(null);
    expect(searchNote('ada', 'ada', 0, 'Not allowed')).toBe(null);
  });
});
