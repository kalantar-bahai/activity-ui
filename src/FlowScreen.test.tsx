import { describe, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import FlowScreen, { leaveGuard } from './FlowScreen';
import { ActivityUiProvider, type ActivityUi } from './context';
import { testScreen } from './testScreen';

// Leaving a guided change asks only once something has been entered or chosen.
describe('leaveGuard', () => {
  test('nothing entered: leaves without asking', () => {
    const ask = vi.fn(() => false);
    expect(leaveGuard(false, ask)()).toBe(false);
    expect(ask).not.toHaveBeenCalled();
  });
  test('something entered: asks, and stays unless the answer is yes', () => {
    expect(leaveGuard(true, () => false)()).toBe(true);
    expect(leaveGuard(true, () => true)()).toBe(false);
  });
});

const ui = (over: Partial<ActivityUi> = {}): ActivityUi => ({
  client: { studyItems: () => new Promise(() => {}) },
  Screen: testScreen,
  PersonPicker: () => <input placeholder="find" />,
  ...over,
});

describe('FlowScreen', () => {
  test("sits in the app's Screen, with the step count and the actions under the content", () => {
    const html = renderToStaticMarkup(
      <ActivityUiProvider value={ui()}>
        <FlowScreen title="New study circle" step={{ at: 2, of: 4 }} onBack={() => {}} error="Choose a book." primary={{ label: 'Next', onClick: () => {} }}>
          <p>content</p>
        </FlowScreen>
      </ActivityUiProvider>,
    );
    expect(html).toContain('data-title="New study circle"');
    expect(html).toContain('data-meta="Step 2 of 4"');
    expect(html).toContain('data-back="Back"');
    expect(html.indexOf('content')).toBeLessThan(html.indexOf('Choose a book.'));
    expect(html).toContain('role="alert"');
    expect(html).toMatch(/<button[^>]*>Next<\/button>/);
  });
  test('needs a provider', () => {
    expect(() => renderToStaticMarkup(<FlowScreen title="t" onBack={() => {}}>x</FlowScreen>)).toThrow(/ActivityUiProvider/);
  });
});
