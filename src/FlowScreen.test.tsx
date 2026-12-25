import { describe, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import FlowScreen, { leaveGuard } from './FlowScreen';
import { ActivityUiProvider } from './context';
import { testUi } from './testUi';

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


describe('FlowScreen', () => {
  test("sits in the app's Screen, with the step count and the actions under the content", () => {
    const html = renderToStaticMarkup(
      <ActivityUiProvider value={testUi()}>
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

// #21: a flow with a secondary action and Cancel (Complete's last step) draws both, Cancel last.
describe('FlowScreen cancel', () => {
  const render = (el: React.ReactNode) => renderToStaticMarkup(<ActivityUiProvider value={testUi()}>{el}</ActivityUiProvider>);
  test('primary, then the secondary, then Cancel', () => {
    const html = render(<FlowScreen title="T" onBack={() => {}} primary={{ label: 'Save', onClick: () => {} }}
      secondary={{ label: 'The class ends instead', onClick: () => {} }} cancel={{ onClick: () => {}, disabled: true }}>x</FlowScreen>);
    expect(html).toMatch(/>Save<\/button><button[^>]*>The class ends instead<\/button><button[^>]*disabled=""[^>]*>Cancel<\/button>/);
  });
  test('no Cancel unless asked', () => {
    expect(render(<FlowScreen title="T" onBack={() => {}}>x</FlowScreen>)).not.toContain('Cancel');
  });
});
