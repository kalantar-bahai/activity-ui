import { describe, expect, test } from 'vitest';
import { hiddenText, othersLines, personName, removeLabel } from './roster';
import type { Roster } from './types';

const roster = (names: string[], others = 0, outsideRegion = 0): Roster => ({
  people: names.map((n, i) => {
    const [firstName, ...rest] = n.split(' ');
    return { individualId: `p${i}`, firstName, familyName: rest.join(' ') || null, coFacilitator: null, completed: null, current: true };
  }),
  others, outsideRegion, total: names.length + others + outsideRegion,
});

describe('roster lines', () => {
  test('a full name from its parts, skipping what is missing', () => {
    expect(personName(roster(['Ada Example']).people[0])).toBe('Ada Example');
    expect(personName({ firstName: 'Ada', familyName: null })).toBe('Ada');
    expect(personName({ firstName: ' ', familyName: null })).toBe('');
  });
  test('says who else there is, if anyone', () => {
    expect(hiddenText(0)).toBeNull();
    expect(othersLines(roster(['A']))).toEqual([]);
    expect(othersLines(roster([], 1))).toEqual(["and 1 other you can't see"]);
    expect(othersLines(roster(['A'], 2, 1))).toEqual(["and 2 others you can't see", 'and 1 outside the region']);
  });
});

describe('removeLabel', () => {
  test('says what the − does, by type', () => {
    expect(removeLabel('Cara Example', 'participant', 'sc')).toBe('Remove Cara Example (no longer attending)');
    expect(removeLabel('Ada Example', 'facilitator', 'cc')).toBe('Remove Ada Example (no longer teaching)');
    expect(removeLabel('Ada Example', 'facilitator', 'sc')).toBe('Remove Ada Example (no longer tutoring)');
    expect(removeLabel('Ada Example', 'facilitator', 'jyg')).toBe('Remove Ada Example (no longer animating)');
  });
});
