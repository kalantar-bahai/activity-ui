import { describe, expect, test } from 'vitest';
import type { PersonDetails } from './types';
import { askAddressNucleus, moveChoices, neighborhoodChoice, rolesHeldAt, shownSuggestion } from './personActions';

describe('moveChoices', () => {
  const row = (nucleus: string, nucleusType: string, cluster = 'Test Cluster') => ({ nucleus, nucleusType, cluster });
  test('the Neighborhoods in their cluster, by name, leaving out where they are', () => {
    expect(moveChoices([row('Maple Court', 'Neighborhood'), row('Birchfield', 'Neighborhood'), row('Example Network', 'Network'),
      row('Cedar Walk', 'Neighborhood', 'Other Cluster'), row('Cedar Hollow', 'Neighborhood')], 'Test Cluster', 'Birchfield'))
      .toEqual(['Cedar Hollow', 'Maple Court']);
  });
});

// Edit details' Neighborhood (coordinator's review of #396): nothing moves unless the user picked.
describe('neighborhoodChoice', () => {
  test('nothing chosen: shows where they are, no move, even after a re-read moves them elsewhere', () => {
    expect(neighborhoodChoice(null, 'Maple Court')).toEqual({ value: 'Maple Court', moveTo: null });
    expect(neighborhoodChoice(null, 'Cedar Walk')).toEqual({ value: 'Cedar Walk', moveTo: null });
    expect(neighborhoodChoice(null, null)).toEqual({ value: '', moveTo: null });
  });
  test('a different one chosen: moves there; the same one or none: no move', () => {
    expect(neighborhoodChoice('Cedar Walk', 'Maple Court')).toEqual({ value: 'Cedar Walk', moveTo: 'Cedar Walk' });
    expect(neighborhoodChoice('Cedar Walk', 'Cedar Walk')).toEqual({ value: 'Cedar Walk', moveTo: null });
    expect(neighborhoodChoice('', 'Maple Court')).toEqual({ value: 'Maple Court', moveTo: null });
    expect(neighborhoodChoice('Birch Row', null)).toEqual({ value: 'Birch Row', moveTo: 'Birch Row' });
  });
});

describe('address suggestion', () => {
  test('asked only for an address that differs from the saved one, or for someone in no nucleus', () => {
    expect(askAddressNucleus('10 Example Lane', '10 Example Lane', 'Maple Court')).toBe(false);
    expect(askAddressNucleus('12 Example Lane', '10 Example Lane', 'Maple Court')).toBe(true);
    expect(askAddressNucleus('10 Example Lane', '10 Example Lane', null)).toBe(true);
    expect(askAddressNucleus('  ', '10 Example Lane', null)).toBe(false);
  });
  test('shown only while its address is what is typed', () => {
    const s = { address: '12 Example Lane', nucleus: 'Cedar Walk' };
    expect(shownSuggestion(s, '12 Example Lane')).toBe('Cedar Walk');
    expect(shownSuggestion(s, ' 12 Example Lane ')).toBe('Cedar Walk');
    expect(shownSuggestion(s, '12 Example La')).toBeNull();
    expect(shownSuggestion(s, '')).toBeNull();
    expect(shownSuggestion(null, '12 Example Lane')).toBeNull();
  });
});

describe('rolesHeldAt', () => {
  const d = {
    rolesAt: [{ nucleus: { id: 'n1', name: 'Maple Court' }, roles: ['accompanier', 'promoter'], changeable: ['promoter'] }],
  } as unknown as PersonDetails;
  test('roles and the ones the user may change; none where they hold none', () => {
    expect(rolesHeldAt(d, 'Maple Court')).toEqual({ roles: ['accompanier', 'promoter'], changeable: ['promoter'] });
    expect(rolesHeldAt(d, 'Cedar Walk')).toEqual({ roles: [], changeable: [] });
    expect(rolesHeldAt(undefined, 'Maple Court')).toEqual({ roles: [], changeable: [] });
    expect(rolesHeldAt(d, null)).toEqual({ roles: [], changeable: [] });
  });
});
