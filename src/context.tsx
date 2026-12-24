'use client';

import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import type { ActivityTypeCode, FoundPerson, OwnerShown, StudyItem } from './types';
import type { EntryChoice } from './person/itemEntries';
import type { PersonDetailsPatch } from './person/personEdit';
import type { PersonDetails, PersonDetailsAnswer, Match } from './person/types';

// Every server call the screens make. Each app implements it against its own server routes; the package never
// fetches by itself. A refused or failed call rejects with an Error whose message the screen shows.
export interface ActivityClient {
  // The grades, texts or books an activity of this type can study, where it is started.
  studyItems(owner: OwnerShown, code: ActivityTypeCode): Promise<StudyItem[]>;
  // Everyone placed in the page's cluster whose name matches. more: there are more than were sent; keep typing.
  searchPeople(owner: OwnerShown, query: string): Promise<{ people: FoundPerson[]; more: boolean }>;

  // The person editor's calls (activity-ui #4), the same arguments, results and errors as nucleus-assistant's.
  // One person's details; nucleus null: Home's search, where the server decides who may read them. Never rejects: a
  // failure is the answer's status 'error'.
  personDetails(nucleus: string | null, personId: string): Promise<PersonDetailsAnswer>;
  // One call saves the changed fields, and moves them to moveTo (a nucleus) when given. Rejects with a SaveError:
  // 'offline' when nothing was sent, 'unconfirmed' when no answer came back, 'refused' with the server's words.
  saveDetails(nucleus: string | null, personId: string, patch: PersonDetailsPatch, moveTo: string | null): Promise<PersonDetails>;
  // The form for someone not made yet in a cluster.
  newPersonTemplate(cluster: string): Promise<PersonDetails>;
  // Makes the person, all or nothing. place: the Neighborhood drop-down's value, a nucleus or a locality. Rejects with a
  // SaveError, as saveDetails does.
  createPerson(cluster: string, patch: PersonDetailsPatch, place: string | null): Promise<PersonDetails>;
  // The Neighborhoods someone can be moved to in their cluster, without `current`.
  moveChoices(cluster: string, current: string | null): Promise<string[]>;
  // The nucleus an address typed for this person (or, for someone not made yet, in this cluster) belongs to; null when
  // it can't tell or the question fails.
  addressNucleus(who: { individualId: string } | { cluster: string }, address: string): Promise<string | null>;
  // The cluster's localities, offered under the neighborhoods.
  localities(cluster: string): Promise<{ id: string; name: string }[]>;
  // Quick fill for an item of entries by year; null when it can't be had (the entry is then typed in).
  entryYears(definitionId: string): Promise<number[] | null>;
  entryChoices(definitionId: string, year: number): Promise<EntryChoice[] | null>;
  // Home's search for people a name may already be ("Already here?"). Rejects when it fails.
  findPeople(query: string): Promise<Match[]>;
  // Sets one person on or off a role's list at a nucleus.
  writeRole(nucleus: string, role: string, personId: string, on: boolean): Promise<void>;
}

// One full-page screen of the app: its header (← Back, the title, the `meta` line under it, such as "Step 2 of 4") and
// the card the content sits in.
// `stay` is asked before leaving by the header's own buttons (true: stay).
export type ScreenProps = {
  title: string; onBack: () => void; backLabel: string; stay: () => boolean; meta?: string; children: ReactNode;
};

// A person's name as the app shows it everywhere (in nucleus-assistant: the SRP dot, the Archived tag, "possible
// match"). Screens add only what is theirs after it.
export type PersonNameProps = { name: string; inSrp: boolean; archived?: boolean; possibleMatch?: boolean };

// One search result as the app shows people in its pickers: the name and, under it, the address or the place. note
// follows the name (e.g. "(hidden here)").
export type PersonLineProps = { person: FoundPerson; note?: string };

// "Add “name”…" under the search results: the app's add-person form, which picks the person once made or found
// (activity-ui #4 moves the form here). require 'srp' asks for what SRP needs.
export type AddNewProps = { name: string; owner: OwnerShown; require?: 'srp'; onPicked: (p: FoundPerson) => void };

export type ActivityUi = {
  client: ActivityClient;
  Screen: ComponentType<ScreenProps>;
  PersonName: ComponentType<PersonNameProps>;
  PersonLine: ComponentType<PersonLineProps>;
  AddNew: ComponentType<AddNewProps>;
};

const Context = createContext<ActivityUi | null>(null);

// Put once around the app's pages that show activity screens.
export function ActivityUiProvider({ value, children }: { value: ActivityUi; children: ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useActivityUi(): ActivityUi {
  const ui = useContext(Context);
  if (!ui) throw new Error('Activity screens need an ActivityUiProvider around them.');
  return ui;
}
