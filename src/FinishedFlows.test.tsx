import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActivityUiProvider } from './context';
import { ActivityDatesFlow, datesChange } from './FinishedFlows';
import { testUi } from './testUi';

const render = (el: React.ReactNode) => renderToStaticMarkup(<ActivityUiProvider value={testUi()}>{el}</ActivityUiProvider>);
const props = { owner: { nucleus: 'Maple Court' }, send: async () => null, onClose: () => {} };
const open = { id: 'a1', completed: false, startDate: '2026-01-05', endDate: null };
const ended = { id: 'a1', completed: true, startDate: '2026-01-05', endDate: '2026-06-01' };

// #68: an activity's start, and its end once finished.
describe('ActivityDatesFlow', () => {
  test('an open activity: Start only, then Save and Cancel', () => {
    const html = render(<ActivityDatesFlow {...props} activity={open} />);
    expect(html).toContain('data-title="Dates"');
    expect(html).toMatch(/Start<input type="date"[^>]*value="2026-01-05"/);
    expect(html).not.toContain('End<input');
    expect(html).toMatch(/>Save<\/button>[\s\S]*>Cancel<\/button>/);
  });
  test('a finished activity: Start and End', () => {
    const html = render(<ActivityDatesFlow {...props} activity={ended} />);
    expect(html).toMatch(/End<input type="date"[^>]*value="2026-06-01"/);
  });
});

describe('datesChange', () => {
  test('only the dates that changed; null when none did', () => {
    expect(datesChange(open, '2026-01-05', '')).toBeNull();
    expect(datesChange(open, '2026-01-04', '')).toEqual({ startDate: '2026-01-04', endDate: null });
    expect(datesChange(ended, '2026-01-05', '2026-05-30')).toEqual({ startDate: null, endDate: '2026-05-30' });
    expect(datesChange(ended, '2026-01-01', '2026-05-30')).toEqual({ startDate: '2026-01-01', endDate: '2026-05-30' });
  });
  test('an open activity never sends an end', () => {
    expect(datesChange(open, '2026-01-05', '2026-03-01')).toBeNull();
  });
});
