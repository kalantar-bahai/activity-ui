import type { ActivityClient } from '../context';
import type { FoundPerson, OwnerShown } from '../types';
import type { Match } from './types';

// "Already here?": people the typed name may already be. An editor asks Home's search; a tutor (addsAsTutor) asks the
// search the tutor's own page uses, at the page the form was opened from (`at`). A tutor with no page asked from
// gets none: there is no place to search in (activity-ui #4).
export function findMatches(client: Pick<ActivityClient, 'findPeople' | 'searchPeople'>, tutor: boolean, at: OwnerShown | null, query: string): Promise<Match[]> {
  if (!tutor) return client.findPeople(query);
  if (!at) return Promise.resolve([]);
  return client.searchPeople(at, query).then(r => r.people.map(matchOf));
}

const matchOf = (p: FoundPerson): Match => ({ id: p.id, name: p.name, where: p.place, inSrp: p.inSrp, nucleus: p.homeNucleus });
