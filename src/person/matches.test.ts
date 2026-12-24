import { describe, expect, test, vi } from 'vitest';
import { findMatches } from './matches';

describe('findMatches', () => {
  const found = { id: 'p1', name: 'Ada Example', place: 'Test Cluster › Maple Court', homeNucleus: 'Maple Court', inSrp: true };
  const client = () => ({
    findPeople: vi.fn(async () => [{ id: 'h1', name: 'Ben Example', where: 'Birchfield', inSrp: false, nucleus: 'Birchfield' }]),
    searchPeople: vi.fn(async () => ({ people: [found], more: false })),
  });
  test('an editor asks Home\'s search', async () => {
    const c = client();
    expect(await findMatches(c, false, { nucleus: 'Birchfield' }, 'Ben')).toEqual([{ id: 'h1', name: 'Ben Example', where: 'Birchfield', inSrp: false, nucleus: 'Birchfield' }]);
    expect(c.findPeople).toHaveBeenCalledWith('Ben');
    expect(c.searchPeople).not.toHaveBeenCalled();
  });
  test('a tutor asks the search of the page the form was opened from', async () => {
    const c = client();
    const at = { place: 'loc1', name: 'Maple', cluster: 'Test Cluster' };
    expect(await findMatches(c, true, at, 'Ada')).toEqual([{ id: 'p1', name: 'Ada Example', where: 'Test Cluster › Maple Court', inSrp: true, nucleus: 'Maple Court' }]);
    expect(c.searchPeople).toHaveBeenCalledWith(at, 'Ada');
    expect(c.findPeople).not.toHaveBeenCalled();
  });
  test('a tutor with no page to search in gets none, and nothing is asked', async () => {
    const c = client();
    expect(await findMatches(c, true, null, 'Ada')).toEqual([]);
    expect(c.findPeople).not.toHaveBeenCalled();
    expect(c.searchPeople).not.toHaveBeenCalled();
  });
});
