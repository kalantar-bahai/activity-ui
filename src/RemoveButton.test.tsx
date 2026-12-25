import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RemoveButton } from './RemoveButton';

// #22: the roster's "−", for an app that draws its own rows (tutor-tracker's circle page).
describe('RemoveButton', () => {
  test('a 44px button named by its label, drawing the same 36px round −', () => {
    const html = renderToStaticMarkup(<RemoveButton label="Remove Ada Example (no longer attending)" onClick={() => {}} />);
    expect(html).toMatch(/<button type="button"[^>]*aria-label="Remove Ada Example \(no longer attending\)"[^>]*title="Remove Ada Example \(no longer attending\)"/);
    expect(html).toMatch(/<button[^>]*style="[^"]*width:44px;height:44px;min-width:44px/);
    expect(html).toMatch(/<span aria-hidden="true" style="[^"]*width:36px;height:36px[^"]*border-radius:18px[^"]*">−<\/span>/);
    expect(html).not.toContain('disabled');
  });
  test('off when disabled', () => {
    expect(renderToStaticMarkup(<RemoveButton label="Remove Ada" onClick={() => {}} disabled />)).toMatch(/<button[^>]*disabled=""/);
  });
});
