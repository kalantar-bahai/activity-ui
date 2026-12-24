// The cluster-notebook shapes the screens read. Each app's client returns them as cluster-notebook sends them.

export type ActivityTypeCode = 'cc' | 'jyg' | 'sc';
export type ActivityRole = 'FACILITATOR' | 'PARTICIPANT';

// A grade, text or book, in SRP's order. Its `name` is what a change names it by.
export type StudyItem = { name: string; shortName: string | null; title: string | null; sequence: number | null };

// Whose page an activity screen is on: a nucleus's, by name, or a locality's or cluster's, by id.
export type OwnerShown = { nucleus: string } | { place: string; name: string; cluster: string };
