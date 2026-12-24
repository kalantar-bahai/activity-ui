// The role, age and place words and decisions the person form uses. The rest of nucleus-assistant's people.ts stays there.
import type { AgeCategory } from '../types';

// Also shown for a held address edit (person edit).
export const HELD_TEXT = '⚠️ Not in SRP yet: household differs';

// Display order for known roles, with the label and icon each shows in the card.
export const ROLES: { role: string; label: string; icon: string }[] = [
  { role: 'member', label: 'Member', icon: '👤' },
  { role: 'promoter', label: 'Promoting', icon: '📣' },
  { role: 'protagonist', label: 'Helping Others', icon: '👥' },
  { role: 'accompanier', label: 'Accompanying', icon: '🤝' },
  { role: 'contact', label: 'Contact', icon: '★' },
];

export const AGE_LABELS: Record<AgeCategory, string> = {
  CHILD: 'Child', JUNIOR_YOUTH: 'Junior Youth', YOUTH: 'Youth', ADULT: 'Adult',
};

// The cluster a place is in; a cluster's own place has none, as it is the cluster.
export function placeCluster(place: { name: string; type: string; cluster?: string | null } | null | undefined): string | null {
  return (place?.type === 'CLUSTER' ? place.name : place?.cluster) ?? null;
}

export function roleLabel(role: string): { label: string; icon: string | null } {
  const known = ROLES.find(r => r.role === role);
  return known ? { label: known.label, icon: known.icon } : { label: role, icon: null };
}

// Roles to clear at the nucleus someone is leaving: none if they keep them, else those the caller may change.
export function rolesToClear(held: string[], editable: (role: string) => boolean, keep: boolean): string[] {
  return keep ? [] : held.filter(editable);
}
