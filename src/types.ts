// The cluster-notebook shapes the screens read. Each app's client returns them as cluster-notebook sends them.

export type ActivityTypeCode = 'cc' | 'jyg' | 'sc';
export type ActivityRole = 'FACILITATOR' | 'PARTICIPANT';

// A grade, text or book, in SRP's order. Its `name` is what a change names it by.
export type StudyItem = { name: string; shortName: string | null; title: string | null; sequence: number | null };

// Whose page an activity screen is on: a nucleus's, by name, or a locality's or cluster's, by id.
export type OwnerShown = { nucleus: string } | { place: string; name: string; cluster: string };

export type AgeCategory = 'CHILD' | 'JUNIOR_YOUTH' | 'YOUTH' | 'ADULT';

// One person on a roster. individualId is null for someone SRP lists whom we hold no record of. `current` is false
// once they stopped coming (null: read as current). canRemove: cluster-notebook says this caller may take them off
// (cn #626); the "−" shows only when it is true. canMarkCurrent: this caller may change `current` on a finished
// activity (cn #767, ENDED_CURRENT).
export type RosterPerson = {
  individualId: string | null;
  firstName: string | null;
  familyName: string | null;
  coFacilitator: boolean | null;
  completed: boolean | null;
  current: boolean | null;
  archivedAt?: string | null;
  inSrp?: boolean;
  possibleMatch?: boolean;
  canRemove?: boolean;
  canMarkCurrent?: boolean;
  // Confirmed with cluster-notebook 2026-12-30 (#782/#783): this caller may delete them, added by mistake
  // (deletePersonFromActivity), on an open activity's roster or its current item's, when changeKinds has DELETE_PERSON.
  canDelete?: boolean;
};

// The named people, then how many more there are that the caller can't see, or outside the region.
export type Roster = { people: RosterPerson[]; others: number; outsideRegion: number; total: number };

// A person found by the search. place: where they are placed, as a path. homeNucleus: their neighbourhood, if any.
// ageCategory and address only where cluster-notebook sends them (a tutor gets no address). made: just made with the
// add-person form, not found. household: as cluster-notebook sends it, for an app that reads it.
export type FoundPerson = {
  id: string; name: string; place: string; homeNucleus: string | null; inSrp: boolean;
  ageCategory?: AgeCategory | null; address?: string | null; household?: unknown; made?: boolean;
};
