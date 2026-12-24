// The cluster-notebook shapes the person form reads, as far as it reads them. nucleus-assistant's own types are wider
// and stay assignable here; it adds its other fields through PersonDetailsExtra.
import type { AgeCategory } from '../types';
import type { AddressParts } from './addressGroups';
import type { DevotionalHost, PersonContact, PersonFieldSync, PersonItem, Sex } from './personEdit';

export type PersonName = { id: string; firstName: string | null; familyName: string | null; middleNames: string | null; nickname: string | null };
export type NucleusRef = { id: string; name: string };
export type AddressLocation = { lat: number; lng: number; accuracy: number; recordedAt: string };

// A person's own values, as cluster-notebook holds them. birthdateIsEstimated is null when unknown (read from SRP).
export interface PersonValues {
  firstName: string | null; familyName: string | null; sex: Sex | null;
  birthdate: string | null; birthdateIsEstimated: boolean | null;
  address: string | null; phones: string[]; emails: string[]; devotionalHost: DevotionalHost;
}

// The fields the person editor reads.
export interface PersonDetailsCore extends PersonValues {
  individual: PersonName & {
    inSrp: boolean; place?: { name: string; type: string; cluster?: string | null } | null;
    placeSync: { code: string | null; birthdatePerson?: { id: string } | null } | null;
    ageCategory?: AgeCategory | null; household?: { members: PersonName[] } | null;
  };
  estimatedAge: number | null;
  canEdit: boolean; srp: PersonValues | null; fieldSync: PersonFieldSync[];
  addressParts?: AddressParts | null; location?: AddressLocation | null;
  items: PersonItem[];
  contacts: PersonContact[]; canEditContacts: boolean;
  homeNucleus?: NucleusRef | null;
  rolesAt?: { nucleus: NucleusRef; roles: string[]; changeable: string[] }[];
  comment?: { segments: { text: string; definitionId: string | null }[] } | null;
  canMove?: boolean; canAddNote?: boolean;
  // The template answered for a tutor adding someone (cluster-notebook #628).
  addsAsTutor?: boolean;
}

// An app adds its own fields to PersonDetails by augmenting this (declare module).
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PersonDetailsExtra {}

export type PersonDetails = PersonDetailsCore & PersonDetailsExtra;

// A place a tutor may add someone at (cluster-notebook's circleCreatePlaces, confirmed 2026-12-24): a nucleus or a
// locality. locationId is what a create sends as the place; null for a nucleus at its cluster, which can't be sent.
// clusterName: the cluster it is in (null when cluster-notebook doesn't say).
export type StudyPlace = { id: string; name: string; kind: 'NUCLEUS' | 'LOCALITY' | 'OTHER'; locationId: string | null; clusterName: string | null };

// One person's details as a read answers: 'none' (a 404: not permitted, or not one of this nucleus's people) shows
// nothing; 'error' says why in `error`.
export type PersonDetailsAnswer = { personId: string; status: 'loading' | 'none' | 'error' | 'ok'; details?: PersonDetails; error?: string };

// A person found by Home's search, as "Already here?" lists them: where is their nucleus, or "no nucleus".
export type Match = { id: string; name: string; where: string; inSrp: boolean; nucleus?: string | null };
