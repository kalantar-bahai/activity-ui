// What a roster shows: names, who else there is, and what the "−" says.
import type { ActivityTypeCode, RosterPerson, Roster } from './types';
import { facilitatorWords } from './words';

export function personName(p: Pick<RosterPerson, 'firstName' | 'familyName'>): string {
  return [p.firstName, p.familyName].map(s => (s ?? '').trim()).filter(Boolean).join(' ');
}

export function hiddenText(n: number): string | null {
  if (n <= 0) return null;
  return n === 1 ? "and 1 other you can't see" : `and ${n} others you can't see`;
}

// The lines under the named people: who else there is.
export function othersLines(r: Roster): string[] {
  const lines: string[] = [];
  const hidden = hiddenText(r.others);
  if (hidden) lines.push(hidden);
  if (r.outsideRegion > 0) lines.push(`and ${r.outsideRegion} outside the region`);
  return lines;
}

// The "−" beside a person, for screen readers and as its tooltip.
export function removeLabel(name: string, role: 'facilitator' | 'participant', code: ActivityTypeCode | null | undefined): string {
  return `Remove ${name} (no longer ${role === 'facilitator' ? facilitatorWords(code).doing : 'attending'})`;
}
