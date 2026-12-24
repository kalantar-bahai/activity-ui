import { describe, expect, test, vi } from 'vitest';
import { askHowKnown, once } from './howKnown';

// The owner chose the popup (Q197): asked after every Save that makes a person, unless they may have no notes.
describe('howKnown', () => {
  test('asked unless they may have no notes', () => {
    expect(askHowKnown(true)).toBe(true);
    expect(askHowKnown(undefined)).toBe(true);
    expect(askHowKnown(false)).toBe(false);
  });
  test('onMade runs exactly once, whichever way out (Save, Skip, Escape, a tap outside) and however often', () => {
    const onMade = vi.fn();
    const finish = once(onMade);
    finish(); finish(); finish(); finish();
    expect(onMade).toHaveBeenCalledTimes(1);
  });
});
