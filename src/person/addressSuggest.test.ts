import { describe, expect, it } from 'vitest';
import { suggestAddresses } from './addressSuggest';

// Made-up neighbourhood.
const named = (...names: string[]) => names.map(name => ({ name, key: name.toLowerCase() }));
const book = {
  streets: named('Elm Street', 'South Elm Street', 'Example Lane', 'Maple Court Drive', 'Oak Avenue'),
  buildings: named('Elm Apartments', 'Maple Towers'),
};

describe('suggestAddresses', () => {
  it('keeps the house number and completes the street', () => {
    expect(suggestAddresses(book, '12 el')).toEqual(['12 Elm Street', '12 Elm Apartments', '12 South Elm Street']);
  });
  it('matches the start of any word, ignoring case, starts of the name first', () => {
    expect(suggestAddresses(book, 'ELM')).toEqual(['Elm Street', 'Elm Apartments', 'South Elm Street']);
    expect(suggestAddresses(book, 'court')).toEqual(['Maple Court Drive']);
  });
  it('matches several words in order', () => {
    expect(suggestAddresses(book, '4 south el')).toEqual(['4 South Elm Street']);
    expect(suggestAddresses(book, 'elm south')).toEqual([]);
  });
  it('offers nothing for a number alone, an empty box, or what is already typed in full', () => {
    expect(suggestAddresses(book, '12 ')).toEqual([]);
    expect(suggestAddresses(book, '  ')).toEqual([]);
    expect(suggestAddresses(book, '12 Elm Street')).toEqual([]);
  });
  it('keeps a number with a letter or a dash, and stops after the street', () => {
    expect(suggestAddresses(book, '12B oak')).toEqual(['12B Oak Avenue']);
    expect(suggestAddresses(book, '10-12 oak')).toEqual(['10-12 Oak Avenue']);
    expect(suggestAddresses(book, '12 Oak Avenue Apt 3')).toEqual([]);
  });
  it('caps the list', () => {
    expect(suggestAddresses(book, 'e', 2)).toHaveLength(2);
  });
  it('is fast enough to run on every keystroke', () => {
    const big = { streets: named(...Array.from({ length: 1000 }, (_, i) => `Street ${i} Example Road`)), buildings: [] };
    const start = performance.now();
    for (let i = 0; i < 20; i++) suggestAddresses(big, '7 street 9');
    expect((performance.now() - start) / 20).toBeLessThan(5);
  });
});

// #54 (CodeQL js/polynomial-redos): a house number, a long run of spaces, then line breaks, returns at once.
describe('long typed text', () => {
  const book = { streets: named('Elm Street'), buildings: [] };
  it('runs quickly on adversarial input', () => {
    const typed = '9' + ' '.repeat(25_000) + '\na\nb';
    const t = performance.now();
    suggestAddresses(book, typed);
    expect(performance.now() - t).toBeLessThan(50);
  });
  it('a number with a name still splits as before', () => {
    expect(suggestAddresses(book, '12 el')).toEqual(['12 Elm Street']);
  });
});
