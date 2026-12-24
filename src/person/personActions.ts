import type { PersonDetails } from './types';

// Where Move / Add to a nucleus offers to take them (Q191): the Neighborhoods (each has a place of its own) in their
// cluster, by name, without the one they are at. The server decides each move (canMove is only "somewhere").
export function moveChoices(rows: { nucleus: string; nucleusType: string; cluster: string }[], cluster: string, current: string | null): string[] {
  return rows.filter(r => r.cluster === cluster && r.nucleusType === 'Neighborhood' && r.nucleus !== current)
    .map(r => r.nucleus).sort((a, b) => a.localeCompare(b));
}

// Edit details' Neighborhood (Q191 part C). chosen is what the user picked, null until they pick; the drop-down shows
// where they are otherwise, so a re-read that moves them changes what is shown, never what is saved. moveTo is set
// only for a pick other than where they are (coordinator's review of #396).
export function neighborhoodChoice(chosen: string | null, current: string | null): { value: string; moveTo: string | null } {
  const value = chosen || current || '';
  return { value, moveTo: chosen && chosen !== current ? chosen : null };
}

// Ask what we hold about an address only when it's new, or when they're in no nucleus yet: opening Edit asks nothing.
export function askAddressNucleus(typed: string, saved: string, current: string | null): boolean {
  const t = typed.trim();
  return t !== '' && (t !== saved.trim() || current === null);
}

// A suggestion belongs to the address it was asked for: shown only while that's what is typed.
export function shownSuggestion(s: { address: string; nucleus: string | null } | null, typed: string): string | null {
  return s && s.address === typed.trim() ? s.nucleus : null;
}

// Their roles at a nucleus and the ones the user may change (PersonDetails.rolesAt, cluster-notebook #435).
export function rolesHeldAt(d: Pick<PersonDetails, 'rolesAt'> | null | undefined, nucleus: string | null): { roles: string[]; changeable: string[] } {
  const at = nucleus ? d?.rolesAt?.find(r => r.nucleus.name === nucleus) : undefined;
  return { roles: at?.roles ?? [], changeable: at?.changeable ?? [] };
}
