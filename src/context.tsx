'use client';

import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import type { ActivityTypeCode, FoundPerson, OwnerShown, StudyItem } from './types';

// Every server call the screens make. Each app implements it against its own server routes; the package never
// fetches by itself. A refused or failed call rejects with an Error whose message the screen shows.
export interface ActivityClient {
  // The grades, texts or books an activity of this type can study, where it is started.
  studyItems(owner: OwnerShown, code: ActivityTypeCode): Promise<StudyItem[]>;
  // Everyone placed in the page's cluster whose name matches. more: there are more than were sent; keep typing.
  searchPeople(owner: OwnerShown, query: string): Promise<{ people: FoundPerson[]; more: boolean }>;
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
