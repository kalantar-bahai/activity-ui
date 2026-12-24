import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createSearchSchedule } from './searchSchedule';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('createSearchSchedule', () => {
  test('searches the trimmed text once the box settles, and only the latest answer counts', () => {
    const schedule = createSearchSchedule(250);
    const run = vi.fn();
    const first = schedule(' Ad', run);
    first?.();
    schedule('Ada ', run);
    vi.advanceTimersByTime(249);
    expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(run).toHaveBeenCalledTimes(1);
    const [query, isLatest] = run.mock.calls[0];
    expect(query).toBe('Ada');
    expect(isLatest()).toBe(true);
    schedule('', run);
    expect(isLatest()).toBe(false);
  });
});
