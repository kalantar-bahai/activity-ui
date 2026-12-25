import { useEffect, useEffectEvent, useState } from 'react';
import { useActivityUi } from './context';
import { createSearchSchedule } from './searchSchedule';
import type { FoundPerson, OwnerShown } from './types';

// Searches the cluster's people 250ms after the input settles; only the latest search reports. What the box
// shows, and clears while typing, is the caller's.
export function usePeopleSearch(input: string, owner: OwnerShown, on: {
  // query: the text this answers, trimmed.
  found: (people: FoundPerson[], more: boolean, query: string) => void;
  failed: (message: string) => void;
}) {
  const { client } = useActivityUi();
  const ownerKey = 'nucleus' in owner ? `n:${owner.nucleus}` : `p:${owner.place}`;
  const [schedule] = useState(() => createSearchSchedule(250));

  const search = useEffectEvent(async (query: string, isLatest: () => boolean) => {
    try {
      const { people, more } = await client.searchPeople(owner, query);
      if (isLatest()) on.found(people, more, query);
    } catch (e: unknown) {
      if (isLatest()) on.failed(e instanceof Error ? e.message : String(e));
    }
  });

  useEffect(
    () => schedule(input, (query, isLatest) => { void search(query, isLatest); }),
    [input, ownerKey, schedule],
  );
}
