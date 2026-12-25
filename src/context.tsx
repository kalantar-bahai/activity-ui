'use client';

import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import type { PersonSrpActivities } from './history/srpCheck';
import type { ActivityTypeCode, FoundPerson, OwnerShown, StudyItem } from './types';
import type { EntryChoice } from './person/itemEntries';
import type { PersonDetailsPatch } from './person/personEdit';
import type { PersonDetails, PersonDetailsAnswer, Match, StudyPlace } from './person/types';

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
  // Where a tutor may add someone, across every cluster they tutor in (the form offers those in its own cluster).
  circleCreatePlaces(): Promise<StudyPlace[]>;
  // Sets one person on or off a role's list at a nucleus.
  writeRole(nucleus: string, role: string, personId: string, on: boolean): Promise<void>;
  // A person's SRP check (activity-ui #31), for SrpCheckStatus. check asks for one (or returns the one already asked
  // for); read only reads the latest, for polling. Neither rejects: a failure is the answer's error, in the app's words.
  // Left out, SrpCheckStatus shows nothing.
  srpActivities?: {
    check(individualId: string): Promise<SrpCheckAnswer>;
    read(individualId: string): Promise<SrpCheckAnswer>;
  };
}
export type SrpCheckAnswer = { s: PersonSrpActivities | null; error: string | null };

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

// The person editor's app-only parts, each an optional slot of ActivityUi: left out, it shows nothing and changes
// nothing.
// Above the fields, not when adding: whether they are archived, and its request under way.
export type ArchivedBannerProps = { details: PersonDetails; disabled: boolean; onChanged: (next: PersonDetails) => void };
// Not when adding: the caution. readOnly: Inspect.
export type CautionProps = { nucleus: string | null; details: PersonDetails; disabled: boolean; readOnly: boolean; onChanged: (next: PersonDetails) => void };
// Under Address: "Record location here". canLocate: the address as saved is on a street or building that can take one,
// and it is the one typed. It is drawn even when it cannot, so an error it showed stays.
export type RecordLocationProps = { nucleus: string | null; details: PersonDetails; canLocate: boolean; disabled: boolean; onRecorded: (next: PersonDetails) => void };
// SRP's comment in pieces, after the items; drawn only when it has some.
export type CommentProps = { segments: { text: string; definitionId: string | null }[] };
// What the app asks right after Add person's Save (in nucleus-assistant "How do you know Ben?"). It calls onDone once,
// however it ends; the person is already saved.
export type AfterCreateProps = { person: PersonDetails; onDone: () => void };
// Above "Who completed it", when completing an item or correcting a completed one (#21): what the app knows its people
// studied, e.g. tutor-tracker's sections recorded per participant (owner's Q31 2A: a guide, not a requirement).
export type CompletionGuideProps = { activityId: string; code: ActivityTypeCode; studyItem: string; itemStartDate: string | null };
// The archive banner, and `waiting`: true while an archive request is under way, so the editor keeps re-reading.
export type ArchivedBannerSlot = { Banner: ComponentType<ArchivedBannerProps>; waiting: (d: PersonDetails) => boolean };

export type ActivityUi = {
  client: ActivityClient;
  Screen: ComponentType<ScreenProps>;
  PersonName: ComponentType<PersonNameProps>;
  PersonLine: ComponentType<PersonLineProps>;
  AddNew: ComponentType<AddNewProps>;
  ArchivedBanner?: ArchivedBannerSlot;
  Caution?: ComponentType<CautionProps>;
  RecordLocation?: ComponentType<RecordLocationProps>;
  Comment?: ComponentType<CommentProps>;
  AfterCreate?: ComponentType<AfterCreateProps>;
  CompletionGuide?: ComponentType<CompletionGuideProps>;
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
