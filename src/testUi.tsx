import type { ActivityUi } from './context';
import { testScreen } from './testScreen';

// Tests only: an ActivityUi whose slots show what they were given.
export const testUi = (over: Partial<ActivityUi> = {}): ActivityUi => ({
  client: { studyItems: () => new Promise(() => {}), searchPeople: () => new Promise(() => {}) },
  Screen: testScreen,
  PersonName: ({ name, inSrp, archived, possibleMatch }) => (
    <span data-name={name} data-srp={String(inSrp)} data-archived={String(Boolean(archived))} data-match={String(Boolean(possibleMatch))}>{name}</span>
  ),
  PersonLine: ({ person, note }) => <span>{person.name}{note}</span>,
  AddNew: ({ name }) => <button type="button">Add “{name}”…</button>,
  ...over,
});
