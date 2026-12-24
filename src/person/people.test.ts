import { describe, expect, test } from 'vitest';
import { placeCluster, roleLabel, rolesToClear } from './people';

describe('roleLabel', () => {
  test.each([
    ['promoter', 'Promoting', '📣'],
    ['protagonist', 'Helping Others', '👥'],
    ['accompanier', 'Accompanying', '🤝'],
    ['contact', 'Contact', '★'],
  ])('%s → %s', (role, label, icon) => {
    expect(roleLabel(role)).toEqual({ label, icon });
  });
  test('an unknown role is a plain badge with its own name', () => {
    expect(roleLabel('cso')).toEqual({ label: 'cso', icon: null });
  });
});


// Someone added by hand with no neighborhood sits at the cluster itself, a place with no cluster of its own.
describe('placeCluster', () => {
  test('is the place’s cluster, or the place when it is one', () => {
    expect(placeCluster({ name: 'Birchfield', type: 'SETTING', cluster: 'Test Cluster' })).toBe('Test Cluster');
    expect(placeCluster({ name: 'Test Cluster', type: 'CLUSTER', cluster: null })).toBe('Test Cluster');
  });
  test('is null with no place, or none known', () => {
    expect([placeCluster(null), placeCluster(undefined), placeCluster({ name: 'Birchfield', type: 'SETTING', cluster: null })]).toEqual([null, null, null]);
  });
});

describe('rolesToClear', () => {
  const editable = (r: string) => r === 'promoter';
  test('clears the editable roles held unless kept', () => {
    expect(rolesToClear(['promoter', 'accompanier'], editable, false)).toEqual(['promoter']);
    expect(rolesToClear(['promoter', 'accompanier'], editable, true)).toEqual([]);
    expect(rolesToClear([], editable, false)).toEqual([]);
  });
});
