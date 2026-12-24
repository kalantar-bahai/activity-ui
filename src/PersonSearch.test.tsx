import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityUiProvider } from './context';
import PersonSearch, { ActivityPersonSearch } from './PersonSearch';
import { testUi } from './testUi';

const render = (el: React.ReactNode) => renderToStaticMarkup(<ActivityUiProvider value={testUi()}>{el}</ActivityUiProvider>);

describe('PersonSearch', () => {
  test('a labelled box with the placeholder; Cancel only with onCancel', () => {
    const html = render(<PersonSearch at="Maple Court" onPick={() => {}} />);
    expect(html).toContain('aria-label="Find a person"');
    expect(html).toContain('placeholder="Find a person in this cluster…"');
    expect(html).not.toContain('Cancel');
    expect(render(<PersonSearch at="Maple Court" onPick={() => {}} onCancel={() => {}} />)).toContain('>Cancel</button>');
  });
  test("16px and at least 44px high, so iPhones don't zoom and it is easy to tap (#8)", () => {
    const html = render(<PersonSearch at="Maple Court" onPick={() => {}} />);
    expect(html).toMatch(/<input[^>]*style="[^"]*font-size:16px[^"]*min-height:44px/);
  });
  test('the activity search says it searches everyone in the cluster', () => {
    expect(render(<ActivityPersonSearch owner={{ nucleus: 'N' }} allowNew onPick={() => {}} />)).toContain('placeholder="Search everyone in the cluster"');
  });
});
