import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MatchList, matchQuery } from './AddPersonModal';
import { ActivityUiProvider } from '../context';
import { testUi } from '../testUi';

const list = (people: Parameters<typeof MatchList>[0]['people']) => renderToStaticMarkup(
  <ActivityUiProvider value={testUi({ PersonLine: ({ person }) => <span>{person.name} {person.place}</span> })}><MatchList people={people} onPick={() => {}} /></ActivityUiProvider>);

// Add person (coordinator 2026-12-12): no duplicates. As the name is typed, people it may already be, as PersonSearch
// shows them; tapping one opens them instead. Never blocks.
describe('matchQuery', () => {
  test('the name as typed, once there are two letters', () => {
    expect(matchQuery({ firstName: ' Ana ', familyName: 'Lopez ' })).toBe('Ana Lopez');
    expect(matchQuery({ firstName: 'Ana', familyName: '' })).toBe('Ana');
    expect(matchQuery({ firstName: 'A', familyName: '' })).toBe('');
  });
});

describe('MatchList', () => {
  const people = [{ id: 'p1', name: 'Ana Example', where: 'Maple Court', inSrp: true }, { id: 'p2', name: 'Ana Sample', where: 'no nucleus', inSrp: false }];
  test('one PersonLine row each, as buttons', () => {
    const h = list(people);
    expect(h).toContain('Already here?');
    expect(h.match(/<button/g)?.length).toBe(2);
    expect(h).toContain('Ana Example');
    expect(h).toContain('Maple Court');
  });
  test('none: nothing', () => {
    expect(list([])).toBe('');
  });
});
