import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityRecordRow } from './ActivityRecordRow';

// #31: one entry in a person's history, as nucleus-assistant's Full list draws it.
const line = { key: 'a1', icon: '🎓', title: 'Facilitator · Study circle, Maple Court', detail: 'Book 1 · Sep 7, 2025 → now' };
describe('ActivityRecordRow', () => {
  test("the Full list's row: the icon (hidden from readers), the title and the grey detail", () => {
    expect(renderToStaticMarkup(<ActivityRecordRow line={line} />)).toBe(
      '<div style="display:flex;gap:6px;font-size:13px"><span aria-hidden="true">🎓</span><div><div>Facilitator · Study circle, Maple Court</div>'
      + '<div style="font-size:12px;color:#718096">Book 1 · Sep 7, 2025 → now</div></div></div>');
  });
  test('no detail: none drawn', () => {
    expect(renderToStaticMarkup(<ActivityRecordRow line={{ ...line, detail: '' }} />)).not.toContain('color:#718096');
  });
  test('the count and the source note, each on its own grey line', () => {
    const html = renderToStaticMarkup(<ActivityRecordRow line={line} count="6 of 8 completed" note="from SRP's records" />);
    expect(html).toContain('<div style="font-size:12px;color:#718096">6 of 8 completed</div>');
    expect(html).toContain('<div style="font-size:12px;color:#718096">from SRP&#x27;s records</div>');
  });
  test('not completed: the whole row grey', () => {
    expect(renderToStaticMarkup(<ActivityRecordRow line={line} done={false} />)).toMatch(/^<div style="display:flex;gap:6px;font-size:13px;color:#718096">/);
  });
  test('href: the title is a link; onOpen: a button with the title as its name', () => {
    expect(renderToStaticMarkup(<ActivityRecordRow line={line} href="/circles/a1" />)).toContain('<a href="/circles/a1"');
    expect(renderToStaticMarkup(<ActivityRecordRow line={line} onOpen={() => {}} />)).toMatch(/<button type="button"[^>]*>Facilitator · Study circle, Maple Court<\/button>/);
  });
});

// #34: the link is a 44px tap target, as onOpen's button is.
test('href: the link is 44px tall', () => {
  expect(renderToStaticMarkup(<ActivityRecordRow line={line} href="/c/a1" />)).toMatch(/<a href="\/c\/a1" style="[^"]*display:inline-flex;align-items:center;min-height:44px/);
});

// #44 (tutor-tracker #88): a row that opens in place says so to a screen reader.
test('expanded sets aria-expanded on the onOpen button; without it, none', () => {
  const html = (expanded?: boolean) => renderToStaticMarkup(<ActivityRecordRow line={line} onOpen={() => {}} expanded={expanded} />);
  expect(html(true)).toContain('aria-expanded="true"');
  expect(html(false)).toContain('aria-expanded="false"');
  expect(html()).not.toContain('aria-expanded');
});
