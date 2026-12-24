'use client';

import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import type { ActivityTypeCode, OwnerShown, StudyItem } from './types';

// Every server call the screens make. Each app implements it against its own server routes; the package never
// fetches by itself. A refused or failed call rejects with an Error whose message the screen shows.
export interface ActivityClient {
  // The grades, texts or books an activity of this type can study, where it is started.
  studyItems(owner: OwnerShown, code: ActivityTypeCode): Promise<StudyItem[]>;
}

// One full-page screen of the app: its header (← Back, the title, the `meta` line under it, such as "Step 2 of 4") and
// the card the content sits in.
// `stay` is asked before leaving by the header's own buttons (true: stay).
export type ScreenProps = {
  title: string; onBack: () => void; backLabel: string; stay: () => boolean; meta?: string; children: ReactNode;
};

// Finding a person to add: the app's own search for now (activity-ui #3 moves it here).
export type PersonPickerProps = {
  owner: OwnerShown; allowNew: boolean; onPick: (p: { id: string; name: string }) => void; onCancel?: () => void; placeholder?: string;
};

export type ActivityUi = {
  client: ActivityClient;
  Screen: ComponentType<ScreenProps>;
  PersonPicker: ComponentType<PersonPickerProps>;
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
